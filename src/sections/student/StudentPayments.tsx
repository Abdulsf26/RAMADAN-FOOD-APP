import React, { useState, useEffect } from 'react';
import { useStudent } from '@/hooks/useAuth';
import { useSettings } from '@/hooks/useSettings';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  CreditCard, 
  Download, 
  CheckCircle, 
  Clock, 
  XCircle,
  Upload,
  FileText,
  IndianRupee,
  Calendar
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import type { Payment } from '@/types';

export function StudentPayments() {
  const student = useStudent();
  const { settings } = useSettings();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (!student) return;

    const fetchPayments = async () => {
      const { data } = await supabase
        .from('payments')
        .select('*')
        .eq('student_id', student.id)
        .order('created_at', { ascending: false });

      if (data) {
        setPayments(data as Payment[]);
      }
    };

    fetchPayments();
  }, [student]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setScreenshotFile(e.target.files[0]);
    }
  };

  const uploadScreenshot = async () => {
    if (!student || !selectedPayment || !screenshotFile) return;

    setIsUploading(true);

    try {
      // Upload file to Supabase Storage
      const fileExt = screenshotFile.name.split('.').pop();
      const fileName = `${student.id}/${selectedPayment.id}_${Date.now()}.${fileExt}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('payment_screenshots')
        .upload(fileName, screenshotFile);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('payment_screenshots')
        .getPublicUrl(fileName);

      // Update payment record
      const { error: updateError } = await supabase
        .from('payments')
        .update({ 
          screenshot_url: publicUrl,
          status: 'pending',
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedPayment.id);

      if (updateError) throw updateError;

      toast.success('Payment screenshot uploaded successfully!');
      setScreenshotFile(null);
      setSelectedPayment(null);
      
      // Refresh payments
      const { data } = await supabase
        .from('payments')
        .select('*')
        .eq('student_id', student.id)
        .order('created_at', { ascending: false });
      
      if (data) setPayments(data as Payment[]);
    } catch (error: any) {
      toast.error('Failed to upload screenshot: ' + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const downloadBill = (payment: Payment) => {
    // Generate PDF bill (simplified version)
    const billContent = `
      SSN/SNU Muslims - Payment Receipt
      --------------------------------
      Student: ${student?.name}
      Student ID: ${student?.student_id}
      Period: ${format(new Date(payment.period_start), 'MMM d')} - ${format(new Date(payment.period_end), 'MMM d, yyyy')}
      
      Details:
      - Total Boxes: ${payment.total_boxes}
      - Box Amount: ₹${payment.box_amount}
      - Base Fee: ₹${payment.base_fee}
      - Adjustment: ₹${payment.adjustment}
      
      Total Amount: ₹${payment.total_amount}
      Status: ${payment.status.toUpperCase()}
      
      Paid on: ${payment.status === 'paid' ? format(new Date(payment.updated_at), 'MMM d, yyyy') : 'N/A'}
    `;

    const blob = new Blob([billContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bill_${payment.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast.success('Bill downloaded successfully!');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return (
          <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
            <CheckCircle className="h-3 w-3 mr-1" />
            Paid
          </Badge>
        );
      case 'pending':
        return (
          <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        );
      case 'rejected':
        return (
          <Badge className="bg-red-100 text-red-700 hover:bg-red-100">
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
  const totalDue = pendingPayments.reduce((sum, p) => sum + p.total_amount, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Payments</h2>
        <p className="text-gray-500">View and manage your payment status</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Total Due</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <IndianRupee className="h-5 w-5 text-amber-600" />
              <span className="text-3xl font-bold text-amber-600">{totalDue}</span>
            </div>
            <p className="text-sm text-gray-500 mt-1">Pending payments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Paid Amount</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <IndianRupee className="h-5 w-5 text-emerald-600" />
              <span className="text-3xl font-bold text-emerald-600">
                {paidPayments.reduce((sum, p) => sum + p.total_amount, 0)}
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-1">Total paid</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Base Fee</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <IndianRupee className="h-5 w-5 text-blue-600" />
              <span className="text-3xl font-bold text-blue-600">{settings?.base_fee || 250}</span>
            </div>
            <p className="text-sm text-gray-500 mt-1">One-time transport fee</p>
          </CardContent>
        </Card>
      </div>

      {/* Pending Payments */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Pending Payments
          </CardTitle>
          <CardDescription>Payments awaiting your action</CardDescription>
        </CardHeader>
        <CardContent>
          {pendingPayments.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle className="h-12 w-12 text-emerald-500 mx-auto mb-3" />
              <p className="text-gray-500">No pending payments!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingPayments.map((payment) => (
                <div 
                  key={payment.id} 
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      <span className="font-medium">
                        {format(new Date(payment.period_start), 'MMM d')} - {format(new Date(payment.period_end), 'MMM d, yyyy')}
                      </span>
                    </div>
                    <div className="text-sm text-gray-500">
                      {payment.total_boxes} boxes × ₹{settings?.box_price || 25} + ₹{payment.base_fee} base fee
                      {payment.adjustment !== 0 && ` + ₹${payment.adjustment} adjustment`}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xl font-bold">₹{payment.total_amount}</p>
                      {getStatusBadge(payment.status)}
                    </div>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button 
                          size="sm" 
                          onClick={() => setSelectedPayment(payment)}
                          disabled={payment.screenshot_url !== null}
                        >
                          <Upload className="h-4 w-4 mr-1" />
                          {payment.screenshot_url ? 'Submitted' : 'Pay'}
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Submit Payment</DialogTitle>
                          <DialogDescription>
                            Upload screenshot of your payment for ₹{payment.total_amount}
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div className="p-4 bg-gray-50 rounded-lg">
                            <p className="text-sm text-gray-600">Payment Details:</p>
                            <ul className="text-sm mt-2 space-y-1">
                              <li>Total Boxes: {payment.total_boxes}</li>
                              <li>Box Amount: ₹{payment.box_amount}</li>
                              <li>Base Fee: ₹{payment.base_fee}</li>
                              {payment.adjustment !== 0 && <li>Adjustment: ₹{payment.adjustment}</li>}
                              <li className="font-semibold">Total: ₹{payment.total_amount}</li>
                            </ul>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="screenshot">Payment Screenshot</Label>
                            <Input
                              id="screenshot"
                              type="file"
                              accept="image/*"
                              onChange={handleFileChange}
                            />
                          </div>
                          <Button 
                            onClick={uploadScreenshot} 
                            disabled={!screenshotFile || isUploading}
                            className="w-full"
                          >
                            {isUploading ? 'Uploading...' : 'Submit Payment'}
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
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
            <FileText className="h-5 w-5" />
            Payment History
          </CardTitle>
          <CardDescription>Your past payments and receipts</CardDescription>
        </CardHeader>
        <CardContent>
          {paidPayments.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">No payment history yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {paidPayments.map((payment) => (
                <div 
                  key={payment.id} 
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      <span className="font-medium">
                        {format(new Date(payment.period_start), 'MMM d')} - {format(new Date(payment.period_end), 'MMM d, yyyy')}
                      </span>
                    </div>
                    <div className="text-sm text-gray-500">
                      Paid on {format(new Date(payment.updated_at), 'MMM d, yyyy')}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xl font-bold">₹{payment.total_amount}</p>
                      {getStatusBadge(payment.status)}
                    </div>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => downloadBill(payment)}
                    >
                      <Download className="h-4 w-4 mr-1" />
                      Bill
                    </Button>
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
