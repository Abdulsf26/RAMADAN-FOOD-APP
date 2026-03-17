import React, { useState, useEffect, useRef } from 'react';
import { useStudent } from '@/hooks/useAuth';
import { useSettings } from '@/hooks/useSettings';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  MessageSquare,
  Send,
  Lock,
  User,
  Shield,
  Clock
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import type { ChatMessage } from '@/types';

export function StudentChat() {
  const student = useStudent();
  const { settings } = useSettings();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchMessages();

    // Subscribe to new and updated messages
    const subscription = supabase
      .channel('chat_messages')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'chat_messages' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newMsg = payload.new as ChatMessage;
            if (!newMsg.is_deleted) {
              setMessages(prev => [...prev, newMsg]);
            }
          } else if (payload.eventType === 'UPDATE') {
            const updatedMsg = payload.new as ChatMessage;
            if (updatedMsg.is_deleted) {
              setMessages(prev => prev.filter(m => m.id !== updatedMsg.id));
            }
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchMessages = async () => {
    const { data } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('is_deleted', false)
      .order('created_at', { ascending: true })
      .limit(100);

    if (data) {
      setMessages(data as ChatMessage[]);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student || !newMessage.trim() || settings?.is_chat_locked) return;

    setIsSending(true);

    try {
      const messageData = {
        sender_id: student.id,
        sender_role: 'student',
        sender_name: student.name,
        message: newMessage.trim(),
        is_deleted: false,
        created_at: new Date().toISOString()
      };

      setNewMessage('');

      const { error } = await supabase
        .from('chat_messages')
        .insert(messageData);

      if (error) throw error;
    } catch (error: unknown) {
      toast.error('Failed to send message: ' + (error instanceof Error ? error.message : 'Unknown error'));
      // Revert if failed (optional, but good practice. For now just refetching is enough)
      fetchMessages();
    } finally {
      setIsSending(false);
    }
  };

  const isChatLocked = settings?.is_chat_locked;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Community Chat</h2>
          <p className="text-gray-500">Chat with fellow students and admins</p>
        </div>
        {isChatLocked && (
          <Badge variant="destructive" className="flex items-center gap-1">
            <Lock className="h-3 w-3" />
            Chat Locked
          </Badge>
        )}
      </div>

      {/* Chat Card */}
      <Card className="h-[600px] flex flex-col">
        <CardHeader className="border-b pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="h-5 w-5" />
            SSN/SNU Muslims Chat
            <span className="text-sm font-normal text-gray-500">
              ({messages.length} messages)
            </span>
          </CardTitle>
        </CardHeader>

        {/* Messages Area */}
        <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
          {isChatLocked && (
            <Alert variant="destructive">
              <Lock className="h-4 w-4" />
              <AlertDescription>
                Chat is currently locked by admin.
              </AlertDescription>
            </Alert>
          )}

          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No messages yet</p>
                <p className="text-sm text-gray-400">Be the first to send a message!</p>
              </div>
            </div>
          ) : (
            messages.map((message) => {
              const isOwnMessage = message.sender_id === student?.id && message.sender_role === 'student';
              const isAdmin = message.sender_role === 'admin';

              return (
                <div
                  key={message.id}
                  className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[70%] rounded-lg p-3 ${isOwnMessage
                      ? 'bg-emerald-600 text-white'
                      : isAdmin
                        ? 'bg-blue-100 text-blue-900'
                        : 'bg-gray-100 text-gray-900'
                      }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      {isAdmin ? (
                        <Shield className="h-3 w-3" />
                      ) : (
                        <User className="h-3 w-3" />
                      )}
                      <span className="text-xs font-medium opacity-75">
                        {isOwnMessage ? 'You' : (isAdmin ? 'Admin' : (message.sender_name || 'Student'))}
                      </span>
                      <span className="text-xs opacity-50">
                        {format(new Date(message.created_at), 'MMM d, h:mm a')}
                      </span>
                    </div>
                    <p className="text-sm">{message.message}</p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </CardContent>

        {/* Input Area */}
        <div className="border-t p-4">
          <form onSubmit={sendMessage} className="flex gap-2">
            <Input
              placeholder={isChatLocked ? 'Chat is locked' : 'Type a message...'}
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              disabled={isSending || isChatLocked}
              className="flex-1"
            />
            <Button
              type="submit"
              disabled={isSending || !newMessage.trim() || isChatLocked}
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
