import { useState, useEffect } from 'react';
import { useSettings } from '@/hooks/useSettings';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Plus,
  CheckCircle,
  XCircle,
  Clock,
  Image as ImageIcon,
  User,
  RefreshCw,
  IndianRupee,
  Search,
  ExternalLink,
  Filter,
  MessageSquare
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';
import { format } from 'date-fns';
import type { Payment, Student } from '@/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface PaymentWithStudent extends Payment {
  student?: Student;
}

export function AdminPayments() {
  const { settings } = useSettings();
  const [payments, setPayments] = useState<PaymentWithStudent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProofPayment, setSelectedProofPayment] = useState<PaymentWithStudent | null>(null);

  // Create payment form
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [includeBaseFee, setIncludeBaseFee] = useState(true);
  const [adjustment, setAdjustment] = useState(0);
  const [editingRemarks, setEditingRemarks] = useState<{ [id: string]: string }>({});

  useEffect(() => {
    fetchPayments();

    const sub = supabase
      .channel('admin_payments_realtime')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'payments' },
        (payload) => {
          console.log('Real-time payment change detected:', payload);
          fetchPayments();
        }
      )
      .subscribe();

    return () => { sub.unsubscribe(); };
  }, []);

  const fetchPayments = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('payments')
      .select('*, student:students(*)')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setPayments(data as PaymentWithStudent[]);
    }
    setIsLoading(false);
  };

  const createPaymentPeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!periodStart || !periodEnd) {
      toast.error('Please select both start and end dates');
      return;
    }

    try {
      toast.loading('Calculating and creating payment records...');

      const { data: studentsData } = await supabase
        .from('students')
        .select('id');

      if (!studentsData || studentsData.length === 0) {
        toast.dismiss();
        toast.error('No students found');
        return;
      }

      const { data: ordersData } = await supabase
        .from('food_orders')
        .select('student_id, box_count')
        .gte('order_date', periodStart)
        .lte('order_date', periodEnd);

      const boxesPerStudent: Record<string, number> = {};
      ordersData?.forEach(order => {
        boxesPerStudent[order.student_id] = (boxesPerStudent[order.student_id] || 0) + (order.box_count || 0);
      });

      const boxPrice = settings?.box_price || 25;
      const baseFee = includeBaseFee ? (settings?.base_fee || 250) : 0;

      const paymentInserts = studentsData.map(student => {
        const totalBoxes = boxesPerStudent[student.id] || 0;
        const boxAmount = totalBoxes * boxPrice;
        const totalAmount = baseFee + boxAmount + adjustment;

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

      toast.dismiss();
      toast.success(`Payment records created for ${studentsData.length} students!`);
      setIsCreateDialogOpen(false);
      fetchPayments();
    } catch (error: unknown) {
      toast.dismiss();
      toast.error('Failed: ' + getErrorMessage(error));
    }
  };

  const updatePaymentStatus = async (paymentId: string, status: 'paid' | 'rejected' | 'pending') => {
    try {
      const payment = payments.find(p => p.id === paymentId);
      if (!payment) return;

      const { error } = await supabase
        .from('payments')
        .update({
          status,
          updated_at: new Date().toISOString(),
          paid_amount: status === 'paid' ? payment.total_amount : 0,
          admin_remarks: editingRemarks[paymentId] || payment.admin_remarks || '',
        } as any)
        .eq('id', paymentId);

      if (error) throw error;

      toast.success(`Status updated to ${status}`);
      if (selectedProofPayment?.id === paymentId) {
        setSelectedProofPayment({ ...payment, status, admin_remarks: editingRemarks[paymentId] || payment.admin_remarks || '' });
      }
      fetchPayments();
    } catch (error: unknown) {
      toast.error('Update failed: ' + getErrorMessage(error));
    }
  };

  const updatePaymentRemark = async (paymentId: string) => {
    try {
      const remark = editingRemarks[paymentId];
      if (remark === undefined) return;

      const { error } = await supabase
        .from('payments')
        .update({
          admin_remarks: remark,
          updated_at: new Date().toISOString(),
        } as any)
        .eq('id', paymentId);

      if (error) throw error;
      toast.success('Remark updated');
      fetchPayments();
    } catch (error: unknown) {
      toast.error('Failed to update remark: ' + getErrorMessage(error));
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="secondary" className="bg-amber-100 text-amber-700 hover:bg-amber-100">Pending</Badge>;
    }
  };

  const filteredPayments = payments.filter(p =>
    p.student?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.student?.student_id?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const awaitingApproval = filteredPayments.filter(p => p.status === 'pending' && p.screenshot_url);
  const allResolved = filteredPayments.filter(p => p.status !== 'pending' || !p.screenshot_url);

  const totalRevenue = payments
    .filter(p => p.status === 'paid')
    .reduce((sum, p) => sum + p.total_amount, 0);

  const PaymentTable = ({ list }: { list: PaymentWithStudent[] }) => (
    <div className="rounded-xl border border-gray-100 overflow-hidden bg-white shadow-sm">
      <Table>
        <TableHeader className="bg-gray-50/50">
          <TableRow>
            <TableHead className="font-bold">Student</TableHead>
            <TableHead className="font-bold">Period</TableHead>
            <TableHead className="font-bold">Calculation</TableHead>
            <TableHead className="font-bold text-right">Total</TableHead>
            <TableHead className="font-bold">Verification</TableHead>
            <TableHead className="font-bold">Status</TableHead>
            <TableHead className="text-right font-bold">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {list.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-10 text-gray-500">
                No payments found matching criteria.
              </TableCell>
            </TableRow>
          ) : (
            list.map((payment) => (
              <TableRow key={payment.id} className="hover:bg-gray-50/50">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-xs">
                      {payment.student?.name?.charAt(0) || 'S'}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{payment.student?.name || 'Unknown'}</p>
                      <p className="text-xs text-gray-500">{payment.student?.student_id}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-sm">
                  {format(new Date(payment.period_start), 'MMM d')} - {format(new Date(payment.period_end), 'MMM d')}
                </TableCell>
                <TableCell className="text-xs text-gray-500">
                  {payment.total_boxes} boxes × ₹{settings?.box_price} + ₹{payment.base_fee}
                  {payment.adjustment !== 0 && ` ${payment.adjustment > 0 ? '+' : ''}₹${payment.adjustment}`}
                </TableCell>
                <TableCell className="text-right font-bold text-gray-900">
                  ₹{payment.total_amount}
                </TableCell>
                <TableCell>
                  {payment.screenshot_url ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedProofPayment(payment)}
                      className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 h-8 gap-1.5 px-2"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      View Proof
                    </Button>
                  ) : (
                    <span className="text-xs text-gray-400 italic">No proof yet</span>
                  )}
                </TableCell>
                <TableCell>{getStatusBadge(payment.status)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1.5">
                    {payment.status !== 'paid' && (
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700 h-8 w-8 p-0"
                        title="Approve"
                        disabled={!payment.screenshot_url}
                        onClick={() => updatePaymentStatus(payment.id, 'paid')}
                      >
                        <CheckCircle className="h-4 w-4" />
                      </Button>
                    )}
                    {payment.status !== 'rejected' && (
                      <Button
                        size="sm"
                        variant="destructive"
                        className="h-8 w-8 p-0"
                        title="Reject"
                        disabled={!payment.screenshot_url}
                        onClick={() => updatePaymentStatus(payment.id, 'rejected')}
                      >
                        <XCircle className="h-4 w-4" />
                      </Button>
                    )}
                    {(payment.status === 'paid' || payment.status === 'rejected') && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0"
                        title="Reset to Pending"
                        onClick={() => updatePaymentStatus(payment.id, 'pending')}
                      >
                        <RefreshCw className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-black text-gray-900">Payment Management</h2>
          <p className="text-gray-500">Track student payments and process approvals</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchPayments} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Sync
          </Button>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-emerald-600 hover:bg-emerald-700">
                <Plus className="h-4 w-4 mr-2" />
                Create Billing
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>New Billing Cycle</DialogTitle>
                <DialogDescription>
                  Automatically calculate costs for all students based on their orders.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={createPaymentPeriod} className="space-y-6 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Start Date</Label>
                    <Input type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label>End Date</Label>
                    <Input type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} required />
                  </div>
                </div>

                <div className="space-y-4 rounded-xl border p-4 bg-gray-50/50">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Include Base Fee</Label>
                      <p className="text-xs text-gray-500">Fixed cost per student (₹{settings?.base_fee})</p>
                    </div>
                    <Switch checked={includeBaseFee} onCheckedChange={setIncludeBaseFee} />
                  </div>
                  <div className="space-y-2 pt-2 border-t">
                    <Label>Misc Adjustment (₹)</Label>
                    <Input
                      type="number"
                      value={adjustment}
                      onChange={(e) => setAdjustment(parseInt(e.target.value) || 0)}
                      placeholder="e.g., -50 for discount"
                    />
                  </div>
                </div>

                <div className="p-4 bg-emerald-50 rounded-xl text-sm border border-emerald-100 flex gap-3">
                  <IndianRupee className="h-5 w-5 text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-bold text-emerald-900">Live Formula Preview</p>
                    <p className="text-emerald-700">
                      ₹{includeBaseFee ? (settings?.base_fee || 250) : 0} (fee) + boxes × ₹{settings?.box_price || 25} {adjustment !== 0 ? `${adjustment > 0 ? '+' : ''} ₹${adjustment}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 min-w-[120px]">
                    Create Records
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="flex gap-4 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search student name or ID..."
            className="pl-10 h-11 rounded-xl"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Button variant="outline" className="h-11 rounded-xl gap-2">
          <Filter className="h-4 w-4" />
          Filters
        </Button>
      </div>

      <Tabs defaultValue="approvals" className="w-full">
        <TabsList className="bg-gray-100/50 p-1 rounded-xl h-12">
          <TabsTrigger value="approvals" className="rounded-lg h-full px-8 data-[state=active]:bg-white data-[state=active]:shadow-sm">
            Needs Approval ({awaitingApproval.length})
          </TabsTrigger>
          <TabsTrigger value="all" className="rounded-lg h-full px-8 data-[state=active]:bg-white data-[state=active]:shadow-sm">
            Full Payment Log
          </TabsTrigger>
        </TabsList>
        <TabsContent value="approvals" className="mt-6">
          <PaymentTable list={awaitingApproval} />
        </TabsContent>
        <TabsContent value="all" className="mt-6">
          <PaymentTable list={filteredPayments} />
        </TabsContent>
      </Tabs>

      <Dialog open={!!selectedProofPayment} onOpenChange={(open) => !open && setSelectedProofPayment(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Payment Proof — {selectedProofPayment?.student?.name}</DialogTitle>
            <DialogDescription>
              Submitted on {selectedProofPayment && format(new Date(selectedProofPayment.updated_at), 'PPPp')}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 border rounded-xl overflow-hidden bg-black/5 flex items-center justify-center min-h-[300px] max-h-[60vh]">
            <img
              src={selectedProofPayment?.screenshot_url}
              alt="Payment Proof"
              className="max-w-full max-h-[60vh] object-contain shadow-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            <div className="space-y-4">
              {selectedProofPayment?.remarks && (
                <div className="p-4 rounded-xl bg-gray-50 border text-sm">
                  <p className="font-bold text-gray-700 mb-1">Student Remarks:</p>
                  <p className="text-gray-600 italic">"{selectedProofPayment.remarks}"</p>
                </div>
              )}

              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
                <p className="text-xs font-bold text-emerald-800 uppercase mb-2">Payment Details</p>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-emerald-700">Total Amount:</span>
                    <span className="font-black text-emerald-900">₹{selectedProofPayment?.total_amount}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-emerald-600">Boxes:</span>
                    <span className="font-bold text-emerald-800">{selectedProofPayment?.total_boxes}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <Label className="text-sm font-bold text-blue-900 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  Admin Remark
                </Label>
                <Input
                  placeholder="e.g. Approved, check WhatsApp, etc."
                  value={selectedProofPayment ? (editingRemarks[selectedProofPayment.id] ?? selectedProofPayment.admin_remarks ?? '') : ''}
                  onChange={(e) => selectedProofPayment && setEditingRemarks({ ...editingRemarks, [selectedProofPayment.id]: e.target.value })}
                  className="bg-white border-blue-200"
                />
              </div>
              <Button
                onClick={() => selectedProofPayment && updatePaymentRemark(selectedProofPayment.id)}
                className="w-full bg-blue-600 hover:bg-blue-700 font-bold"
                size="sm"
              >
                Save Remark Only
              </Button>
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-4 pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => setSelectedProofPayment(null)}
            >
              Close
            </Button>
            {selectedProofPayment?.status !== 'rejected' && (
              <Button
                variant="destructive"
                onClick={() => selectedProofPayment && updatePaymentStatus(selectedProofPayment.id, 'rejected')}
                className="gap-2"
              >
                <XCircle className="w-4 h-4" /> Reject
              </Button>
            )}
            {selectedProofPayment?.status !== 'paid' && (
              <Button
                onClick={() => selectedProofPayment && updatePaymentStatus(selectedProofPayment.id, 'paid')}
                className="bg-emerald-600 hover:bg-emerald-700 gap-2"
              >
                <CheckCircle className="w-4 h-4" /> Approve Payment
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
