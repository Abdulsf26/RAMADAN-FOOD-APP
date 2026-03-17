import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  MessageSquare,
  Clock,
  CheckCircle,
  Send,
  User,
  Calendar,
  Reply,
  Trash2
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';
import { format } from 'date-fns';
import type { Feedback, Student } from '@/types';

interface FeedbackWithStudent extends Feedback {
  student?: Student;
}

// Extracted as a standalone component to avoid re-creation on parent re-render
function FeedbackCard({
  feedback,
  onReply,
  onClose,
  onDelete
}: {
  feedback: FeedbackWithStudent;
  onReply: (id: string, text: string) => void;
  onClose: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [localReply, setLocalReply] = useState('');

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open':
        return (
          <Badge className="bg-amber-100 text-amber-700">
            <Clock className="h-3 w-3 mr-1" />
            Open
          </Badge>
        );
      case 'replied':
        return (
          <Badge className="bg-blue-100 text-blue-700">
            <Reply className="h-3 w-3 mr-1" />
            Replied
          </Badge>
        );
      case 'closed':
        return (
          <Badge className="bg-emerald-100 text-emerald-700">
            <CheckCircle className="h-3 w-3 mr-1" />
            Closed
          </Badge>
        );
      default:
        return null;
    }
  };

  return (
    <Card className="overflow-hidden transition-all hover:shadow-md">
      <CardHeader className="pb-3 border-b bg-gray-50/50">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <CardTitle className="text-lg truncate font-bold text-gray-800">{feedback.subject}</CardTitle>
            <CardDescription className="flex items-center gap-2 mt-1 flex-wrap text-sm">
              <div className="flex items-center gap-1.5 bg-white px-2 py-0.5 rounded-full border border-gray-200">
                <User className="h-3.5 w-3.5 text-gray-500" />
                <span className="font-medium text-gray-700">{feedback.student?.name || 'Unknown'}</span>
              </div>
              <span className="text-gray-300">|</span>
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-gray-400" />
                <span>{format(new Date(feedback.created_at), 'MMM d, yyyy')}</span>
              </div>
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {getStatusBadge(feedback.status)}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(feedback.id)}
              className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0"
              title="Delete Feedback"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-4">
        <div className="bg-white p-3 rounded-lg border border-gray-100">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Message</p>
          <p className="text-gray-800 leading-relaxed">{feedback.description}</p>
        </div>

        {feedback.remedy && (
          <div className="bg-amber-50/50 p-3 rounded-lg border border-amber-100">
            <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider mb-2">Suggested Remedy</p>
            <p className="text-amber-800">{feedback.remedy}</p>
          </div>
        )}

        {feedback.reply && (
          <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-100">
            <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-2">Admin Reply</p>
            <p className="text-emerald-800 font-medium">{feedback.reply}</p>
          </div>
        )}

        {feedback.status !== 'closed' && (
          <div className="space-y-3 pt-2">
            <div className="space-y-1.5 text-sm">
              <Label htmlFor={`reply-${feedback.id}`} className="text-gray-500 font-medium">Your Reply</Label>
              <Textarea
                id={`reply-${feedback.id}`}
                placeholder="Type your reply to the student..."
                value={localReply}
                onChange={(e) => setLocalReply(e.target.value)}
                rows={3}
                className="resize-none focus-visible:ring-emerald-500 border-gray-200"
              />
            </div>
            <div className="flex gap-2 justify-end">
              {feedback.status === 'replied' && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onClose(feedback.id)}
                  className="border-gray-200 hover:bg-gray-100"
                >
                  <CheckCircle className="h-4 w-4 mr-2 text-emerald-600" />
                  Mark Closed
                </Button>
              )}
              <Button
                size="sm"
                onClick={() => {
                  onReply(feedback.id, localReply);
                  setLocalReply('');
                }}
                disabled={!localReply.trim()}
                className="bg-emerald-600 hover:bg-emerald-700 text-white min-w-[120px]"
              >
                <Send className="h-4 w-4 mr-2" />
                Send Reply
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function AdminFeedback() {
  const [feedbacks, setFeedbacks] = useState<FeedbackWithStudent[]>([]);

  useEffect(() => {
    fetchFeedbacks();
  }, []);

  const fetchFeedbacks = async () => {
    const { data } = await supabase
      .from('feedbacks')
      .select('*, students(*)')
      .order('created_at', { ascending: false });

    if (data) {
      setFeedbacks(data as FeedbackWithStudent[]);
    }
  };

  const handleReply = useCallback(async (feedbackId: string, reply: string) => {
    if (!reply?.trim()) {
      toast.error('Please enter a reply');
      return;
    }

    try {
      const { error } = await supabase
        .from('feedbacks')
        .update({
          reply,
          status: 'replied',
          updated_at: new Date().toISOString(),
        } as any)
        .eq('id', feedbackId);

      if (error) throw error;

      toast.success('Reply sent successfully!');
      fetchFeedbacks();
    } catch (error: unknown) {
      toast.error('Failed: ' + getErrorMessage(error));
    }
  }, []);

  const handleClose = useCallback(async (feedbackId: string) => {
    try {
      const { error } = await supabase
        .from('feedbacks')
        .update({
          status: 'closed',
          updated_at: new Date().toISOString(),
        } as any)
        .eq('id', feedbackId);

      if (error) throw error;

      toast.success('Feedback closed');
      fetchFeedbacks();
    } catch (error: unknown) {
      toast.error('Failed to close feedback: ' + getErrorMessage(error));
    }
  }, []);

  const handleDelete = useCallback(async (feedbackId: string) => {
    if (!confirm('Are you sure you want to delete this feedback?')) return;

    try {
      const { error } = await supabase
        .from('feedbacks')
        .delete()
        .eq('id', feedbackId);

      if (error) throw error;

      toast.success('Feedback deleted successfully!');
      fetchFeedbacks();
    } catch (error: unknown) {
      toast.error('Failed to delete feedback: ' + getErrorMessage(error));
    }
  }, []);

  const openFeedbacks = feedbacks.filter(f => f.status === 'open');
  const repliedFeedbacks = feedbacks.filter(f => f.status === 'replied');
  const closedFeedbacks = feedbacks.filter(f => f.status === 'closed');

  const renderFeedbackList = (list: FeedbackWithStudent[], emptyIcon: React.ReactNode, emptyText: string) => {
    if (list.length === 0) {
      return (
        <Card>
          <CardContent className="py-12 text-center">
            {emptyIcon}
            <p className="text-gray-500">{emptyText}</p>
          </CardContent>
        </Card>
      );
    }
    return list.map(feedback => (
      <FeedbackCard
        key={feedback.id}
        feedback={feedback}
        onReply={handleReply}
        onClose={handleClose}
        onDelete={handleDelete}
      />
    ));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Feedback</h2>
        <p className="text-gray-500">Manage student feedback and suggestions</p>
      </div>

      {/* Feedback Tabs */}
      <Tabs defaultValue="open" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="open">
            Open
            <Badge variant="secondary" className="ml-2">{openFeedbacks.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="replied">
            Replied
            <Badge variant="secondary" className="ml-2">{repliedFeedbacks.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="closed">
            Closed
            <Badge variant="secondary" className="ml-2">{closedFeedbacks.length}</Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="open" className="space-y-4">
          {renderFeedbackList(openFeedbacks, <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />, 'No open feedbacks')}
        </TabsContent>

        <TabsContent value="replied" className="space-y-4">
          {renderFeedbackList(repliedFeedbacks, <Reply className="h-12 w-12 text-gray-300 mx-auto mb-3" />, 'No replied feedbacks')}
        </TabsContent>

        <TabsContent value="closed" className="space-y-4">
          {renderFeedbackList(closedFeedbacks, <CheckCircle className="h-12 w-12 text-gray-300 mx-auto mb-3" />, 'No closed feedbacks')}
        </TabsContent>
      </Tabs>
    </div>
  );
}
