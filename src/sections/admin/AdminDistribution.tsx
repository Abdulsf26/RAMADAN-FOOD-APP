import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Calendar,
  Utensils,
  Users,
  Search,
  Download
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';
import { format, addDays } from 'date-fns';
import type { Student, FoodOrder } from '@/types';

interface StudentWithOrder extends Student {
  order?: FoodOrder;
  boxCount: number;
}

export function AdminDistribution() {
  const [selectedDate, setSelectedDate] = useState<string>(
    format(addDays(new Date(), 1), 'yyyy-MM-dd')
  );
  const [students, setStudents] = useState<StudentWithOrder[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<StudentWithOrder[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState({
    totalBoxes: 0,
    totalStudents: 0,
    collectedCount: 0,
  });

  useEffect(() => {
    fetchDistributionData();
  }, [selectedDate]);

  useEffect(() => {
    // Filter students based on search
    const filtered = students.filter(s =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.student_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.hostel.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredStudents(filtered);
  }, [searchQuery, students]);

  const fetchDistributionData = async () => {
    setIsLoading(true);

    try {
      // Fetch all students
      const { data: studentsData } = await supabase
        .from('students')
        .select('*')
        .order('name');

      // Fetch orders for selected date
      const { data: ordersData } = await supabase
        .from('food_orders')
        .select('*')
        .eq('order_date', selectedDate);

      const ordersMap = new Map();
      ordersData?.forEach((order: any) => {
        ordersMap.set(order.student_id, order);
      });

      // Combine students with their orders
      const combinedStudents = (studentsData || []).map((student: any) => {
        const order = ordersMap.get(student.id);
        return {
          ...student,
          order,
          boxCount: order?.box_count || 0,
        };
      });

      // Sort: students with orders first, then by name
      combinedStudents.sort((a: any, b: any) => {
        if (a.boxCount > 0 && b.boxCount === 0) return -1;
        if (a.boxCount === 0 && b.boxCount > 0) return 1;
        return a.name.localeCompare(b.name);
      });

      setStudents(combinedStudents);
      setFilteredStudents(combinedStudents);

      // Calculate stats
      const studentsWithOrders = combinedStudents.filter((s: any) => s.boxCount > 0);
      const totalBoxes = studentsWithOrders.reduce((sum: number, s: any) => sum + s.boxCount, 0);
      const collectedCount = studentsWithOrders.filter((s: any) => s.order?.status === 'collected').length;

      setStats({
        totalBoxes,
        totalStudents: studentsWithOrders.length,
        collectedCount,
      });
    } catch (error: unknown) {
      toast.error('Failed: ' + getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const updateOrderStatus = async (student: StudentWithOrder, newStatus: FoodOrder['status']) => {
    if (!student.order) return;

    try {
      const { error } = await supabase
        .from('food_orders')
        .update({ status: newStatus, updated_at: new Date().toISOString() } as any)
        .eq('id', student.order.id);

      if (error) throw error;

      // Update local state
      setStudents(prev => prev.map(s => {
        if (s.id === student.id) {
          return {
            ...s,
            order: { ...s.order!, status: newStatus },
          };
        }
        return s;
      }));

      // Update stats if status changed to/from 'collected'
      if (student.order.status === 'collected' && newStatus !== 'collected') {
        setStats(prev => ({ ...prev, collectedCount: prev.collectedCount - 1 }));
      } else if (student.order.status !== 'collected' && newStatus === 'collected') {
        setStats(prev => ({ ...prev, collectedCount: prev.collectedCount + 1 }));
      }

      toast.success(`${student.name} marked as ${newStatus.replace(/-/g, ' ')}`);
    } catch (error: unknown) {
      toast.error('Failed to update status: ' + getErrorMessage(error));
    }
  };

  const getStatusColor = (status: FoodOrder['status']) => {
    switch (status) {
      case 'collected':
        return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'on-the-way':
        return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'delivered':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'pending':
        return 'bg-gray-100 text-gray-700 border-gray-200';
      case 'ordered':
        return 'bg-indigo-100 text-indigo-700 border-indigo-200';
      case 'late':
        return 'bg-red-100 text-red-700 border-red-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const exportDistribution = () => {
    const csvContent = [
      ['Name', 'Student ID', 'Hostel', 'Phone', 'Box Count', 'Status'].join(','),
      ...filteredStudents
        .filter(s => s.boxCount > 0)
        .map(s => [
          s.name,
          s.student_id,
          s.hostel,
          s.phone,
          s.boxCount,
          s.order?.status || 'ordered',
        ].join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `distribution_${selectedDate}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast.success('Distribution list exported!');
  };

  const studentsWithOrders = filteredStudents.filter(s => s.boxCount > 0);
  const studentsWithoutOrders = filteredStudents.filter(s => s.boxCount === 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Food Distribution</h2>
          <p className="text-gray-500">Manage food box distribution</p>
        </div>
        <Button variant="outline" onClick={exportDistribution}>
          <Download className="h-4 w-4 mr-2" />
          Export
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Total Boxes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-emerald-600">{stats.totalBoxes}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Students</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">{stats.totalStudents}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Collected</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-600">{stats.collectedCount}</div>
            <p className="text-sm text-gray-500">of {stats.totalStudents}</p>
          </CardContent>
        </Card>
      </div>

      {/* Date Selection & Search */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Label htmlFor="date" className="mb-2 block">Select Date</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="date"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex-[2]">
              <Label htmlFor="search" className="mb-2 block">Search Students</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="search"
                  placeholder="Search by name, ID, or hostel..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Students with Orders */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Utensils className="h-5 w-5" />
            Students with Orders
            <Badge className="bg-emerald-100 text-emerald-700">{studentsWithOrders.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {studentsWithOrders.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No orders for this date</p>
          ) : (
            <div className="space-y-2">
              {studentsWithOrders.map((student) => (
                <div
                  key={student.id}
                  className={`flex items-center justify-between p-3 rounded-lg border ${student.order?.status === 'collected'
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-white'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${student.order?.status === 'collected'
                      ? 'bg-emerald-200'
                      : 'bg-gray-100'
                      }`}>
                      <span className={`font-semibold ${student.order?.status === 'collected'
                        ? 'text-emerald-700'
                        : 'text-gray-600'
                        }`}>
                        {student.name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium">{student.name}</p>
                      <p className="text-sm text-gray-500">
                        {student.student_id} • {student.hostel}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <Badge variant="outline" className="bg-emerald-50 text-emerald-700">
                      {student.boxCount} boxes
                    </Badge>
                    <div className="w-40">
                      <Select
                        value={student.order?.status || 'ordered'}
                        onValueChange={(value) => updateOrderStatus(student, value as any)}
                      >
                        <SelectTrigger className={`h-9 ${getStatusColor(student.order?.status || 'ordered')}`}>
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ordered">Ordered</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="on-the-way">On the Way</SelectItem>
                          <SelectItem value="delivered">Delivered</SelectItem>
                          <SelectItem value="collected">Collected</SelectItem>
                          <SelectItem value="late">Late</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Students without Orders */}
      <Card className="opacity-60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-gray-500">
            <Users className="h-5 w-5" />
            Students without Orders
            <Badge variant="secondary">{studentsWithoutOrders.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {studentsWithoutOrders.length === 0 ? (
            <p className="text-gray-500 text-center py-4">All students have orders!</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {studentsWithoutOrders.map((student) => (
                <div
                  key={student.id}
                  className="flex items-center gap-2 p-2 bg-gray-100 rounded-lg"
                >
                  <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                    <span className="text-sm text-gray-500">{student.name.charAt(0)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{student.name}</p>
                    <p className="text-xs text-gray-400">{student.student_id}</p>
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
