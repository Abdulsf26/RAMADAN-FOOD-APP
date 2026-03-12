import React, { useState, useEffect } from 'react';
import { useAuth, useStudent } from '@/hooks/useAuth';
import { useSettings } from '@/hooks/useSettings';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Home, 
  Utensils, 
  CreditCard, 
  MessageSquare, 
  Bell, 
  Settings, 
  LogOut,
  Clock,
  Calendar,
  Moon,
  Sun,
  User,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { StudentHome } from './StudentHome';
import { StudentOrders } from './StudentOrders';
import { StudentPayments } from './StudentPayments';
import { StudentAnnouncements } from './StudentAnnouncements';
import { StudentFeedback } from './StudentFeedback';
import { StudentChat } from './StudentChat';
import { StudentSettings } from './StudentSettings';
import type { Announcement, Payment } from '@/types';

export function StudentDashboard() {
  const { logout } = useAuth();
  const student = useStudent();
  const { settings, getTimeUntilLock, isOrderLocked } = useSettings();
  const [activeTab, setActiveTab] = useState('home');
  const [unreadAnnouncements, setUnreadAnnouncements] = useState(0);
  const [pendingPayments, setPendingPayments] = useState(0);
  const [timeUntilLock, setTimeUntilLock] = useState<{ hours: number; minutes: number } | null>(null);
  const [isOrdersLocked, setIsOrdersLocked] = useState(false);

  // Timer for order lock
  useEffect(() => {
    const updateTimer = () => {
      const remaining = getTimeUntilLock();
      if (remaining) {
        setTimeUntilLock({ hours: remaining.hours, minutes: remaining.minutes });
      }
      setIsOrdersLocked(isOrderLocked());
    };

    updateTimer();
    const interval = setInterval(updateTimer, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [getTimeUntilLock, isOrderLocked]);

  // Fetch unread announcements count
  useEffect(() => {
    const fetchUnreadCount = async () => {
      if (!student) return;

      const { data: announcements } = await supabase
        .from('announcements')
        .select('id');

      const { data: reactions } = await supabase
        .from('announcement_reactions')
        .select('announcement_id')
        .eq('student_id', student.id);

      if (announcements && reactions) {
        const reactedIds = reactions.map(r => r.announcement_id);
        const unread = announcements.filter(a => !reactedIds.includes(a.id)).length;
        setUnreadAnnouncements(unread);
      }
    };

    fetchUnreadCount();
  }, [student]);

  // Fetch pending payments count
  useEffect(() => {
    const fetchPendingPayments = async () => {
      if (!student) return;

      const { data } = await supabase
        .from('payments')
        .select('id')
        .eq('student_id', student.id)
        .eq('status', 'pending');

      setPendingPayments(data?.length || 0);
    };

    fetchPendingPayments();
  }, [student]);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
  };

  if (!student) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navigation */}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-lg flex items-center justify-center">
                <Moon className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900">SSN/SNU Muslims</h1>
                <p className="text-xs text-gray-500">Ramadan Food Management</p>
              </div>
            </div>

            {/* Order Timer */}
            <div className="hidden md:flex items-center gap-4">
              {isOrdersLocked ? (
                <Badge variant="destructive" className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Orders Locked
                </Badge>
              ) : timeUntilLock ? (
                <Badge variant="outline" className="flex items-center gap-1 bg-amber-50 text-amber-700 border-amber-200">
                  <Clock className="h-3 w-3" />
                  Lock in: {timeUntilLock.hours}h {timeUntilLock.minutes}m
                </Badge>
              ) : null}
            </div>

            {/* User Info & Logout */}
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-2 text-sm">
                <User className="h-4 w-4 text-gray-400" />
                <span className="text-gray-700">{student.name}</span>
              </div>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          {/* Navigation Tabs */}
          <div className="bg-white rounded-lg shadow-sm border p-1">
            <TabsList className="w-full grid grid-cols-3 md:grid-cols-7 gap-1">
              <TabsTrigger value="home" className="flex items-center gap-2">
                <Home className="h-4 w-4" />
                <span className="hidden md:inline">Home</span>
              </TabsTrigger>
              <TabsTrigger value="orders" className="flex items-center gap-2">
                <Utensils className="h-4 w-4" />
                <span className="hidden md:inline">Orders</span>
              </TabsTrigger>
              <TabsTrigger value="payments" className="flex items-center gap-2 relative">
                <CreditCard className="h-4 w-4" />
                <span className="hidden md:inline">Payments</span>
                {pendingPayments > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {pendingPayments}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="announcements" className="flex items-center gap-2 relative">
                <Bell className="h-4 w-4" />
                <span className="hidden md:inline">Announcements</span>
                {unreadAnnouncements > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {unreadAnnouncements}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="feedback" className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                <span className="hidden md:inline">Feedback</span>
              </TabsTrigger>
              <TabsTrigger value="chat" className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                <span className="hidden md:inline">Chat</span>
              </TabsTrigger>
              <TabsTrigger value="settings" className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                <span className="hidden md:inline">Settings</span>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Tab Contents */}
          <TabsContent value="home">
            <StudentHome />
          </TabsContent>
          <TabsContent value="orders">
            <StudentOrders />
          </TabsContent>
          <TabsContent value="payments">
            <StudentPayments />
          </TabsContent>
          <TabsContent value="announcements">
            <StudentAnnouncements />
          </TabsContent>
          <TabsContent value="feedback">
            <StudentFeedback />
          </TabsContent>
          <TabsContent value="chat">
            <StudentChat />
          </TabsContent>
          <TabsContent value="settings">
            <StudentSettings />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
