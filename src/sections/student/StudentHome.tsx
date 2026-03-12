import React, { useState, useEffect } from 'react';
import { useStudent } from '@/hooks/useAuth';
import { useSettings } from '@/hooks/useSettings';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Moon, 
  Sun, 
  Clock, 
  Utensils, 
  Calendar,
  MapPin,
  CreditCard,
  CheckCircle,
  AlertCircle,
  TrendingUp
} from 'lucide-react';
import { format, addDays, isAfter, parseISO } from 'date-fns';
import { toast } from 'sonner';
import type { FoodOrder, Payment, Announcement } from '@/types';

const ISLAMIC_QUOTES = [
  "Whoever fasts Ramadan out of faith and hope for reward, his previous sins will be forgiven.",
  "The best charity is that given in Ramadan.",
  "Fasting is a shield with which a servant protects himself from the Fire.",
  "When Ramadan begins, the gates of Paradise are opened.",
  "Whoever gives food for a fasting person to break his fast, he will have a reward like theirs.",
];

export function StudentHome() {
  const student = useStudent();
  const { settings } = useSettings();
  const [tomorrowOrder, setTomorrowOrder] = useState<FoodOrder | null>(null);
  const [pendingPayment, setPendingPayment] = useState<Payment | null>(null);
  const [latestAnnouncement, setLatestAnnouncement] = useState<Announcement | null>(null);
  const [totalBoxesThisMonth, setTotalBoxesThisMonth] = useState(0);
  const [quote, setQuote] = useState('');

  useEffect(() => {
    setQuote(ISLAMIC_QUOTES[Math.floor(Math.random() * ISLAMIC_QUOTES.length)]);
  }, []);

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
      }

      // Fetch total boxes this month
      const { data: ordersData } = await supabase
        .from('food_orders')
        .select('box_count')
        .eq('student_id', student.id)
        .gte('order_date', settings?.ramadan_start || new Date().toISOString());
      
      if (ordersData) {
        const total = ordersData.reduce((sum, order) => sum + (order.box_count || 0), 0);
        setTotalBoxesThisMonth(total);
      }
    };

    fetchData();
  }, [student, settings]);

  if (!student) return null;

  const tomorrow = addDays(new Date(), 1);

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl p-6 text-white">
        <h2 className="text-2xl font-bold mb-2">Assalamualaikum, {student.name}!</h2>
        <p className="text-emerald-100 mb-4">Welcome to SSN/SNU Muslims Ramadan Food Management</p>
        <div className="flex items-center gap-2 text-sm text-emerald-100">
          <Calendar className="h-4 w-4" />
          <span>{format(new Date(), 'EEEE, MMMM d, yyyy')}</span>
        </div>
      </div>

      {/* Islamic Quote */}
      <Card className="bg-amber-50 border-amber-200">
        <CardContent className="p-4">
          <p className="text-amber-800 italic text-center">"{quote}"</p>
          <p className="text-amber-600 text-xs text-center mt-2">- Prophet Muhammad (PBUH)</p>
        </CardContent>
      </Card>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Tomorrow's Order */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
              <Utensils className="h-4 w-4" />
              Tomorrow's Order ({format(tomorrow, 'MMM d')})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {tomorrowOrder && tomorrowOrder.box_count > 0 ? (
              <div className="space-y-2">
                <div className="text-3xl font-bold text-emerald-600">{tomorrowOrder.box_count}</div>
                <p className="text-sm text-gray-500">boxes ordered</p>
                <Badge variant="outline" className="bg-emerald-50 text-emerald-700">
                  {tomorrowOrder.status}
                </Badge>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="text-3xl font-bold text-gray-400">0</div>
                <p className="text-sm text-gray-500">No order placed</p>
                <Badge variant="outline" className="bg-gray-50 text-gray-500">
                  Not ordered
                </Badge>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Payment Status */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              Payment Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {pendingPayment ? (
              <div className="space-y-2">
                <div className="text-3xl font-bold text-amber-600">₹{pendingPayment.total_amount}</div>
                <p className="text-sm text-gray-500">Amount due</p>
                <Badge variant="outline" className="bg-amber-50 text-amber-700">
                  Pending
                </Badge>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-8 w-8 text-emerald-600" />
                </div>
                <p className="text-sm text-gray-500">No pending payments</p>
                <Badge variant="outline" className="bg-emerald-50 text-emerald-700">
                  All clear
                </Badge>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Total Boxes */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Total Boxes (Ramadan)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">{totalBoxesThisMonth}</div>
            <p className="text-sm text-gray-500">boxes ordered this month</p>
            <div className="mt-2">
              <Progress 
                value={(totalBoxesThisMonth / 30) * 100} 
                className="h-2"
              />
            </div>
          </CardContent>
        </Card>

        {/* Ramadan Day */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
              <Moon className="h-4 w-4" />
              Ramadan Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            {settings && (
              <>
                <div className="text-3xl font-bold text-purple-600">
                  {Math.max(1, Math.ceil((new Date().getTime() - new Date(settings.ramadan_start).getTime()) / (1000 * 60 * 60 * 24)))}
                </div>
                <p className="text-sm text-gray-500">day of Ramadan</p>
                <p className="text-xs text-gray-400 mt-1">
                  Ends {format(new Date(settings.ramadan_end), 'MMM d')}
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Important Times */}
      {settings && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Important Times
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-lg">
                <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                  <Moon className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Sahar Time</p>
                  <p className="font-semibold text-emerald-700">{settings.sahar_time}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-amber-50 rounded-lg">
                <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
                  <Sun className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Iftar Time</p>
                  <p className="font-semibold text-amber-700">{settings.iftar_time}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <MapPin className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Food Distribution</p>
                  <p className="font-semibold text-blue-700">{settings.food_distribution_venue}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Latest Announcement */}
      {latestAnnouncement && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Latest Announcement
            </CardTitle>
            <CardDescription>
              Posted on {format(new Date(latestAnnouncement.created_at), 'MMM d, yyyy')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <h3 className="font-semibold text-lg mb-2">{latestAnnouncement.title}</h3>
            <p className="text-gray-600 line-clamp-3">{latestAnnouncement.content}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
