import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Hash, Users } from 'lucide-react';

interface ChatHeaderProps {
  roomName: string;
  roomDescription?: string | null;
  memberCount?: number;
}

export function ChatHeader({ roomName, roomDescription, memberCount = 0 }: ChatHeaderProps) {
  return (
    <div className="h-16 bg-chat-header border-b border-border px-6 flex items-center justify-between">
      <div className="flex items-center space-x-3">
        <div className="flex items-center space-x-2">
          <Hash className="h-5 w-5 text-muted-foreground" />
          <h2 className="text-lg font-semibold">{roomName}</h2>
        </div>
        
        {roomDescription && (
          <div className="hidden md:block">
            <span className="text-muted-foreground">|</span>
            <span className="text-sm text-muted-foreground ml-2">
              {roomDescription}
            </span>
          </div>
        )}
      </div>
      
      <div className="flex items-center space-x-2">
        <Badge variant="secondary" className="flex items-center space-x-1">
          <Users className="h-3 w-3" />
          <span>{memberCount} online</span>
        </Badge>
      </div>
    </div>
  );
}