import React, { useState, useEffect } from 'react';
import { useStudent } from '@/hooks/useAuth';
import { useSettings } from '@/hooks/useSettings';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Moon,
  Sun,
  Clock,
  Utensils,
  Calendar,
  MapPin,
  CreditCard,
  AlertCircle,
  MessageSquare,
  Bell,
  Lock as LockIcon
} from 'lucide-react';
import { format, addDays } from 'date-fns';
import { toast } from 'sonner';
import type { FoodOrder, Payment, Announcement } from '@/types';

export function StudentHome() {
  const student = useStudent();
  const { settings, isDateLocked } = useSettings();
  const [tomorrowOrder, setTomorrowOrder] = useState<FoodOrder | null>(null);
  const [pendingPayment, setPendingPayment] = useState<Payment | null>(null);
  const [latestAnnouncement, setLatestAnnouncement] = useState<Announcement | null>(null);

  useEffect(() => {
    if (!student) return;

    const fetchData = async () => {
      // Fetch tomorrow's order
      const tomorrow = format(addDays(new Date(), 1), 'yyyy-MM-dd');
      const { data: orderData } = await supabase
        .from('food_orders')
        .select('*')
        .eq('student_id', student.id)
        .eq('order_date', tomorrow)
        .single();

      if (orderData) {
        setTomorrowOrder(orderData as FoodOrder);
      } else {
        setTomorrowOrder(null);
      }

      // Fetch pending payment
      const { data: paymentData } = await supabase
        .from('payments')
        .select('*')
        .eq('student_id', student.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (paymentData) {
        setPendingPayment(paymentData as Payment);
      } else {
        setPendingPayment(null);
      }

      // Fetch latest announcement
      const { data: announcementData } = await supabase
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (announcementData) {
        setLatestAnnouncement(announcementData as Announcement);
      } else {
        setLatestAnnouncement(null);
      }
    };

    fetchData();

    // Subscribe to order changes
    const subscription = supabase
      .channel(`student_home_${student.id}`)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'food_orders', filter: `student_id=eq.${student.id}` },
        () => fetchData()
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [student]);

  const updateTomorrowOrder = async (count: number) => {
    if (!student) return;

    const tomorrowDate = addDays(new Date(), 1);
    const isLocked = isDateLocked(tomorrowDate);

    if (isLocked) {
      toast.error('Orders for tomorrow are locked');
      return;
    }

    const tomorrowStr = format(tomorrowDate, 'yyyy-MM-dd');

    try {
      if (count === 0) {
        await supabase
          .from('food_orders')
          .delete()
          .eq('student_id', student.id)
          .eq('order_date', tomorrowStr);
        setTomorrowOrder(null);
      } else {
        const { data, error } = await supabase
          .from('food_orders')
          .upsert({
            student_id: student.id,
            order_date: tomorrowStr,
            box_count: count,
            status: 'ordered',
            updated_at: new Date().toISOString()
          }, { onConflict: 'student_id,order_date' })
          .select()
          .single();

        if (error) throw error;
        setTomorrowOrder(data as FoodOrder);
      }
      toast.success(`Tomorrow's order updated to ${count} boxes`);
    } catch (error: unknown) {
      if (error instanceof Error) {
        toast.error('Failed to update order: ' + error.message);
      } else {
        toast.error('Failed to update order');
      }
    }
  };

  if (!student) return null;

  const tomorrow = addDays(new Date(), 1);
  const isTomorrowLocked = isDateLocked(tomorrow);

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10">

      {/* Clean Welcome Header */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome, {student.name}</h1>
          <p className="text-sm text-gray-500 mt-1">{student.department} • {student.college}</p>
        </div>
        <div className="text-right">
          <p className="text-sm font-medium text-gray-900">{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
        </div>
      </div>

      {/* Admin Broadcast Message */}
      {settings?.broadcast_message && (
        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-r-xl shadow-sm flex items-start gap-3">
          <Bell className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-blue-900">Official Announcement</h3>
            <p className="text-sm text-blue-800 mt-1">{settings.broadcast_message}</p>
          </div>
        </div>
      )}

      {/* Essential Grid: Ordering & Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* Tomorrow's Order Card */}
        <Card className="md:col-span-2 border-gray-200 shadow-sm overflow-hidden">
          <CardHeader className="bg-gray-50/50 border-b border-gray-100 pb-4">
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg font-bold flex items-center gap-2 text-gray-900">
                <Utensils className="h-5 w-5 text-emerald-600" />
                Tomorrow's Sahar
              </CardTitle>
              <Badge
                variant="outline"
                className={`uppercase text-[10px] font-bold tracking-wider py-1
                  ${tomorrowOrder?.status === 'collected' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                    tomorrowOrder?.status === 'on-the-way' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                      tomorrowOrder?.status === 'delivered' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                        tomorrowOrder?.status === 'late' ? 'bg-red-50 text-red-700 border-red-200' :
                          tomorrowOrder?.box_count ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                            'bg-gray-100 text-gray-600 border-gray-200'}`}
              >
                {tomorrowOrder?.status ? tomorrowOrder.status.replace(/-/g, ' ') : (tomorrowOrder?.box_count ? 'Ordered' : 'Not Ordered')}
              </Badge>
            </div>
            <p className="text-xs text-gray-500 mt-1">{format(tomorrow, 'EEEE, MMM d')}</p>
          </CardHeader>

          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row items-center gap-6 justify-between">

              <div className="text-center sm:text-left">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Boxes Opted</p>
                <div className="text-5xl font-black text-gray-900 leading-none">{tomorrowOrder?.box_count || 0}</div>
              </div>

              <div className="flex bg-gray-100 rounded-lg p-1 gap-1">
                {[0, 1, 2, 3].map((count) => (
                  <Button
                    key={count}
                    variant={tomorrowOrder?.box_count === count ? "default" : "ghost"}
                    className={`w-12 h-12 rounded-md font-bold text-lg
                      ${tomorrowOrder?.box_count === count
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'}
                    `}
                    onClick={() => updateTomorrowOrder(count)}
                    disabled={isTomorrowLocked}
                  >
                    {count}
                  </Button>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-xs font-medium">
              {isTomorrowLocked ? (
                <div className="flex items-center gap-1.5 text-red-600">
                  <LockIcon className="h-3.5 w-3.5" />
                  <span>Orders Locked</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-emerald-600">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Orders close at {settings?.order_lock_time || '5:30 PM'}</span>
                </div>
              )}
              <span className="text-gray-400 italic">Auto-saves instantly</span>
            </div>
          </CardContent>
        </Card>

        {/* Status Column */}
        <div className="space-y-6">

          {/* Payment Snapshot */}
          <Card className="border-gray-200 shadow-sm">
            <CardHeader className="bg-gray-50/50 border-b border-gray-100 py-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2 text-gray-700">
                <CreditCard className="h-4 w-4 text-emerald-600" />
                Latest Payment
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              {pendingPayment ? (
                <div className="space-y-3">
                  <div className="flex justify-between items-baseline">
                    <span className="text-2xl font-black text-gray-900">₹{pendingPayment.total_amount}</span>
                    <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] uppercase">Pending</Badge>
                  </div>
                  {pendingPayment.admin_remarks && (
                    <div className="bg-amber-50 rounded-md p-2 border border-amber-100 flex gap-2">
                      <AlertCircle className="h-3 w-3 text-amber-600 shrink-0 mt-0.5" />
                      <p className="text-[10px] text-amber-800 leading-tight">{pendingPayment.admin_remarks}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 text-emerald-600 font-medium text-sm py-2">
                  <div className="h-2 w-2 rounded-full bg-emerald-500" />
                  No pending payments
                </div>
              )}
            </CardContent>
          </Card>

          {/* Latest Announcement */}
          {latestAnnouncement ? (
            <Card className="border-gray-200 shadow-sm">
              <CardHeader className="bg-gray-50/50 border-b border-gray-100 py-3">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-sm font-bold flex items-center gap-2 text-gray-700">
                    <MessageSquare className="h-4 w-4 text-blue-600" />
                    Update
                  </CardTitle>
                  <span className="text-[10px] text-gray-400">{format(new Date(latestAnnouncement.created_at), 'MMM d')}</span>
                </div>
              </CardHeader>
              <CardContent className="p-4">
                <h4 className="font-bold text-gray-900 text-sm mb-1 line-clamp-1">{latestAnnouncement.title}</h4>
                <p className="text-gray-600 text-xs line-clamp-2">{latestAnnouncement.content}</p>
              </CardContent>
            </Card>
          ) : null}

        </div>
      </div>

      {/* Timings & Venues Section (Highly Readable) */}
      <h2 className="text-lg font-bold text-gray-900 pt-4 flex items-center gap-2">
        <Clock className="h-5 w-5 text-gray-500" />
        Daily Schedule & Locations
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Timings Table */}
        <Card className="border-gray-200 shadow-sm overflow-hidden">
          <div className="bg-gray-50 border-b border-gray-100 px-4 py-3">
            <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Prayer & Fasting Times</h3>
          </div>
          <div className="divide-y divide-gray-100">
            {/* Sahar & Iftar Highlighted */}
            <div className="grid grid-cols-2 divide-x divide-gray-100 bg-emerald-50/30">
              <div className="p-4 text-center">
                <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-1 flex justify-center items-center gap-1">
                  <Moon className="h-3 w-3" /> Sahar
                </p>
                <p className="text-xl font-black text-gray-900">{settings?.sahar_time || '--:--'}</p>
              </div>
              <div className="p-4 text-center">
                <p className="text-xs font-bold text-amber-600 uppercase tracking-widest mb-1 flex justify-center items-center gap-1">
                  <Sun className="h-3 w-3" /> Iftar
                </p>
                <p className="text-xl font-black text-gray-900">{settings?.iftar_time || '--:--'}</p>
              </div>
            </div>
            {/* Regular Prayers */}
            <div className="flex justify-between items-center p-4">
              <div className="space-y-1 text-center flex-1 border-r border-gray-100">
                <p className="text-[10px] text-gray-500 uppercase font-bold">Fajr</p>
                <p className="text-sm font-bold text-gray-800">{settings?.fajr_time || '--:--'}</p>
              </div>
              <div className="space-y-1 text-center flex-1 border-r border-gray-100">
                <p className="text-[10px] text-gray-500 uppercase font-bold">Dhuhr</p>
                <p className="text-sm font-bold text-gray-800">{settings?.dhuhr_time || '--:--'}</p>
              </div>
              <div className="space-y-1 text-center flex-1 border-r border-gray-100">
                <p className="text-[10px] text-gray-500 uppercase font-bold">Asr</p>
                <p className="text-sm font-bold text-gray-800">{settings?.asr_time || '--:--'}</p>
              </div>
              <div className="space-y-1 text-center flex-1 border-r border-gray-100">
                <p className="text-[10px] text-gray-500 uppercase font-bold">Maghrib</p>
                <p className="text-sm font-bold text-gray-800">{settings?.maghrib_time || '--:--'}</p>
              </div>
              <div className="space-y-1 text-center flex-1">
                <p className="text-[10px] text-gray-500 uppercase font-bold">Isha</p>
                <p className="text-sm font-bold text-gray-800">{settings?.isha_time || '--:--'}</p>
              </div>
            </div>
          </div>
        </Card>

        {/* Venues Info */}
        <Card className="border-gray-200 shadow-sm overflow-hidden">
          <div className="bg-gray-50 border-b border-gray-100 px-4 py-3">
            <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider flex items-center gap-2">
              <MapPin className="h-4 w-4 text-red-500" />
              Locations
            </h3>
          </div>
          <div className="divide-y divide-gray-100 h-full flex flex-col">
            <div className="p-5 flex-1 space-y-2">
              <div className="flex items-center gap-2 text-indigo-600 mb-1">
                <Calendar className="h-4 w-4" />
                <h4 className="text-sm font-bold uppercase tracking-wider">Jummah Details</h4>
              </div>
              <p className="text-sm text-gray-600"><span className="font-semibold text-gray-900">Time:</span> {settings?.jummah_time || 'Check Announcements'}</p>
              <p className="text-sm text-gray-600"><span className="font-semibold text-gray-900">Venue:</span> {settings?.jummah_venue || 'TBD'}</p>
            </div>

            <div className="p-5 flex-1 bg-gray-50/50 space-y-2">
              <div className="flex items-center gap-2 text-emerald-600 mb-1">
                <MapPin className="h-4 w-4" />
                <h4 className="text-sm font-bold uppercase tracking-wider">Food Distribution</h4>
              </div>
              <p className="text-sm text-gray-700 font-medium">
                {settings?.food_distribution_venue || 'Refer to daily communications'}
              </p>
            </div>
          </div>
        </Card>

      </div>
    </div>
  );
}
