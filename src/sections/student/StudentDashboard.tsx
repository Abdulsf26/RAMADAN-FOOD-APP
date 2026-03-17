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
  Users,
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
import { StudentVolunteers } from './StudentVolunteers';
import type { Announcement, Payment } from '@/types';
import logo1 from '@/assets/logo1.jpg';
import logo2 from '@/assets/logo2.png';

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
      <header className="glass-header sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20 sm:h-24 py-2">
            {/* Left side: Logos and Text */}
            <div className="flex items-center gap-3 sm:gap-5">
              <div className="flex items-center gap-2 sm:gap-4 bg-white/40 p-1 sm:p-2 rounded-xl backdrop-blur-sm border border-white/50 shadow-sm">
                <img src={logo1} alt="SSN Logo" className="h-14 sm:h-16 md:h-20 w-auto object-contain mix-blend-multiply" />
                <div className="w-px h-10 sm:h-14 bg-gray-300"></div>
                <img src={logo2} alt="SNU Logo" className="h-14 sm:h-16 md:h-20 w-auto object-contain mix-blend-multiply" />
              </div>
              <div className="hidden xl:block">
                <h1 className="text-lg xl:text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent drop-shadow-sm">SSN/SNU Muslims</h1>
                <p className="text-xs sm:text-sm font-medium text-gray-600">Ramadan Food Management</p>
              </div>
            </div>

            {/* Right Side */}
            <div className="flex items-center gap-3 md:gap-4">
              {/* Food Status */}
              {settings?.is_food_status_active && (
                <div className="flex items-center">
                  <Badge
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-bold shadow-sm uppercase tracking-tight
                      ${settings.food_status === 'delivered' ? 'bg-blue-500 text-white' :
                        settings.food_status === 'late' ? 'bg-red-500 text-white' :
                          settings.food_status === 'on-the-way' ? 'bg-amber-500 text-white' :
                            'bg-emerald-500 text-white'}`}
                  >
                    {settings.food_status === 'on-the-way' ? 'On the Way' : settings.food_status}
                  </Badge>
                </div>
              )}

              {/* Order Timer */}
              <div className="flex items-center">
                {isOrdersLocked ? (
                  <Badge variant="destructive" className="flex items-center gap-1.5 px-3 py-1.5 text-sm timer-badge animate-pulse-glow-red shadow-sm">
                    <Clock className="h-4 w-4" />
                    <span className="hidden sm:inline">Orders Locked</span>
                    <span className="sm:hidden">Locked</span>
                  </Badge>
                ) : timeUntilLock ? (
                  <Badge variant="outline" className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-amber-50 text-amber-700 border-amber-300 timer-badge animate-pulse-glow-amber shadow-sm">
                    <Clock className="h-4 w-4" />
                    <span className="hidden sm:inline">Lock in: {timeUntilLock.hours}h {timeUntilLock.minutes}m</span>
                    <span className="sm:hidden">{timeUntilLock.hours}h {timeUntilLock.minutes}m</span>
                  </Badge>
                ) : null}
              </div>

              {/* User Info & Logout */}
              <div className="hidden lg:flex items-center gap-2 text-sm font-medium bg-gray-50 px-3 py-1.5 rounded-full border border-gray-100">
                <User className="h-4 w-4 text-emerald-600" />
                <span className="text-gray-700 truncate max-w-[120px]">{student.name}</span>
              </div>
              <Button variant="ghost" size="icon" onClick={handleLogout} className="hover:bg-red-50 hover:text-red-600 transition-colors rounded-full" title="Logout">
                <LogOut className="h-5 w-5" />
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
            <TabsList className="w-full flex overflow-x-auto gap-1">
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
              <TabsTrigger value="volunteers" className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                <span className="hidden md:inline">Volunteers</span>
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
          <TabsContent value="volunteers">
            <StudentVolunteers />
          </TabsContent>
          <TabsContent value="settings">
            <StudentSettings />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
