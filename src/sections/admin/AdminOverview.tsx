import { useEffect, useState } from 'react';
import { useSettings } from '@/hooks/useSettings';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Users, 
  Utensils, 
  CreditCard, 
  TrendingUp,
  Calendar,
  Clock,
  Moon,
  Sun,
  MapPin,
  IndianRupee,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { format, addDays } from 'date-fns';
import type { DashboardStats } from '@/types';

interface AdminOverviewProps {
  stats: DashboardStats;
}

export function AdminOverview({ stats }: AdminOverviewProps) {
  const { settings } = useSettings();
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [todayStats, setTodayStats] = useState({
    totalBoxes: 0,
    totalStudents: 0,
  });

  useEffect(() => {
    fetchRecentOrders();
    fetchTodayStats();
  }, []);

  const fetchRecentOrders = async () => {
    const { data } = await supabase
      .from('food_orders')
      .select('*, students(name, student_id)')
      .order('created_at', { ascending: false })
      .limit(5);

    if (data) {
      setRecentOrders(data);
    }
  };

  const fetchTodayStats = async () => {
    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase
      .from('food_orders')
      .select('box_count')
      .eq('order_date', today);

    if (data) {
      const totalBoxes = data.reduce((sum, o) => sum + (o.box_count || 0), 0);
      setTodayStats({
        totalBoxes,
        totalStudents: data.length,
      });
    }
  };

  const tomorrow = addDays(new Date(), 1);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Dashboard Overview</h2>
        <p className="text-gray-500">Quick insights and statistics</p>
      </div>

      {/* Key Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Students */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
              <Users className="h-4 w-4" />
              Total Students
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">{stats.totalStudents}</div>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="outline" className="bg-emerald-50 text-emerald-700">
                <CheckCircle className="h-3 w-3 mr-1" />
                {stats.optedStudents} opted
              </Badge>
              <Badge variant="outline" className="bg-gray-50 text-gray-500">
                {stats.notOptedStudents} not opted
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Tomorrow's Orders */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
              <Utensils className="h-4 w-4" />
              Tomorrow ({format(tomorrow, 'MMM d')})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-emerald-600">{stats.totalBoxesTomorrow}</div>
            <p className="text-sm text-gray-500 mt-1">boxes ordered</p>
            <div className="mt-2">
              <Progress value={(stats.totalOrdersTomorrow / stats.totalStudents) * 100} className="h-2" />
              <p className="text-xs text-gray-400 mt-1">
                {stats.totalOrdersTomorrow} of {stats.totalStudents} students
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Payment Status */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              Payments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-emerald-600">{stats.paidStudents}</div>
            <p className="text-sm text-gray-500 mt-1">students paid</p>
            <div className="mt-2">
              <Progress 
                value={(stats.paidStudents / stats.totalStudents) * 100} 
                className="h-2"
              />
              <p className="text-xs text-gray-400 mt-1">
                {stats.unpaidStudents} students pending
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Total Revenue */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
              <IndianRupee className="h-4 w-4" />
              Total Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-600">₹{stats.totalRevenue.toLocaleString()}</div>
            <p className="text-sm text-gray-500 mt-1">collected so far</p>
            <div className="flex items-center gap-1 mt-2 text-sm text-emerald-600">
              <TrendingUp className="h-4 w-4" />
              <span>Active payments</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Important Times & Today's Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
              <div className="grid grid-cols-2 gap-4">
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
                    <Clock className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Jummah Time</p>
                    <p className="font-semibold text-blue-700">{settings.jummah_time}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg">
                  <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                    <MapPin className="h-5 w-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Food Distribution</p>
                    <p className="font-semibold text-purple-700">{settings.food_distribution_venue}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Today's Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Today's Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Utensils className="h-5 w-5 text-emerald-600" />
                  <span className="text-gray-700">Boxes for Today</span>
                </div>
                <span className="text-xl font-bold text-emerald-600">{todayStats.totalBoxes}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-blue-600" />
                  <span className="text-gray-700">Students Ordering</span>
                </div>
                <span className="text-xl font-bold text-blue-600">{todayStats.totalStudents}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                  <span className="text-gray-700">Order Lock Time</span>
                </div>
                <span className="text-xl font-bold text-amber-600">{settings?.order_lock_time || '5:30 PM'}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Orders</CardTitle>
          <CardDescription>Latest food orders from students</CardDescription>
        </CardHeader>
        <CardContent>
          {recentOrders.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No recent orders</p>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((order) => (
                <div 
                  key={order.id} 
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                      <span className="text-emerald-700 font-semibold">
                        {order.students?.name?.charAt(0) || '?'}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium">{order.students?.name || 'Unknown'}</p>
                      <p className="text-sm text-gray-500">
                        {order.students?.student_id} • {format(new Date(order.order_date), 'MMM d')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <Badge variant="outline" className="bg-emerald-50 text-emerald-700">
                      {order.box_count} boxes
                    </Badge>
                    <span className="text-sm text-gray-500">
                      {format(new Date(order.created_at), 'h:mm a')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
