import { useState } from 'react';
import { useSettings } from '@/hooks/useSettings';
import { useAdmin } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Users,
  Utensils,
  CreditCard,
  Clock as ClockHistory, // Renamed Clock to ClockHistory
  Shield,
  MessageSquare,
  Calendar as CalendarIcon,
  ChevronRight,
  ChevronLeft // Added ChevronLeft
} from 'lucide-react';
import { format, addDays } from 'date-fns';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from 'sonner';
import type { DashboardStats, SystemSettings } from '@/types';

interface AdminOverviewProps {
  stats: DashboardStats;
  selectedDate: Date;
  onDateChange: (date: Date) => void;
}

export function AdminOverview({ stats, selectedDate, onDateChange }: AdminOverviewProps) {
  const { settings, updateSettings } = useSettings();
  const admin = useAdmin();
  const [isUpdating, setIsUpdating] = useState(false);

  const handleStatusChange = async (value: string) => {
    setIsUpdating(true);
    try {
      const { success, error } = await updateSettings({
        food_status: value as any,
        is_food_status_active: true
      });
      if (success) {
        toast.success(`Food status updated to ${value}`);
      } else {
        toast.error(error || 'Failed to update food status');
      }
    } finally {
      setIsUpdating(false);
    }
  };

  const handleToggleLock = async (field: keyof SystemSettings, value: boolean) => {
    const { success, error } = await updateSettings({ [field]: value });
    if (success) {
      toast.success(`${field.replace(/_/g, ' ')} updated`);
    } else {
      toast.error(error || 'Failed to update lock status');
    }
  };

  const isToday = format(selectedDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
  const isTomorrow = format(selectedDate, 'yyyy-MM-dd') === format(addDays(new Date(), 1), 'yyyy-MM-dd');

  const dateLabel = isToday ? 'TODAY' : isTomorrow ? 'TOMORROW' : format(selectedDate, 'MMM d').toUpperCase();

  const handleQuickDate = (days: number) => {
    onDateChange(addDays(new Date(), days));
  };

  return (
    <div className="space-y-6">
      {/* Redesigned Larger Date Selection */}
      <div className="bg-white rounded-2xl border-2 border-emerald-100 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1">
            <h2 className="text-3xl font-black text-gray-900 flex items-center gap-2">
              Assalamualaikkum {admin?.name || 'Admin'}
            </h2>
            <div className="flex items-center gap-2 text-emerald-600 font-bold bg-emerald-50 px-3 py-1 rounded-full w-fit">
              <CalendarIcon className="h-4 w-4" />
              <span>{format(selectedDate, 'EEEE, MMMM do, yyyy')}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Quick Select Buttons - MUCH LARGER */}
            <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
              <Button
                variant={isToday ? "default" : "outline"}
                onClick={() => handleQuickDate(0)}
                className={`h-14 px-6 text-lg font-bold flex-1 sm:flex-none ${isToday ? 'bg-emerald-600' : 'border-2 border-emerald-100 text-emerald-700'}`}
              >
                TODAY
              </Button>
              <Button
                variant={isTomorrow ? "default" : "outline"}
                onClick={() => handleQuickDate(1)}
                className={`h-14 px-6 text-lg font-bold flex-1 sm:flex-none ${isTomorrow ? 'bg-emerald-600' : 'border-2 border-emerald-100 text-emerald-700'}`}
              >
                TOMORROW
              </Button>
            </div>

            <div className="flex gap-2 w-full sm:w-auto">
              <Button
                variant="outline"
                onClick={() => onDateChange(addDays(selectedDate, -1))}
                className="h-14 w-14 border-2 border-gray-200 text-gray-600 hover:bg-gray-50 p-0"
              >
                <ChevronLeft className="h-6 w-6" />
              </Button>

              <Dialog>
                <DialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="h-14 px-6 text-lg font-bold border-2 border-indigo-100 text-indigo-700 hover:bg-indigo-50 flex-1 sm:flex-none gap-2"
                  >
                    <ClockHistory className="h-5 w-5" />
                    OTHER DATES
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-bold text-center">Select View Date</DialogTitle>
                  </DialogHeader>
                  <div className="flex justify-center p-4">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={(date) => {
                        if (date) {
                          onDateChange(date);
                          // Note: Dialog auto-closes if configured, or just leave it
                        }
                      }}
                      className="rounded-md border-0 scale-125 my-8"
                      initialFocus
                    />
                  </div>
                </DialogContent>
              </Dialog>

              <Button
                variant="outline"
                onClick={() => onDateChange(addDays(selectedDate, 1))}
                className="h-14 w-14 border-2 border-gray-200 text-gray-600 hover:bg-gray-50 p-0"
              >
                <ChevronRight className="h-6 w-6" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. NUMBER OF BOXES OPTED FOR SELECTED DATE */}
        <Card className="border-emerald-100 bg-emerald-50/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-emerald-700 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Utensils className="h-4 w-4" />
                {dateLabel}'S BOXES
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black text-emerald-600">
              {stats.totalBoxesTomorrow}
            </div>
            <p className="text-xs text-emerald-600/70 mt-1 font-medium italic">
              Total boxes for {format(selectedDate, 'MMM d')}
            </p>
          </CardContent>
        </Card>

        {/* 2. NUMBER OF STUDENTS OPTED/NOT OPTED FOR SELECTED DATE */}
        <Card className="border-blue-100 bg-blue-50/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-blue-700 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                PARTICIPATION
              </span>
              <span className="text-[10px] text-blue-400 font-bold">{dateLabel}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-blue-600">{stats.optedStudents}</span>
              <span className="text-sm text-blue-400 font-medium italic uppercase tracking-tighter">Opted</span>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-xl font-bold text-gray-500">{stats.notOptedStudents}</span>
              <span className="text-xs text-gray-400 font-medium italic uppercase tracking-tighter">Not Opted</span>
            </div>
          </CardContent>
        </Card>

        {/* 3. ALL TIMINGS+VENUES */}
        <Card className="lg:col-span-1 border-amber-100 bg-amber-50/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-amber-700 flex items-center gap-2">
              <ClockHistory className="h-4 w-4" />
              TIMINGS & VENUES
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 py-1">
            <div className="flex justify-between text-xs">
              <span className="text-amber-700/70 font-medium">Sahar:</span>
              <span className="font-bold text-amber-900">{settings?.sahar_time}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-amber-700/70 font-medium">Iftar:</span>
              <span className="font-bold text-amber-900">{settings?.iftar_time}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-amber-700/70 font-medium">Jummah:</span>
              <span className="font-bold text-amber-900">{settings?.jummah_time}</span>
            </div>
            <div className="text-xs pt-1 border-t border-amber-200/50">
              <span className="text-amber-700/70 font-medium block italic">Distribution:</span>
              <span className="font-bold text-amber-900 text-[10px] break-words uppercase">
                {settings?.food_distribution_venue}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* 4. NUMBER OF STUDENTS PAID /UNPAID FOR THE LAST CREATED BILL */}
        <Card className="border-purple-100 bg-purple-50/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-purple-700 flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              LATEST BILL STATUS
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-2">
              <p className="text-[10px] uppercase font-bold text-purple-400">Time Period:</p>
              <p className="text-xs font-bold text-purple-900 truncate">
                {stats.lastBillSummary?.period || 'N/A'}
              </p>
            </div>
            <div className="flex justify-between items-center">
              <div>
                <span className="text-2xl font-bold text-emerald-600">{stats.lastBillSummary?.paidCount || 0}</span>
                <span className="text-[10px] ml-1 text-emerald-500 font-bold">PAID</span>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold text-red-500">{stats.lastBillSummary?.unpaidCount || 0}</span>
                <span className="text-[10px] ml-1 text-red-400 font-bold">UNPAID</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Global Management Section */}
      <Card className="border-emerald-200 shadow-sm overflow-hidden">
        <div className="bg-emerald-600 px-4 py-2 text-white">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Shield className="h-4 w-4" />
            MANAGEMENT CONTROLS
          </h3>
        </div>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Food Delivery Status Dropdown */}
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-bold text-gray-700 mb-2 block uppercase tracking-wider">
                  SET GLOBAL FOOD STATUS
                </Label>
                <div className="flex gap-2">
                  <Select
                    onValueChange={handleStatusChange}
                    defaultValue={settings?.food_status || 'ordered'}
                    disabled={isUpdating}
                  >
                    <SelectTrigger className="w-full h-12 text-lg border-2 border-emerald-100 focus:ring-emerald-500">
                      <SelectValue placeholder="Select Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ordered" className="text-lg py-3">Ordered</SelectItem>
                      <SelectItem value="on-the-way" className="text-lg py-3">On the Way</SelectItem>
                      <SelectItem value="late" className="text-lg py-3">Late</SelectItem>
                      <SelectItem value="delivered" className="text-lg py-3">Delivered</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    className={`h-12 px-6 ${settings?.is_food_status_active ? 'bg-emerald-500 text-white' : ''}`}
                    onClick={() => handleToggleLock('is_food_status_active', !settings?.is_food_status_active)}
                  >
                    {settings?.is_food_status_active ? 'ACTIVE' : 'INACTIVE'}
                  </Button>
                </div>
                <p className="text-xs text-gray-500 mt-2 font-medium">
                  Updating this status will immediately reflect on all student dashboards.
                </p>
              </div>
            </div>

            {/* Lock Statuses */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border-2 flex flex-col items-center justify-center gap-3 transition-all">
                <Label className="font-bold flex items-center gap-2">
                  <Utensils className="h-4 w-4" />
                  FOOD LOCK
                </Label>
                <Switch
                  checked={settings?.are_orders_locked}
                  onCheckedChange={(checked) => handleToggleLock('are_orders_locked', checked)}
                  className="data-[state=checked]:bg-red-500"
                />
                <span className={`text-[10px] font-black uppercase ${settings?.are_orders_locked ? 'text-red-500' : 'text-emerald-500'}`}>
                  {settings?.are_orders_locked ? 'LOCKED' : 'OPEN'}
                </span>
              </div>

              <div className="p-4 rounded-xl border-2 flex flex-col items-center justify-center gap-3 transition-all">
                <Label className="font-bold flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  CHAT LOCK
                </Label>
                <Switch
                  checked={settings?.is_chat_locked}
                  onCheckedChange={(checked) => handleToggleLock('is_chat_locked', checked)}
                  className="data-[state=checked]:bg-red-500"
                />
                <span className={`text-[10px] font-black uppercase ${settings?.is_chat_locked ? 'text-red-500' : 'text-emerald-500'}`}>
                  {settings?.is_chat_locked ? 'LOCKED' : 'OPEN'}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
