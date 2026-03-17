import { useState, useEffect } from 'react';
import { useAdmin } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
  Bell,
  Plus,
  Edit,
  Trash2,
  Calendar,
  User,
  Send,
  ThumbsUp,
  Heart,
  Smile,
  PartyPopper,
  ChevronDown,
  ChevronUp,
  Eye
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';
import { format } from 'date-fns';
import type { Announcement } from '@/types';

interface ReactionDetail {
  reaction: string;
  student_id: string;
  students: { name: string; student_id: string } | null;
}

const REACTION_ICONS: Record<string, React.ElementType> = {
  like: ThumbsUp,
  love: Heart,
  happy: Smile,
  celebrate: PartyPopper,
};

const REACTION_COLORS: Record<string, string> = {
  like: 'text-blue-500',
  love: 'text-red-500',
  happy: 'text-amber-500',
  celebrate: 'text-purple-500',
};

export function AdminAnnouncements() {
  const admin = useAdmin();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [expandedReactions, setExpandedReactions] = useState<Record<string, boolean>>({});
  const [reactionDetails, setReactionDetails] = useState<Record<string, ReactionDetail[]>>({});

  // Form states
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    const { data } = await supabase
      .from('announcements')
      .select('*')
      .order('created_at', { ascending: false });

    if (data) {
      setAnnouncements(data as Announcement[]);
      // Fetch reaction details for all announcements
      fetchAllReactions(data.map((a: any) => a.id));
    }
  };

  const fetchAllReactions = async (announcementIds: string[]) => {
    if (announcementIds.length === 0) return;

    const { data } = await supabase
      .from('announcement_reactions')
      .select('announcement_id, reaction, student_id, students(name, student_id)')
      .in('announcement_id', announcementIds);

    if (data) {
      const grouped: Record<string, ReactionDetail[]> = {};
      data.forEach((r: any) => {
        if (!grouped[r.announcement_id]) {
          grouped[r.announcement_id] = [];
        }
        grouped[r.announcement_id].push(r);
      });
      setReactionDetails(grouped);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!admin) return;

    setIsSubmitting(true);

    try {
      if (editingAnnouncement) {
        const { error } = await supabase
          .from('announcements')
          .update({
            title,
            content,
            updated_at: new Date().toISOString(),
          } as any)
          .eq('id', editingAnnouncement.id);

        if (error) throw error;
        toast.success('Announcement updated successfully!');
      } else {
        const { error } = await supabase
          .from('announcements')
          .insert({
            title,
            content,
            created_by: admin.id,
          } as any);

        if (error) throw error;
        toast.success('Announcement created successfully!');
      }

      setIsDialogOpen(false);
      setEditingAnnouncement(null);
      setTitle('');
      setContent('');
      fetchAnnouncements();
    } catch (error: unknown) {
      toast.error('Failed to save announcement: ' + getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (announcement: Announcement) => {
    setEditingAnnouncement(announcement);
    setTitle(announcement.title);
    setContent(announcement.content);
    setIsDialogOpen(true);
  };

  const handleDelete = async (announcementId: string) => {
    if (!confirm('Are you sure you want to delete this announcement?')) return;

    try {
      const { error } = await supabase
        .from('announcements')
        .delete()
        .eq('id', announcementId);

      if (error) throw error;
      toast.success('Announcement deleted successfully!');
      fetchAnnouncements();
    } catch (error: unknown) {
      toast.error('Failed to delete announcement: ' + getErrorMessage(error));
    }
  };

  const toggleReactions = (announcementId: string) => {
    setExpandedReactions(prev => ({ ...prev, [announcementId]: !prev[announcementId] }));
  };

  const getReactionSummary = (announcementId: string) => {
    const reactions = reactionDetails[announcementId] || [];
    const counts: Record<string, number> = {};
    reactions.forEach(r => {
      counts[r.reaction] = (counts[r.reaction] || 0) + 1;
    });
    return counts;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Announcements</h2>
          <p className="text-gray-500">Create and manage announcements</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => { setEditingAnnouncement(null); setTitle(''); setContent(''); }}>
              <Plus className="h-4 w-4 mr-2" />
              New Announcement
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingAnnouncement ? 'Edit Announcement' : 'Create Announcement'}</DialogTitle>
              <DialogDescription>
                {editingAnnouncement ? 'Update the announcement details' : 'Create a new announcement for all students'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  placeholder="Enter announcement title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="content">Content *</Label>
                <Textarea
                  id="content"
                  placeholder="Enter announcement content..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={6}
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  <Send className="h-4 w-4 mr-2" />
                  {isSubmitting ? 'Publishing...' : (editingAnnouncement ? 'Update' : 'Publish')}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Announcements List */}
      <div className="space-y-4">
        {announcements.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Bell className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No announcements yet</p>
              <p className="text-sm text-gray-400">Create your first announcement to notify students</p>
            </CardContent>
          </Card>
        ) : (
          announcements.map((announcement) => {
            const reactionCounts = getReactionSummary(announcement.id);
            const totalReactions = Object.values(reactionCounts).reduce((a, b) => a + b, 0);
            const isExpanded = expandedReactions[announcement.id];
            const details = reactionDetails[announcement.id] || [];

            return (
              <Card key={announcement.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <CardTitle className="text-xl">{announcement.title}</CardTitle>
                      <CardDescription className="flex items-center gap-2 mt-1 flex-wrap">
                        <Calendar className="h-3 w-3 flex-shrink-0" />
                        {format(new Date(announcement.created_at), 'MMMM d, yyyy')}
                        <span className="text-gray-300">|</span>
                        <User className="h-3 w-3 flex-shrink-0" />
                        Admin
                        {announcement.updated_at !== announcement.created_at && (
                          <>
                            <span className="text-gray-300">|</span>
                            <span className="text-amber-600">Edited</span>
                          </>
                        )}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(announcement)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(announcement.id)}>
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-gray-700 whitespace-pre-wrap">{announcement.content}</p>

                  {/* Reaction Summary */}
                  {totalReactions > 0 && (
                    <div className="border-t pt-4">
                      <button
                        onClick={() => toggleReactions(announcement.id)}
                        className="flex items-center gap-3 text-sm text-gray-600 hover:text-gray-900 transition-all w-full group"
                      >
                        <div className="flex -space-x-2 mr-1">
                          {Object.keys(reactionCounts).slice(0, 3).map((r) => {
                            const Icon = REACTION_ICONS[r];
                            return (
                              <div key={r} className={`w-6 h-6 rounded-full bg-white border border-gray-100 flex items-center justify-center shadow-sm ${REACTION_COLORS[r]}`}>
                                <Icon className="h-3 w-3" />
                              </div>
                            );
                          })}
                        </div>
                        <span className="font-semibold text-gray-700 group-hover:underline">
                          {totalReactions} {totalReactions === 1 ? 'Reaction' : 'Reactions'}
                        </span>
                        <div className="flex items-center gap-1.5 ml-2">
                          {Object.entries(reactionCounts).map(([reaction, count]) => {
                            const Icon = REACTION_ICONS[reaction];
                            return (
                              <Badge key={reaction} variant="secondary" className="h-5 px-1.5 flex items-center gap-1 bg-gray-50 text-gray-500 border-none">
                                <Icon className={`h-2.5 w-2.5 ${REACTION_COLORS[reaction]}`} />
                                <span className="text-[10px]">{count}</span>
                              </Badge>
                            );
                          })}
                        </div>
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 ml-auto text-gray-400" />
                        ) : (
                          <ChevronDown className="h-4 w-4 ml-auto text-gray-400" />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="mt-4 space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                          {Object.entries(reactionCounts).map(([reaction, count]) => {
                            const Icon = REACTION_ICONS[reaction];
                            if (!Icon) return null;
                            const studentsWithReaction = details.filter(d => d.reaction === reaction);
                            return (
                              <div key={reaction} className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                                <div className="flex items-center gap-2 mb-2.5">
                                  <div className={`w-7 h-7 rounded-full bg-white flex items-center justify-center shadow-sm ${REACTION_COLORS[reaction]}`}>
                                    <Icon className="h-4 w-4" />
                                  </div>
                                  <span className="text-sm font-bold capitalize text-gray-700">{reaction}</span>
                                  <Badge className="bg-white text-gray-600 border border-gray-100 shadow-none text-[10px] h-5">{count}</Badge>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  {studentsWithReaction.map((s, i) => (
                                    <div key={i} className="flex items-center gap-1.5 bg-white px-2 py-1 rounded-md border border-gray-100 text-[11px] text-gray-600 shadow-sm">
                                      <div className="w-1.5 h-1.5 rounded-full bg-gray-300" />
                                      <span className="font-medium">{s.students?.name || 'Student'}</span>
                                      <span className="text-gray-300">({s.students?.student_id || 'ID'})</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
