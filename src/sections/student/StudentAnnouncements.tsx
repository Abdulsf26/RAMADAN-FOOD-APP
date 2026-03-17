import React, { useState, useEffect } from 'react';
import { useStudent } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Bell,
  Calendar,
  User,
  ThumbsUp,
  Heart,
  Smile,
  Frown,
  PartyPopper
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import type { Announcement, AnnouncementReaction } from '@/types';

const REACTIONS = [
  { icon: ThumbsUp, label: 'like', color: 'text-blue-500' },
  { icon: Heart, label: 'love', color: 'text-red-500' },
  { icon: Smile, label: 'happy', color: 'text-amber-500' },
  { icon: PartyPopper, label: 'celebrate', color: 'text-purple-500' },
];

export function StudentAnnouncements() {
  const student = useStudent();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [reactions, setReactions] = useState<Record<string, string>>({});
  const [reactionCounts, setReactionCounts] = useState<Record<string, Record<string, number>>>({});

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    // Fetch announcements
    const { data: announcementsData } = await supabase
      .from('announcements')
      .select('*')
      .order('created_at', { ascending: false });

    if (announcementsData) {
      setAnnouncements(announcementsData as Announcement[]);
    }

    // Fetch user's reactions
    if (student) {
      const { data: reactionsData } = await supabase
        .from('announcement_reactions')
        .select('*')
        .eq('student_id', student.id);

      if (reactionsData) {
        const reactionsMap: Record<string, string> = {};
        reactionsData.forEach((r) => {
          reactionsMap[r.announcement_id] = r.reaction;
        });
        setReactions(reactionsMap);
      }
    }

    // Fetch reaction counts
    const { data: allReactions } = await supabase
      .from('announcement_reactions')
      .select('announcement_id, reaction');

    if (allReactions) {
      const counts: Record<string, Record<string, number>> = {};
      allReactions.forEach((r) => {
        if (!counts[r.announcement_id]) {
          counts[r.announcement_id] = {};
        }
        counts[r.announcement_id][r.reaction] = (counts[r.announcement_id][r.reaction] || 0) + 1;
      });
      setReactionCounts(counts);
    }
  };

  const handleReaction = async (announcementId: string, reaction: string) => {
    if (!student) return;

    try {
      const existingReaction = reactions[announcementId];

      if (existingReaction === reaction) {
        // Remove reaction
        await supabase
          .from('announcement_reactions')
          .delete()
          .eq('announcement_id', announcementId)
          .eq('student_id', student.id);

        setReactions(prev => {
          const newReactions = { ...prev };
          delete newReactions[announcementId];
          return newReactions;
        });
      } else {
        // Add or update reaction
        await supabase
          .from('announcement_reactions')
          .upsert(
            {
              announcement_id: announcementId,
              student_id: student.id,
              reaction
            },
            { onConflict: 'announcement_id,student_id' }
          );

        setReactions(prev => ({ ...prev, [announcementId]: reaction }));
      }

      // Refresh reaction counts
      const { data: allReactions } = await supabase
        .from('announcement_reactions')
        .select('announcement_id, reaction');

      if (allReactions) {
        const counts: Record<string, Record<string, number>> = {};
        allReactions.forEach((r) => {
          if (!counts[r.announcement_id]) {
            counts[r.announcement_id] = {};
          }
          counts[r.announcement_id][r.reaction] = (counts[r.announcement_id][r.reaction] || 0) + 1;
        });
        setReactionCounts(counts);
      }
    } catch (error: unknown) {
      toast.error('Failed to react: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Announcements</h2>
        <p className="text-gray-500">Stay updated with the latest news and information</p>
      </div>

      {/* Announcements List */}
      <div className="space-y-4">
        {announcements.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Bell className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No announcements yet</p>
            </CardContent>
          </Card>
        ) : (
          announcements.map((announcement) => (
            <Card key={announcement.id} className="overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-xl">{announcement.title}</CardTitle>
                    <CardDescription className="flex items-center gap-2 mt-1">
                      <Calendar className="h-3 w-3" />
                      {format(new Date(announcement.created_at), 'MMMM d, yyyy')}
                      <span className="text-gray-300">|</span>
                      <User className="h-3 w-3" />
                      Admin
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="bg-emerald-50 text-emerald-700">
                    New
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 whitespace-pre-wrap">{announcement.content}</p>

                {/* Reactions */}
                <div className="mt-4 pt-4 border-t">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-500 mr-2">React:</span>
                    {REACTIONS.map(({ icon: Icon, label, color }) => {
                      const isActive = reactions[announcement.id] === label;
                      const count = reactionCounts[announcement.id]?.[label] || 0;

                      return (
                        <Button
                          key={label}
                          variant="ghost"
                          size="sm"
                          onClick={() => handleReaction(announcement.id, label)}
                          className={`flex items-center gap-1 ${isActive ? 'bg-gray-100' : ''}`}
                        >
                          <Icon className={`h-4 w-4 ${isActive ? color : 'text-gray-400'}`} />
                          {count > 0 && <span className="text-xs">{count}</span>}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
