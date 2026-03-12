import React, { useState, useEffect } from 'react';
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
  ChevronRight
} from 'lucide-react';
import { toast } from 'sonner';
import { format, addDays, startOfWeek, addWeeks, isBefore, isSameDay, parseISO } from 'date-fns';
import type { FoodOrder } from '@/types';

export function StudentOrders() {
  const student = useStudent();
  const { settings, isOrderLocked, getTimeUntilLock } = useSettings();
  const [orders, setOrders] = useState<Record<string, number>>({});
  const [currentWeek, setCurrentWeek] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<{ hours: number; minutes: number } | null>(null);

  // Check order lock status
  useEffect(() => {
    const checkLock = () => {
      setIsLocked(isOrderLocked());
      const remaining = getTimeUntilLock();
      if (remaining) {
        setTimeRemaining({ hours: remaining.hours, minutes: remaining.minutes });
      }
    };

    checkLock();
    const interval = setInterval(checkLock, 60000);
    return () => clearInterval(interval);
  }, [isOrderLocked, getTimeUntilLock]);

  // Fetch existing orders
  useEffect(() => {
    if (!student) return;

    const fetchOrders = async () => {
      const { data } = await supabase
        .from('food_orders')
        .select('*')
        .eq('student_id', student.id)
        .gte('order_date', format(new Date(), 'yyyy-MM-dd'));

      if (data) {
        const ordersMap: Record<string, number> = {};
        data.forEach((order) => {
          ordersMap[order.order_date] = order.box_count;
        });
        setOrders(ordersMap);
      }
    };

    fetchOrders();
  }, [student]);

  // Generate week dates
  const getWeekDates = () => {
    const start = addWeeks(startOfWeek(new Date(), { weekStartsOn: 1 }), currentWeek);
    const dates = [];
    for (let i = 0; i < 7; i++) {
      dates.push(addDays(start, i));
    }
    return dates;
  };

  const weekDates = getWeekDates();

  const handleBoxCountChange = (date: Date, count: number) => {
    if (isLocked && isBefore(date, addDays(new Date(), 1))) {
      toast.error('Orders for upcoming dates are locked');
      return;
    }

    // Only allow changes for future dates (tomorrow onwards)
    if (isBefore(date, addDays(new Date(), 1)) && !isSameDay(date, addDays(new Date(), 1))) {
      toast.error('Cannot modify past or today\'s orders');
      return;
    }

    const dateStr = format(date, 'yyyy-MM-dd');
    setOrders(prev => ({ ...prev, [dateStr]: Math.max(0, Math.min(10, count)) }));
  };

  const saveOrders = async () => {
    if (!student) return;

    setIsLoading(true);

    try {
      // Get existing orders for this week
      const { data: existingOrders } = await supabase
        .from('food_orders')
        .select('*')
        .eq('student_id', student.id)
        .gte('order_date', format(weekDates[0], 'yyyy-MM-dd'))
        .lte('order_date', format(weekDates[6], 'yyyy-MM-dd'));

      const existingMap = new Map();
      existingOrders?.forEach(order => {
        existingMap.set(order.order_date, order.id);
      });

      // Prepare upsert operations
      const upsertData = Object.entries(orders)
        .filter(([dateStr]) => {
          const date = parseISO(dateStr);
          return !isBefore(date, addDays(new Date(), 1)) || isSameDay(date, addDays(new Date(), 1));
        })
        .map(([dateStr, boxCount]) => ({
          id: existingMap.get(dateStr) || undefined,
          student_id: student.id,
          order_date: dateStr,
          box_count: boxCount,
          status: 'ordered' as const,
        }));

      // Delete orders with 0 boxes
      const deleteDates = Object.entries(orders)
        .filter(([_, count]) => count === 0)
        .map(([dateStr]) => dateStr);

      if (deleteDates.length > 0) {
        await supabase
          .from('food_orders')
          .delete()
          .eq('student_id', student.id)
          .in('order_date', deleteDates);
      }

      // Upsert orders
      if (upsertData.length > 0) {
        const { error } = await supabase
          .from('food_orders')
          .upsert(upsertData, { onConflict: 'student_id,order_date' });

        if (error) throw error;
      }

      toast.success('Orders saved successfully!');
    } catch (error: any) {
      toast.error('Failed to save orders: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const getOrderStatus = (date: Date): string => {
    if (isBefore(date, new Date())) return 'completed';
    if (isSameDay(date, new Date())) return 'today';
    return 'upcoming';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Food Orders</h2>
          <p className="text-gray-500">Manage your food box orders for upcoming days</p>
        </div>
        <div className="flex items-center gap-2">
          {isLocked ? (
            <Badge variant="destructive" className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Orders Locked
            </Badge>
          ) : timeRemaining && (
            <Badge variant="outline" className="flex items-center gap-1 bg-amber-50 text-amber-700">
              <Clock className="h-3 w-3" />
              Lock in: {timeRemaining.hours}h {timeRemaining.minutes}m
            </Badge>
          )}
        </div>
      </div>

      {/* Info Alert */}
      <Alert className="bg-blue-50 border-blue-200">
        <AlertCircle className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-700">
          Orders must be placed before 5:30 PM for next day's Sahar (4:00 AM). 
          You can only modify orders for tomorrow and beyond.
        </AlertDescription>
      </Alert>

      {/* Week Navigation */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCurrentWeek(prev => prev - 1)}
          disabled={currentWeek === 0}
        >
          <ChevronLeft className="h-4 w-4" />
          Previous Week
        </Button>
        <span className="font-medium">
          {format(weekDates[0], 'MMM d')} - {format(weekDates[6], 'MMM d, yyyy')}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCurrentWeek(prev => prev + 1)}
        >
          Next Week
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Orders Grid */}
      <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
        {weekDates.map((date) => {
          const dateStr = format(date, 'yyyy-MM-dd');
          const boxCount = orders[dateStr] || 0;
          const status = getOrderStatus(date);
          const isEditable = !isBefore(date, addDays(new Date(), 1)) || isSameDay(date, addDays(new Date(), 1));
          const isToday = isSameDay(date, new Date());

          return (
            <Card 
              key={dateStr} 
              className={`${isToday ? 'ring-2 ring-emerald-500' : ''} ${
                !isEditable ? 'opacity-60' : ''
              }`}
            >
              <CardHeader className="p-3 pb-2">
                <div className="text-center">
                  <p className="text-xs text-gray-500">{format(date, 'EEE')}</p>
                  <p className={`text-lg font-bold ${isToday ? 'text-emerald-600' : ''}`}>
                    {format(date, 'd')}
                  </p>
                </div>
              </CardHeader>
              <CardContent className="p-3 pt-0">
                <div className="space-y-2">
                  <div className="flex items-center justify-center">
                    <Utensils className="h-4 w-4 text-gray-400 mr-1" />
                    <span className="text-sm text-gray-500">Boxes</span>
                  </div>
                  <Input
                    type="number"
                    min="0"
                    max="10"
                    value={boxCount}
                    onChange={(e) => handleBoxCountChange(date, parseInt(e.target.value) || 0)}
                    disabled={!isEditable || isLocked}
                    className="text-center h-10"
                  />
                  {boxCount > 0 && (
                    <Badge variant="outline" className="w-full justify-center bg-emerald-50 text-emerald-700">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Ordered
                    </Badge>
                  )}
                  {status === 'completed' && (
                    <Badge variant="outline" className="w-full justify-center bg-gray-100 text-gray-500">
                      Completed
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button
          onClick={saveOrders}
          disabled={isLoading || isLocked}
          className="bg-emerald-600 hover:bg-emerald-700"
        >
          {isLoading ? (
            <>
              <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Orders
            </>
          )}
        </Button>
      </div>

      {/* Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Order Summary</CardTitle>
          <CardDescription>Overview of your orders for this week</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-emerald-50 rounded-lg">
              <p className="text-2xl font-bold text-emerald-600">
                {Object.values(orders).reduce((a, b) => a + b, 0)}
              </p>
              <p className="text-sm text-gray-500">Total Boxes (Week)</p>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <p className="text-2xl font-bold text-blue-600">
                {Object.entries(orders).filter(([_, count]) => count > 0).length}
              </p>
              <p className="text-sm text-gray-500">Days Ordered</p>
            </div>
            <div className="text-center p-4 bg-amber-50 rounded-lg">
              <p className="text-2xl font-bold text-amber-600">
                ₹{Object.values(orders).reduce((a, b) => a + b, 0) * (settings?.box_price || 25)}
              </p>
              <p className="text-sm text-gray-500">Estimated Cost</p>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <p className="text-2xl font-bold text-purple-600">
                {settings?.box_price || 25}
              </p>
              <p className="text-sm text-gray-500">Price per Box</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
