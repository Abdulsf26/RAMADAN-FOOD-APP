import { useState, useEffect } from 'react';
import { useAuth, useAdmin } from '@/hooks/useAuth';
import { useSettings } from '@/hooks/useSettings';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  LayoutDashboard, 
  Users, 
  Utensils, 
  CreditCard, 
  MessageSquare, 
  Bell, 
  Settings, 
  LogOut,
  FileSpreadsheet,
  Shield,
  Loader2,
  Clock
} from 'lucide-react';
import { toast } from 'sonner';
import { AdminOverview } from './AdminOverview';
import { AdminDistribution } from './AdminDistribution';
import { AdminStudents } from './AdminStudents';
import { AdminPayments } from './AdminPayments';
import { AdminAnnouncements } from './AdminAnnouncements';
import { AdminFeedback } from './AdminFeedback';
import { AdminChat } from './AdminChat';
import { AdminSettings } from './AdminSettings';
import { AdminExcel } from './AdminExcel';
import { AdminVolunteers } from './AdminVolunteers';
import type { DashboardStats } from '@/types';

export function AdminDashboard() {
  const { logout } = useAuth();
  const admin = useAdmin();
  const { settings, getTimeUntilLock, isOrderLocked } = useSettings();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState<DashboardStats>({
    totalStudents: 0,
    totalOrdersTomorrow: 0,
    optedStudents: 0,
    notOptedStudents: 0,
    paidStudents: 0,
    unpaidStudents: 0,
    totalBoxesTomorrow: 0,
    totalRevenue: 0,
  });
  const [pendingPayments, setPendingPayments] = useState(0);
  const [unreadFeedback, setUnreadFeedback] = useState(0);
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
    const interval = setInterval(updateTimer, 60000);

    return () => clearInterval(interval);
  }, [getTimeUntilLock, isOrderLocked]);

  // Fetch dashboard stats
  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    // Total students
    const { data: studentsData } = await supabase
      .from('students')
      .select('id');
    
    const totalStudents = studentsData?.length || 0;

    // Tomorrow's orders
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    const { data: ordersData } = await supabase
      .from('food_orders')
      .select('student_id, box_count')
      .eq('order_date', tomorrowStr);

    const totalOrdersTomorrow = ordersData?.length || 0;
    const totalBoxesTomorrow = ordersData?.reduce((sum: number, o: any) => sum + (o.box_count || 0), 0) || 0;
    const optedStudents = new Set(ordersData?.map((o: any) => o.student_id)).size;

    // Payment stats
    const { data: paymentsData } = await supabase
      .from('payments')
      .select('status, total_amount');

    const paidStudents = paymentsData?.filter((p: any) => p.status === 'paid').length || 0;
    const pendingPaymentsCount = paymentsData?.filter((p: any) => p.status === 'pending').length || 0;
    const totalRevenue = paymentsData
      ?.filter((p: any) => p.status === 'paid')
      .reduce((sum: number, p: any) => sum + (p.total_amount || 0), 0) || 0;

    // Unread feedback
    const { data: feedbackData } = await supabase
      .from('feedbacks')
      .select('id')
      .eq('status', 'open');

    setStats({
      totalStudents,
      totalOrdersTomorrow,
      optedStudents,
      notOptedStudents: totalStudents - optedStudents,
      paidStudents,
      unpaidStudents: totalStudents - paidStudents,
      totalBoxesTomorrow,
      totalRevenue,
    });

    setPendingPayments(pendingPaymentsCount);
    setUnreadFeedback(feedbackData?.length || 0);
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
  };

  if (!admin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navigation */}
      <header className="bg-gradient-to-r from-emerald-700 to-emerald-800 text-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <Shield className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold">SSN/SNU Muslims</h1>
                <p className="text-xs text-emerald-200">Admin Dashboard</p>
              </div>
            </div>

            {/* Order Timer */}
            <div className="hidden md:flex items-center gap-4">
              {isOrdersLocked ? (
                <Badge variant="secondary" className="bg-red-500/20 text-white border-red-400">
                  <Clock className="h-3 w-3 mr-1" />
                  Orders Locked
                </Badge>
              ) : timeUntilLock ? (
                <Badge variant="secondary" className="bg-amber-500/20 text-white border-amber-400">
                  <Clock className="h-3 w-3 mr-1" />
                  Lock in: {timeUntilLock.hours}h {timeUntilLock.minutes}m
                </Badge>
              ) : null}
            </div>

            {/* User Info & Logout */}
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-2 text-sm">
                <span className="text-emerald-200">Welcome,</span>
                <span>{admin.name}</span>
              </div>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="text-white hover:bg-white/10">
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
            <TabsList className="w-full grid grid-cols-3 md:grid-cols-10 gap-1">
              <TabsTrigger value="overview" className="flex items-center gap-1 text-xs md:text-sm">
                <LayoutDashboard className="h-3 w-3 md:h-4 md:w-4" />
                <span className="hidden md:inline">Overview</span>
              </TabsTrigger>
              <TabsTrigger value="distribution" className="flex items-center gap-1 text-xs md:text-sm">
                <Utensils className="h-3 w-3 md:h-4 md:w-4" />
                <span className="hidden md:inline">Distribution</span>
              </TabsTrigger>
              <TabsTrigger value="students" className="flex items-center gap-1 text-xs md:text-sm">
                <Users className="h-3 w-3 md:h-4 md:w-4" />
                <span className="hidden md:inline">Students</span>
              </TabsTrigger>
              <TabsTrigger value="payments" className="flex items-center gap-1 text-xs md:text-sm relative">
                <CreditCard className="h-3 w-3 md:h-4 md:w-4" />
                <span className="hidden md:inline">Payments</span>
                {pendingPayments > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {pendingPayments}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="announcements" className="flex items-center gap-1 text-xs md:text-sm">
                <Bell className="h-3 w-3 md:h-4 md:w-4" />
                <span className="hidden md:inline">Announcements</span>
              </TabsTrigger>
              <TabsTrigger value="feedback" className="flex items-center gap-1 text-xs md:text-sm relative">
                <MessageSquare className="h-3 w-3 md:h-4 md:w-4" />
                <span className="hidden md:inline">Feedback</span>
                {unreadFeedback > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {unreadFeedback}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="chat" className="flex items-center gap-1 text-xs md:text-sm">
                <MessageSquare className="h-3 w-3 md:h-4 md:w-4" />
                <span className="hidden md:inline">Chat</span>
              </TabsTrigger>
              <TabsTrigger value="volunteers" className="flex items-center gap-1 text-xs md:text-sm">
                <Users className="h-3 w-3 md:h-4 md:w-4" />
                <span className="hidden md:inline">Volunteers</span>
              </TabsTrigger>
              <TabsTrigger value="excel" className="flex items-center gap-1 text-xs md:text-sm">
                <FileSpreadsheet className="h-3 w-3 md:h-4 md:w-4" />
                <span className="hidden md:inline">Excel</span>
              </TabsTrigger>
              <TabsTrigger value="settings" className="flex items-center gap-1 text-xs md:text-sm">
                <Settings className="h-3 w-3 md:h-4 md:w-4" />
                <span className="hidden md:inline">Settings</span>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Tab Contents */}
          <TabsContent value="overview">
            <AdminOverview stats={stats} />
          </TabsContent>
          <TabsContent value="distribution">
            <AdminDistribution />
          </TabsContent>
          <TabsContent value="students">
            <AdminStudents />
          </TabsContent>
          <TabsContent value="payments">
            <AdminPayments />
          </TabsContent>
          <TabsContent value="announcements">
            <AdminAnnouncements />
          </TabsContent>
          <TabsContent value="feedback">
            <AdminFeedback />
          </TabsContent>
          <TabsContent value="chat">
            <AdminChat />
          </TabsContent>
          <TabsContent value="volunteers">
            <AdminVolunteers />
          </TabsContent>
          <TabsContent value="excel">
            <AdminExcel />
          </TabsContent>
          <TabsContent value="settings">
            <AdminSettings />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
