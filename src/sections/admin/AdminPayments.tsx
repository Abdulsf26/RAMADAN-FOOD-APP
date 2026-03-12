import { useState, useEffect } from 'react';
import { useSettings } from '@/hooks/useSettings';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { 
  Plus, 
  CheckCircle, 
  XCircle, 
  Clock,
  Image as ImageIcon
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import type { Payment, Student } from '@/types';

interface PaymentWithStudent extends Payment {
  student?: Student;
}

export function AdminPayments() {
  const { settings } = useSettings();
  const [payments, setPayments] = useState<PaymentWithStudent[]>([]);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<PaymentWithStudent | null>(null);
  
  // Create payment form
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [includeBaseFee, setIncludeBaseFee] = useState(true);
  const [adjustment, setAdjustment] = useState(0);

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    const { data: paymentsData } = await supabase
      .from('payments')
      .select('*, students(*)')
      .order('created_at', { ascending: false });

    if (paymentsData) {
      setPayments(paymentsData as PaymentWithStudent[]);
    }
  };

  const createPaymentPeriod = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      // Fetch all students
      const { data: studentsData } = await supabase
        .from('students')
        .select('id');

      if (!studentsData) {
        toast.error('No students found');
        return;
      }

      // Fetch orders for the period
      const { data: ordersData } = await supabase
        .from('food_orders')
        .select('student_id, box_count')
        .gte('order_date', periodStart)
        .lte('order_date', periodEnd);

      // Calculate boxes per student
      const boxesPerStudent: Record<string, number> = {};
      ordersData?.forEach(order => {
        boxesPerStudent[order.student_id] = (boxesPerStudent[order.student_id] || 0) + (order.box_count || 0);
      });

      // Create payments for each student
      const boxPrice = settings?.box_price || 25;
      const baseFee = includeBaseFee ? (settings?.base_fee || 250) : 0;

      const paymentInserts = studentsData.map(student => {
        const totalBoxes = boxesPerStudent[student.id] || 0;
        const boxAmount = totalBoxes * boxPrice;
        const totalAmount = boxAmount + baseFee + adjustment;

        return {
          student_id: student.id,
          period_start: periodStart,
          period_end: periodEnd,
          total_boxes: totalBoxes,
          box_amount: boxAmount,
          base_fee: baseFee,
          adjustment,
          total_amount: totalAmount,
          paid_amount: 0,
          status: 'pending' as const,
        };
      });

      const { error } = await supabase
        .from('payments')
        .insert(paymentInserts as any);

      if (error) throw error;

      toast.success('Payment period created successfully!');
      setIsCreateDialogOpen(false);
      fetchPayments();
    } catch (error: any) {
      toast.error('Failed to create payment period: ' + error.message);
    }
  };

  const updatePaymentStatus = async (paymentId: string, status: 'paid' | 'rejected' | 'pending') => {
    try {
      const { error } = await supabase
        .from('payments')
        .update({ 
          status, 
          updated_at: new Date().toISOString(),
          paid_amount: status === 'paid' 
            ? payments.find(p => p.id === paymentId)?.total_amount 
            : 0
        } as any)
        .eq('id', paymentId);

      if (error) throw error;

      toast.success(`Payment ${status}`);
      fetchPayments();
    } catch (error: any) {
      toast.error('Failed to update payment: ' + error.message);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return (
          <Badge className="bg-emerald-100 text-emerald-700">
            <CheckCircle className="h-3 w-3 mr-1" />
            Paid
          </Badge>
        );
      case 'pending':
        return (
          <Badge className="bg-amber-100 text-amber-700">
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        );
      case 'rejected':
        return (
          <Badge className="bg-red-100 text-red-700">
            <XCircle className="h-3 w-3 mr-1" />
            Rejected
          </Badge>
        );
      default:
        return null;
    }
  };

  const pendingPayments = payments.filter(p => p.status === 'pending');
  const paidPayments = payments.filter(p => p.status === 'paid');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Payments</h2>
          <p className="text-gray-500">Manage student payments</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Payment Period
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Payment Period</DialogTitle>
              <DialogDescription>
                Create a new payment period for all students
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={createPaymentPeriod} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="periodStart">Period Start</Label>
                  <Input
                    id="periodStart"
                    type="date"
                    value={periodStart}
                    onChange={(e) => setPeriodStart(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="periodEnd">Period End</Label>
                  <Input
                    id="periodEnd"
                    type="date"
                    value={periodEnd}
                    onChange={(e) => setPeriodEnd(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="baseFee"
                  checked={includeBaseFee}
                  onCheckedChange={setIncludeBaseFee}
                />
                <Label htmlFor="baseFee">Include Base Fee (₹{settings?.base_fee || 250})</Label>
              </div>
              <div className="space-y-2">
                <Label htmlFor="adjustment">Adjustment Amount (₹)</Label>
                <Input
                  id="adjustment"
                  type="number"
                  value={adjustment}
                  onChange={(e) => setAdjustment(parseInt(e.target.value) || 0)}
                  placeholder="e.g., -50 or 100"
                />
                <p className="text-xs text-gray-500">Use negative for discount, positive for extra charge</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-sm font-medium">Price per box: ₹{settings?.box_price || 25}</p>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Pending Payments */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Pending Payments
            <Badge variant="secondary">{pendingPayments.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {pendingPayments.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No pending payments</p>
          ) : (
            <div className="space-y-3">
              {pendingPayments.map((payment) => (
                <div key={payment.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                      <span className="font-semibold text-emerald-700">
                        {payment.student?.name?.charAt(0) || '?'}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium">{payment.student?.name || 'Unknown'}</p>
                      <p className="text-sm text-gray-500">
                        {format(new Date(payment.period_start), 'MMM d')} - {format(new Date(payment.period_end), 'MMM d')}
                      </p>
                      <p className="text-xs text-gray-400">
                        {payment.total_boxes} boxes × ₹{settings?.box_price || 25}
                        {payment.base_fee > 0 && ` + ₹${payment.base_fee} base fee`}
                        {payment.adjustment !== 0 && ` + ₹${payment.adjustment} adjustment`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xl font-bold">₹{payment.total_amount}</p>
                      {getStatusBadge(payment.status)}
                    </div>
                    <div className="flex items-center gap-2">
                      {payment.screenshot_url && (
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="outline" size="sm">
                              <ImageIcon className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Payment Screenshot</DialogTitle>
                            </DialogHeader>
                            <img 
                              src={payment.screenshot_url} 
                              alt="Payment Screenshot" 
                              className="w-full rounded-lg"
                            />
                          </DialogContent>
                        </Dialog>
                      )}
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => updatePaymentStatus(payment.id, 'paid')}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Approve
                      </Button>
                      <Button 
                        size="sm" 
                        variant="destructive"
                        onClick={() => updatePaymentStatus(payment.id, 'rejected')}
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Reject
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            Payment History
            <Badge variant="secondary">{paidPayments.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {paidPayments.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No payment history</p>
          ) : (
            <div className="space-y-3">
              {paidPayments.map((payment) => (
                <div key={payment.id} className="flex items-center justify-between p-4 border rounded-lg bg-gray-50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-200 rounded-full flex items-center justify-center">
                      <CheckCircle className="h-5 w-5 text-emerald-700" />
                    </div>
                    <div>
                      <p className="font-medium">{payment.student?.name || 'Unknown'}</p>
                      <p className="text-sm text-gray-500">
                        {format(new Date(payment.period_start), 'MMM d')} - {format(new Date(payment.period_end), 'MMM d')}
                      </p>
                      <p className="text-xs text-gray-400">
                        Paid on {format(new Date(payment.updated_at), 'MMM d, yyyy')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-emerald-600">₹{payment.total_amount}</p>
                    {getStatusBadge(payment.status)}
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
