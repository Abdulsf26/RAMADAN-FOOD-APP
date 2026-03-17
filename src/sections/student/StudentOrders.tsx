import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useStudent } from '@/hooks/useAuth';
import { useSettings } from '@/hooks/useSettings';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Calendar,
  Utensils,
  Clock,
  Save,
  AlertCircle,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Lock as LockIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { format, addDays, startOfWeek, addWeeks, isBefore, isAfter, isSameDay, parseISO } from 'date-fns';
import type { FoodOrder } from '@/types';

export function StudentOrders() {
  const student = useStudent();
  const { settings, isOrderLocked, isDateLocked, getTimeUntilLock } = useSettings();
  const [orders, setOrders] = useState<Record<string, Partial<FoodOrder> & Pick<FoodOrder, 'box_count'>>>({});
  const [currentWeek, setCurrentWeek] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isLockedOverall, setIsLockedOverall] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<{ hours: number; minutes: number } | null>(null);

  // Sync overall lock status
  useEffect(() => {
    setIsLockedOverall(isOrderLocked());
    const remaining = getTimeUntilLock();
    if (remaining) {
      setTimeRemaining({ hours: remaining.hours, minutes: remaining.minutes });
    }
  }, [isOrderLocked, getTimeUntilLock]);

  // Fetch existing orders
  const fetchOrders = useCallback(async () => {
    if (!student) return;
    const start = addWeeks(startOfWeek(new Date(), { weekStartsOn: 1 }), currentWeek);
    const end = addDays(start, 6);

    const { data } = await supabase
      .from('food_orders')
      .select('*')
      .eq('student_id', student.id)
      .gte('order_date', format(start, 'yyyy-MM-dd'))
      .lte('order_date', format(end, 'yyyy-MM-dd'));

    if (data) {
      const ordersMap: Record<string, FoodOrder> = {};
      data.forEach((order) => {
        ordersMap[order.order_date] = order as FoodOrder;
      });
      setOrders(ordersMap);
    }
  }, [student, currentWeek]);

  useEffect(() => {
    fetchOrders();

    if (!student) return;
    const subscription = supabase
      .channel(`student_weekly_orders_${student.id}`)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'food_orders', filter: `student_id=eq.${student.id}` },
        () => fetchOrders()
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [fetchOrders, student, currentWeek]);

  const weekDates = useMemo(() => {
    const start = addWeeks(startOfWeek(new Date(), { weekStartsOn: 1 }), currentWeek);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [currentWeek]);

  const handleBoxCountChange = (date: Date, count: number) => {
    if (isDateLocked(date)) {
      toast.error('Orders for this date are locked');
      return;
    }

    const dateStr = format(date, 'yyyy-MM-dd');
    setOrders(prev => ({
      ...prev,
      [dateStr]: {
        ...(prev[dateStr] || {}),
        box_count: Math.max(0, Math.min(10, count)),
        status: (prev[dateStr]?.status || 'ordered')
      }
    }));
  };

  const saveOrders = async () => {
    if (!student) return;
    setIsLoading(true);

    try {
      const upsertData = Object.entries(orders)
        .filter(([dateStr]) => {
          const date = parseISO(dateStr);
          return !isDateLocked(date);
        })
        .map(([dateStr, order]: [string, FoodOrder]) => ({
          student_id: student.id,
          order_date: dateStr,
          box_count: order.box_count,
          status: order.status || 'ordered',
        }));

      const deleteDates = Object.entries(orders)
        .filter(([dateStr, order]: [string, FoodOrder]) => !isDateLocked(parseISO(dateStr)) && order.box_count === 0)
        .map(([dateStr]) => dateStr);

      if (deleteDates.length > 0) {
        await supabase
          .from('food_orders')
          .delete()
          .eq('student_id', student.id)
          .in('order_date', deleteDates);
      }

      if (upsertData.length > 0) {
        const { error } = await supabase
          .from('food_orders')
          .upsert(upsertData, { onConflict: 'student_id,order_date' });
        if (error) throw error;
      }

      toast.success('Orders saved successfully!');
    } catch (error: unknown) {
      toast.error('Failed to save orders: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setIsLoading(false);
    }
  };

  const [lastSaved, setLastSaved] = useState<string>(JSON.stringify(orders));

  useEffect(() => {
    const currentStr = JSON.stringify(orders);
    if (currentStr === lastSaved || !student) return;

    const timer = setTimeout(async () => {
      await saveOrders();
      setLastSaved(currentStr);
    }, 1000);

    return () => clearTimeout(timer);
  }, [orders, student, lastSaved]);

  const totalBoxes = useMemo(() =>
    Object.values(orders).reduce((sum, order) => sum + (order.box_count || 0), 0),
    [orders]);

  const daysOpted = useMemo(() =>
    Object.values(orders).filter(order => order.box_count > 0).length,
    [orders]);

  const breakdown = useMemo(() => {
    const boxPrice = settings?.box_price || 25;
    const baseFee = settings?.base_fee || 250;
    const totalBoxCost = totalBoxes * boxPrice;
    return { boxPrice, baseFee, boxCount: totalBoxes, totalBoxCost, totalCost: totalBoxCost + baseFee };
  }, [settings, totalBoxes]);

  if (isLoading && Object.keys(orders).length === 0) return <div className="p-8 text-center text-gray-500">Loading orders...</div>;

  return (
    <div className="space-y-6">
      {/* Premium Orders Header & Summary */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="bg-emerald-600 p-8 text-white">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="space-y-1">
              <h1 className="text-3xl font-bold flex items-center gap-3">
                <Calendar className="h-8 w-8 text-emerald-200" />
                My Ramadan Orders
              </h1>
              <p className="text-emerald-100 font-medium">Manage your daily Sahar boxes and track deliveries</p>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 flex items-center gap-4">
              <div className="flex items-center gap-2 text-emerald-100 text-sm font-medium">
                <div className="h-4 w-4 rounded-full bg-emerald-400 flex items-center justify-center text-[10px] text-emerald-900 font-black">✓</div>
                Auto-saving active
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0 text-center">
          <div className="p-6 space-y-1 hover:bg-gray-50 transition-colors">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Boxes</p>
            <p className="text-3xl font-black text-emerald-600">{totalBoxes}</p>
          </div>
          <div className="p-6 space-y-1 hover:bg-gray-50 transition-colors">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Days Opted</p>
            <p className="text-3xl font-black text-blue-600">{daysOpted}</p>
          </div>
          <div className="p-6 space-y-1 hover:bg-gray-50 transition-colors">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Pricing Model</p>
            <p className="text-sm font-bold text-gray-700">₹{breakdown.boxPrice}/box + ₹{breakdown.baseFee}</p>
          </div>
          <div className="p-6 bg-gray-900 group">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest group-hover:text-amber-400 transition-colors">Estimated Total</p>
            <p className="text-3xl font-black text-white group-hover:scale-110 transition-transform">₹{breakdown.totalCost}</p>
          </div>
        </div>
      </div>

      {/* Info Alert */}
      <Alert className="bg-blue-50/50 border-blue-100 rounded-2xl">
        <AlertCircle className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-700 text-xs font-medium">
          Orders must be placed before {settings?.order_lock_time || '5:30 PM'} for next day's Sahar. Changes are automatically saved.
        </AlertDescription>
      </Alert>

      {/* Week Navigation */}
      <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCurrentWeek(prev => prev - 1)}
          disabled={currentWeek === 0}
          className="hover:bg-emerald-50 text-emerald-700 font-bold gap-2"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Button>
        <span className="font-black text-gray-900 text-sm uppercase tracking-widest">
          {format(weekDates[0], 'MMM d')} — {format(weekDates[6], 'MMM d')}
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCurrentWeek(prev => prev + 1)}
          className="hover:bg-emerald-50 text-emerald-700 font-bold gap-2"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Orders Grid */}
      <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
        {weekDates.map((date) => {
          const dateStr = format(date, 'yyyy-MM-dd');
          const orderObj = orders[dateStr];
          const isToday = isSameDay(date, new Date());
          const isLocked = isDateLocked(date);

          return (
            <Card
              key={dateStr}
              className={`relative overflow-hidden border-gray-100 transition-all ${isToday ? 'ring-2 ring-emerald-500 shadow-lg' : ''} ${isLocked ? 'bg-gray-50 opacity-60' : 'hover:shadow-md'}`}
            >
              {isToday && <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500" />}
              <CardHeader className="p-4 pb-2 text-center">
                <p className={`text-[10px] font-black uppercase tracking-widest ${isToday ? 'text-emerald-600' : 'text-gray-400'}`}>
                  {format(date, 'EEEE')}
                </p>
                <p className={`text-2xl font-black ${isToday ? 'text-emerald-700' : 'text-gray-900'}`}>
                  {format(date, 'd')}
                </p>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-4">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between px-2">
                    <span className="text-[10px] font-bold text-gray-400 uppercase">Boxes</span>
                    {isLocked && <LockIcon className="h-3 w-3 text-red-400" />}
                  </div>
                  <Input
                    type="number"
                    min="0"
                    max="10"
                    value={orderObj?.box_count || 0}
                    onChange={(e) => handleBoxCountChange(date, parseInt(e.target.value) || 0)}
                    disabled={isLocked}
                    className="text-center font-black text-lg h-12 bg-white rounded-xl border-gray-200 focus:ring-emerald-500 focus:border-emerald-500"
                  />
                </div>

                {orderObj?.box_count > 0 ? (
                  <Badge
                    className={`w-full justify-center py-1 border-none font-bold text-[10px] uppercase tracking-tighter
                      ${orderObj.status === 'collected' ? 'bg-emerald-500 text-white' :
                        orderObj.status === 'on-the-way' ? 'bg-amber-500 text-white' :
                          orderObj.status === 'delivered' ? 'bg-blue-500 text-white' :
                            orderObj.status === 'late' ? 'bg-red-500 text-white' :
                              isBefore(date, new Date()) ? 'bg-gray-400 text-white' : 'bg-indigo-500 text-white'}`}
                  >
                    {orderObj.status ? orderObj.status.replace(/-/g, ' ') : (isBefore(date, new Date()) ? 'DELIVERED' : 'ORDERED')}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="w-full justify-center py-1 border-dashed text-gray-300 font-medium text-[10px]">
                    NONE
                  </Badge>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
