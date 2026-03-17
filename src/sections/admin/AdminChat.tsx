import { useState, useEffect, useRef } from 'react';
import { useAdmin } from '@/hooks/useAuth';
import { useSettings } from '@/hooks/useSettings';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  MessageSquare,
  Send,
  Lock,
  Unlock,
  Trash2,
  Shield,
  User
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';
import { format } from 'date-fns';
import type { ChatMessage } from '@/types';

export function AdminChat() {
  const admin = useAdmin();
  const { settings, updateSettings } = useSettings();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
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
    if (!admin || !newMessage.trim()) return;

    setIsSending(true);

    try {
      const messageData = {
        sender_id: admin.id,
        sender_role: 'admin',
        sender_name: 'Admin',
        message: newMessage.trim(),
        is_deleted: false,
        created_at: new Date().toISOString(),
      };

      setNewMessage('');

      const { error } = await supabase
        .from('chat_messages')
        .insert(messageData as any);

      if (error) throw error;
    } catch (error: unknown) {
      toast.error('Failed: ' + getErrorMessage(error));
      fetchMessages();
    } finally {
      setIsSending(false);
    }
  };

  const deleteMessage = async (messageId: string) => {
    if (!confirm('Are you sure you want to delete this message?')) return;

    try {
      const { error } = await supabase
        .from('chat_messages')
        .update({ is_deleted: true } as any)
        .eq('id', messageId);

      if (error) throw error;

      setMessages(prev => prev.filter(m => m.id !== messageId));
      toast.success('Message deleted');
    } catch (error: unknown) {
      toast.error('Failed to delete message: ' + getErrorMessage(error));
    }
  };

  const deleteAllMessages = async () => {
    if (!confirm('Are you sure you want to delete ALL messages? This cannot be undone.')) return;

    setIsDeleting(true);

    try {
      const { error } = await supabase
        .from('chat_messages')
        .update({ is_deleted: true } as any)
        .eq('is_deleted', false);

      if (error) throw error;

      setMessages([]);
      toast.success('All messages deleted');
    } catch (error: unknown) {
      toast.error('Failed to delete messages: ' + getErrorMessage(error));
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleChatLock = async () => {
    if (!settings) return;

    const result = await updateSettings({ is_chat_locked: !settings.is_chat_locked });

    if (result.success) {
      toast.success(settings.is_chat_locked ? 'Chat unlocked' : 'Chat locked');
    } else {
      toast.error('Failed to toggle chat lock');
    }
  };

  const isChatLocked = settings?.is_chat_locked;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Community Chat</h2>
          <p className="text-gray-500">Manage community chat</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Switch
              id="chatLock"
              checked={isChatLocked}
              onCheckedChange={toggleChatLock}
            />
            <Label htmlFor="chatLock" className="flex items-center gap-1">
              {isChatLocked ? (
                <>
                  <Lock className="h-4 w-4" />
                  Locked
                </>
              ) : (
                <>
                  <Unlock className="h-4 w-4" />
                  Unlocked
                </>
              )}
            </Label>
          </div>
          <Button
            variant="destructive"
            size="sm"
            onClick={deleteAllMessages}
            disabled={isDeleting || messages.length === 0}
          >
            <Trash2 className="h-4 w-4 mr-1" />
            Clear All
          </Button>
        </div>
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
            {isChatLocked && (
              <Badge variant="destructive" className="ml-2">
                <Lock className="h-3 w-3 mr-1" />
                Locked
              </Badge>
            )}
          </CardTitle>
        </CardHeader>

        {/* Messages Area */}
        <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No messages yet</p>
              </div>
            </div>
          ) : (
            messages.map((message) => {
              const isOwnMessage = message.sender_role === 'admin';

              return (
                <div
                  key={message.id}
                  className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[70%] rounded-lg p-3 group relative ${isOwnMessage
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-100 text-gray-900'
                      }`}
                  >
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      {isOwnMessage ? (
                        <Shield className="h-3 w-3 flex-shrink-0" />
                      ) : (
                        <User className="h-3 w-3 flex-shrink-0" />
                      )}
                      <span className="text-xs font-medium opacity-75">
                        {isOwnMessage ? 'You (Admin)' : (message.sender_name || 'Student')}
                      </span>
                      <span className="text-xs opacity-50">
                        {format(new Date(message.created_at), 'MMM d, h:mm a')}
                      </span>
                    </div>
                    <p className="text-sm">{message.message}</p>

                    {/* Delete button */}
                    <button
                      onClick={() => deleteMessage(message.id)}
                      className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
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
              placeholder="Type a message..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              disabled={isSending}
              className="flex-1"
            />
            <Button
              type="submit"
              disabled={isSending || !newMessage.trim()}
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
