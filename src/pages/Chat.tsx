import React, { useState, useEffect } from 'react';
import { ChatSidebar } from '@/components/chat/ChatSidebar';
import { ChatHeader } from '@/components/chat/ChatHeader';
import { MessageList } from '@/components/chat/MessageList';
import { MessageInput } from '@/components/chat/MessageInput';
import { CreateRoomDialog } from '@/components/chat/CreateRoomDialog';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface Message {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
}

interface Room {
  id: string;
  name: string;
  description: string | null;
}

export default function Chat() {
  const [currentRoom, setCurrentRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!currentRoom) return;

    fetchMessages();

    const channel = supabase
      .channel(`messages-${currentRoom.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `room_id=eq.${currentRoom.id}`,
        },
        (payload) => {
          setMessages(prev => [...prev, payload.new as Message]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentRoom]);

  const fetchMessages = async () => {
    if (!currentRoom) return;

    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('room_id', currentRoom.id)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching messages:', error);
    } else {
      setMessages(data || []);
    }
  };

  const handleRoomSelect = async (roomId: string) => {
    const { data, error } = await supabase
      .from('chat_rooms')
      .select('*')
      .eq('id', roomId)
      .single();

    if (error) {
      toast({
        title: "Error",
        description: "Failed to load room",
        variant: "destructive",
      });
    } else {
      setCurrentRoom(data);
    }
  };

  const handleSendMessage = async (content: string) => {
    if (!currentRoom) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('messages')
      .insert([
        {
          room_id: currentRoom.id,
          content,
          user_id: user.id,
        },
      ]);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="h-screen flex bg-background">
      <ChatSidebar
        currentRoomId={currentRoom?.id || null}
        onRoomSelect={handleRoomSelect}
        onCreateRoom={() => setShowCreateRoom(true)}
      />
      
      <div className="flex-1 flex flex-col">
        {currentRoom ? (
          <>
            <ChatHeader
              roomName={currentRoom.name}
              roomDescription={currentRoom.description}
              memberCount={1}
            />
            <MessageList messages={messages} />
            <MessageInput onSendMessage={handleSendMessage} />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <h2 className="text-2xl font-bold mb-2">Welcome to ChatApp</h2>
              <p className="text-muted-foreground">Select a room to start chatting</p>
            </div>
          </div>
        )}
      </div>

      <CreateRoomDialog
        open={showCreateRoom}
        onOpenChange={setShowCreateRoom}
      />
    </div>
  );
}