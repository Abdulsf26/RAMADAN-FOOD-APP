import { useState, useEffect, useCallback } from 'react';
import { format, addDays } from 'date-fns';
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
import logo1 from '@/assets/logo1.jpg';
import logo2 from '@/assets/logo2.png';

export function AdminDashboard() {
  const { logout } = useAuth();
  const admin = useAdmin();
  const { settings, getTimeUntilLock, isOrderLocked } = useSettings();
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedDate, setSelectedDate] = useState<Date>(addDays(new Date(), 1));
  const [stats, setStats] = useState<DashboardStats>({
    totalStudents: 0,
    totalOrdersTomorrow: 0,
    optedStudents: 0,
    notOptedStudents: 0,
    paidStudents: 0,
    unpaidStudents: 0,
    totalBoxesTomorrow: 0,
    totalRevenue: 0,
    lastBillSummary: {
      period: '',
      paidCount: 0,
      unpaidCount: 0
    }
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

  const fetchPendingPayments = useCallback(async () => {
    const { data: paymentsData } = await supabase
      .from('payments')
      .select('status, screenshot_url');
    const pendingCount = paymentsData?.filter((p: any) => p.status === 'pending' && p.screenshot_url).length || 0;
    setPendingPayments(pendingCount);
  }, []);

  const fetchUnreadFeedback = useCallback(async () => {
    const { data: feedbackData } = await supabase
      .from('feedbacks')
      .select('id')
      .eq('status', 'open');
    setUnreadFeedback(feedbackData?.length || 0);
  }, []);

  const fetchStats = useCallback(async (date: Date = selectedDate) => {
    const formattedDate = format(date, 'yyyy-MM-dd');

    // Total students
    const { count: totalStudents } = await supabase
      .from('students')
      .select('*', { count: 'exact', head: true });

    // Orders for the selected date
    const { data: ordersData } = await supabase
      .from('food_orders')
      .select('student_id, box_count')
      .eq('order_date', formattedDate);

    const totalOrdersTomorrow = ordersData?.length || 0;
    const totalBoxesTomorrow = ordersData?.reduce((sum: number, o: any) => sum + (o.box_count || 0), 0) || 0;
    const optedStudents = new Set(ordersData?.map((o: any) => o.student_id)).size;

    // Payment stats
    const { data: paymentsData } = await supabase
      .from('payments')
      .select('status, total_amount');

    const paidStudents = paymentsData?.filter((p: any) => p.status === 'paid').length || 0;
    const totalRevenue = paymentsData
      ?.filter((p: any) => p.status === 'paid')
      .reduce((sum: number, p: any) => sum + (p.total_amount || 0), 0) || 0;

    // Last created bill stats
    const { data: lastBillData } = await supabase
      .from('payments')
      .select('id, status, period_start, period_end')
      .order('period_end', { ascending: false })
      .limit(1);

    let lastBillSummary = { period: 'No bills found', paidCount: 0, unpaidCount: 0 };

    if (lastBillData && lastBillData.length > 0) {
      const { period_start, period_end } = lastBillData[0];
      const periodStr = `${format(new Date(period_start), 'MMM d')} - ${format(new Date(period_end), 'MMM d, yyyy')}`;

      const { data: periodPayments } = await supabase
        .from('payments')
        .select('status')
        .eq('period_start', period_start)
        .eq('period_end', period_end);

      const paidCount = periodPayments?.filter(p => p.status === 'paid').length || 0;
      const unpaidCount = (periodPayments?.length || 0) - paidCount;

      lastBillSummary = {
        period: periodStr,
        paidCount,
        unpaidCount
      };
    }

    setStats({
      totalStudents: totalStudents || 0,
      totalOrdersTomorrow,
      optedStudents,
      notOptedStudents: (totalStudents || 0) - optedStudents,
      paidStudents,
      unpaidStudents: (totalStudents || 0) - paidStudents,
      totalBoxesTomorrow,
      totalRevenue,
      lastBillSummary
    });
  }, [selectedDate]);

  // Initial fetch and re-fetch on date change
  useEffect(() => {
    fetchStats(selectedDate);
    fetchPendingPayments();
    fetchUnreadFeedback();
  }, [fetchStats, fetchPendingPayments, fetchUnreadFeedback, selectedDate]);

  // Subscribe to order updates
  useEffect(() => {
    const ordersSubscription = supabase
      .channel('admin_orders_alerts')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'food_orders' },
        () => {
          fetchStats(selectedDate);
        }
      )
      .subscribe();

    return () => {
      ordersSubscription.unsubscribe();
    };
  }, [fetchStats, selectedDate]);

  // Subscribe to payment updates
  useEffect(() => {
    const paymentsSubscription = supabase
      .channel('admin_payments_alerts')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'payments' },
        async (payload) => {
          const updated = payload.new as any;
          // Notify if a student just uploaded a screenshot
          if (updated && updated.status === 'pending' && updated.screenshot_url) {
            // Only notify if it's an update where screenshot was just added,
            // but for badge count we refresh on any relevant change
            fetchPendingPayments(); // Refresh pending payments badge
            fetchStats(selectedDate); // General refresh for status changes
          } else {
            fetchPendingPayments(); // Refresh pending payments badge
            fetchStats(selectedDate); // General refresh for status changes
          }
        }
      )
      .subscribe();

    return () => {
      paymentsSubscription.unsubscribe();
    };
  }, [fetchPendingPayments, fetchStats, selectedDate]);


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
                <p className="text-xs sm:text-sm font-medium text-emerald-700">Admin Dashboard</p>
              </div>
            </div>

            {/* Right Side */}
            <div className="flex items-center gap-3 md:gap-4">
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
              <div className="hidden lg:flex items-center gap-2 text-sm font-medium bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100">
                <Shield className="h-4 w-4 text-emerald-600" />
                <span className="text-emerald-800 truncate max-w-[120px]">{admin.name}</span>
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
          <div className="bg-white rounded-lg shadow-sm border p-1 overflow-x-auto">
            <TabsList className="w-full flex gap-1 min-w-max">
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
            {activeTab === 'overview' && (
              <AdminOverview
                stats={stats}
                selectedDate={selectedDate}
                onDateChange={setSelectedDate}
              />
            )}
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
