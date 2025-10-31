import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { LogOut, Plus, Hash, Settings, Users } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ChatRoom {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
}

interface ChatSidebarProps {
  currentRoomId: string | null;
  onRoomSelect: (roomId: string) => void;
  onCreateRoom: () => void;
}

export function ChatSidebar({ currentRoomId, onRoomSelect, onCreateRoom }: ChatSidebarProps) {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRooms();

    // Subscribe to room changes
    const channel = supabase
      .channel('rooms-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_rooms',
        },
        () => {
          fetchRooms();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchRooms = async () => {
    try {
      const { data, error } = await supabase
        .from('chat_rooms')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;
      setRooms(data || []);
    } catch (error) {
      console.error('Error fetching rooms:', error);
      toast({
        title: "Error",
        description: "Failed to load chat rooms",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    const { error } = await signOut();
    if (error) {
      toast({
        title: "Error",
        description: "Failed to sign out",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="w-64 bg-chat-sidebar border-r border-border flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center space-x-2 mb-4">
          <div className="h-8 w-8 bg-gradient-primary rounded-lg flex items-center justify-center">
            <Hash className="h-4 w-4 text-primary-foreground" />
          </div>
          <h1 className="text-lg font-semibold">ChatApp</h1>
        </div>
        
        <Button
          onClick={onCreateRoom}
          className="w-full bg-secondary hover:bg-secondary/80 text-secondary-foreground"
          size="sm"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Room
        </Button>
      </div>

      {/* Rooms List */}
      <div className="flex-1 overflow-hidden">
        <div className="p-2">
          <div className="flex items-center space-x-2 px-2 py-1 mb-2">
            <Hash className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
              Channels
            </span>
          </div>
        </div>
        
        <ScrollArea className="flex-1 px-2">
          <div className="space-y-1">
            {loading ? (
              <div className="text-center py-4">
                <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
              </div>
            ) : rooms.length === 0 ? (
              <div className="text-center py-4 text-muted-foreground text-sm">
                No rooms yet. Create one!
              </div>
            ) : (
              rooms.map((room) => (
                <Button
                  key={room.id}
                  variant={currentRoomId === room.id ? "secondary" : "ghost"}
                  className={`w-full justify-start text-left h-auto py-2 px-3 ${
                    currentRoomId === room.id
                      ? "bg-secondary text-secondary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                  }`}
                  onClick={() => onRoomSelect(room.id)}
                >
                  <Hash className="h-4 w-4 mr-2 flex-shrink-0" />
                  <div className="flex-1 truncate">
                    <div className="font-medium text-sm">{room.name}</div>
                    {room.description && (
                      <div className="text-xs opacity-70 truncate">
                        {room.description}
                      </div>
                    )}
                  </div>
                </Button>
              ))
            )}
          </div>
        </ScrollArea>
      </div>

      {/* User Section */}
      <div className="p-4 border-t border-border">
        <div className="flex items-center space-x-3">
          <div className="relative">
            <Avatar className="h-8 w-8">
              <AvatarImage src="" />
              <AvatarFallback className="bg-gradient-primary text-primary-foreground text-sm">
                {user?.email?.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="absolute -bottom-0.5 -right-0.5 h-3 w-3 bg-chat-online border-2 border-chat-sidebar rounded-full" />
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">
              {user?.email}
            </div>
            <div className="text-xs text-muted-foreground flex items-center">
              <div className="h-2 w-2 bg-chat-online rounded-full mr-1" />
              Online
            </div>
          </div>
          
          <Button
            variant="ghost"
            size="icon"
            onClick={handleSignOut}
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}