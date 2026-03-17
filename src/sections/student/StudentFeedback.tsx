import React, { useState, useEffect } from 'react';
import { useStudent } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
  MessageSquare,
  Send,
  Clock,
  CheckCircle,
  XCircle,
  Edit,
  Trash2,
  Reply
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import type { Feedback } from '@/types';

export function StudentFeedback() {
  const student = useStudent();
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingFeedback, setEditingFeedback] = useState<Feedback | null>(null);

  // Form states
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [remedy, setRemedy] = useState('');

  useEffect(() => {
    if (!student) return;
    fetchFeedbacks();
  }, [student]);

  const fetchFeedbacks = async () => {
    if (!student) return;

    const { data } = await supabase
      .from('feedbacks')
      .select('*')
      .eq('student_id', student.id)
      .order('created_at', { ascending: false });

    if (data) {
      setFeedbacks(data as Feedback[]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;

    setIsSubmitting(true);

    try {
      if (editingFeedback) {
        // Update existing feedback
        const { error } = await supabase
          .from('feedbacks')
          .update({
            subject,
            description,
            remedy: remedy || null,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingFeedback.id);

        if (error) throw error;
        toast.success('Feedback updated successfully!');
      } else {
        // Create new feedback
        const { error } = await supabase
          .from('feedbacks')
          .insert({
            student_id: student.id,
            subject,
            description,
            remedy: remedy || null,
            status: 'open'
          });

        if (error) throw error;
        toast.success('Feedback submitted successfully!');
      }

      // Reset form
      setSubject('');
      setDescription('');
      setRemedy('');
      setEditingFeedback(null);
      fetchFeedbacks();
    } catch (error: unknown) {
      toast.error('Failed to submit feedback: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (feedback: Feedback) => {
    setEditingFeedback(feedback);
    setSubject(feedback.subject);
    setDescription(feedback.description);
    setRemedy(feedback.remedy || '');
  };

  const handleDelete = async (feedbackId: string) => {
    try {
      const { error } = await supabase
        .from('feedbacks')
        .delete()
        .eq('id', feedbackId);

      if (error) throw error;
      toast.success('Feedback deleted successfully!');
      fetchFeedbacks();
    } catch (error: unknown) {
      toast.error('Failed to delete feedback: ' + (error instanceof Error ? error.message : 'Unknown error'));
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Feedback</h2>
        <p className="text-gray-500">Submit feedback or suggestions to help us improve</p>
      </div>

      {/* Submit Feedback Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            {editingFeedback ? 'Edit Feedback' : 'Submit New Feedback'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                placeholder="Brief summary of your feedback"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Describe your feedback in detail..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="remedy">Suggested Remedy (Optional)</Label>
              <Textarea
                id="remedy"
                placeholder="What would you suggest to fix this?"
                value={remedy}
                onChange={(e) => setRemedy(e.target.value)}
                rows={2}
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={isSubmitting}>
                <Send className="h-4 w-4 mr-2" />
                {isSubmitting ? 'Submitting...' : (editingFeedback ? 'Update Feedback' : 'Submit Feedback')}
              </Button>
              {editingFeedback && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditingFeedback(null);
                    setSubject('');
                    setDescription('');
                    setRemedy('');
                  }}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Previous Feedbacks */}
      <Card>
        <CardHeader>
          <CardTitle>Your Previous Feedbacks</CardTitle>
          <CardDescription>Track the status of your submitted feedbacks</CardDescription>
        </CardHeader>
        <CardContent>
          {feedbacks.length === 0 ? (
            <div className="text-center py-8">
              <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No feedbacks submitted yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {feedbacks.map((feedback) => (
                <div key={feedback.id} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="font-semibold">{feedback.subject}</h4>
                      <p className="text-sm text-gray-500">
                        Submitted on {format(new Date(feedback.created_at), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(feedback.status)}
                      {feedback.status === 'open' && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(feedback)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(feedback.id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                  <p className="text-gray-700 mb-2">{feedback.description}</p>
                  {feedback.remedy && (
                    <p className="text-sm text-gray-500">
                      <span className="font-medium">Suggested remedy:</span> {feedback.remedy}
                    </p>
                  )}
                  {feedback.reply && (
                    <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm font-medium text-blue-700 mb-1">Admin Reply:</p>
                      <p className="text-sm text-blue-600">{feedback.reply}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
