import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  MessageSquare, 
  Clock, 
  CheckCircle, 
  Send,
  User,
  Calendar,
  Reply
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import type { Feedback, Student } from '@/types';

interface FeedbackWithStudent extends Feedback {
  student?: Student;
}

export function AdminFeedback() {
  const [feedbacks, setFeedbacks] = useState<FeedbackWithStudent[]>([]);
  const [replyText, setReplyText] = useState<Record<string, string>>({});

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

  const handleReply = async (feedbackId: string) => {
    const reply = replyText[feedbackId];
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
      setReplyText(prev => ({ ...prev, [feedbackId]: '' }));
      fetchFeedbacks();
    } catch (error: any) {
      toast.error('Failed to send reply: ' + error.message);
    }
  };

  const handleClose = async (feedbackId: string) => {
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
    } catch (error: any) {
      toast.error('Failed to close feedback: ' + error.message);
    }
  };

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

  const openFeedbacks = feedbacks.filter(f => f.status === 'open');
  const repliedFeedbacks = feedbacks.filter(f => f.status === 'replied');
  const closedFeedbacks = feedbacks.filter(f => f.status === 'closed');

  const FeedbackCard = ({ feedback }: { feedback: FeedbackWithStudent }) => (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">{feedback.subject}</CardTitle>
            <CardDescription className="flex items-center gap-2 mt-1">
              <User className="h-3 w-3" />
              {feedback.student?.name || 'Unknown'}
              <span className="text-gray-300">|</span>
              <Calendar className="h-3 w-3" />
              {format(new Date(feedback.created_at), 'MMM d, yyyy')}
            </CardDescription>
          </div>
          {getStatusBadge(feedback.status)}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-sm text-gray-500 mb-1">Description:</p>
          <p className="text-gray-700">{feedback.description}</p>
        </div>
        
        {feedback.remedy && (
          <div>
            <p className="text-sm text-gray-500 mb-1">Suggested Remedy:</p>
            <p className="text-gray-700">{feedback.remedy}</p>
          </div>
        )}

        {feedback.reply && (
          <div className="p-3 bg-blue-50 rounded-lg">
            <p className="text-sm font-medium text-blue-700 mb-1">Your Reply:</p>
            <p className="text-blue-600">{feedback.reply}</p>
          </div>
        )}

        {feedback.status !== 'closed' && (
          <div className="space-y-2">
            <p className="text-sm text-gray-500">Reply:</p>
            <Textarea
              placeholder="Type your reply..."
              value={replyText[feedback.id] || ''}
              onChange={(e) => setReplyText(prev => ({ ...prev, [feedback.id]: e.target.value }))}
              rows={3}
            />
            <div className="flex gap-2">
              <Button 
                size="sm" 
                onClick={() => handleReply(feedback.id)}
                disabled={!replyText[feedback.id]?.trim()}
              >
                <Send className="h-4 w-4 mr-1" />
                Send Reply
              </Button>
              {feedback.status === 'replied' && (
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => handleClose(feedback.id)}
                >
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Close
                </Button>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );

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
          {openFeedbacks.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No open feedbacks</p>
              </CardContent>
            </Card>
          ) : (
            openFeedbacks.map(feedback => (
              <FeedbackCard key={feedback.id} feedback={feedback} />
            ))
          )}
        </TabsContent>

        <TabsContent value="replied" className="space-y-4">
          {repliedFeedbacks.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Reply className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No replied feedbacks</p>
              </CardContent>
            </Card>
          ) : (
            repliedFeedbacks.map(feedback => (
              <FeedbackCard key={feedback.id} feedback={feedback} />
            ))
          )}
        </TabsContent>

        <TabsContent value="closed" className="space-y-4">
          {closedFeedbacks.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <CheckCircle className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No closed feedbacks</p>
              </CardContent>
            </Card>
          ) : (
            closedFeedbacks.map(feedback => (
              <FeedbackCard key={feedback.id} feedback={feedback} />
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
