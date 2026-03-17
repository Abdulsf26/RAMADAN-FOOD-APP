import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import { useStudent } from '@/hooks/useAuth';
import { useSettings } from '@/hooks/useSettings';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { format } from 'date-fns';
import {
  CreditCard,
  Download,
  CheckCircle,
  Clock,
  XCircle,
  Upload,
  FileText,
  IndianRupee,
  Calendar,
  AlertCircle,
  Banknote,
  QrCode,
  ChevronRight,
  Info,
  Receipt,
  Image as ImageIcon,
  RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';
import { Textarea } from '@/components/ui/textarea';
import type { Payment } from '@/types';

export function StudentPayments() {
  const student = useStudent();
  const { settings } = useSettings();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    if (!student) return;
    fetchPayments();

    const sub = supabase
      .channel('student_payments_realtime')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'payments', filter: `student_id=eq.${student.id}` },
        () => { fetchPayments(); }
      )
      .subscribe();

    return () => { sub.unsubscribe(); };
  }, [student]);

  const fetchPayments = async () => {
    if (!student) return;

    const { data } = await supabase
      .from('payments')
      .select('*')
      .eq('student_id', student!.id)
      .order('created_at', { ascending: false });

    if (data) {
      setPayments(data as Payment[]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setScreenshotFile(e.target.files[0]);
    }
  };

  const uploadScreenshot = async () => {
    if (!student || !selectedPayment || !screenshotFile) return;

    setIsUploading(true);
    toast.loading('Uploading payment proof...');

    try {
      const fileExt = screenshotFile.name.split('.').pop();
      const fileName = `${student.id}/${selectedPayment.id}_${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('payment_screenshots')
        .upload(fileName, screenshotFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('payment_screenshots')
        .getPublicUrl(fileName);

      const { error: updateError } = await supabase
        .from('payments')
        .update({
          screenshot_url: publicUrl,
          status: 'pending',
          remarks: remarks.trim(),
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedPayment.id);

      if (updateError) throw updateError;

      toast.dismiss();
      toast.success('Payment submitted for approval!');
      setScreenshotFile(null);
      setSelectedPayment(null);
      setRemarks('');
      fetchPayments();
    } catch (error: unknown) {
      toast.dismiss();
      toast.error('Failed to submit: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setIsUploading(false);
    }
  };

  const downloadBill = (payment: Payment) => {
    try {
      const doc = new jsPDF();
      const periodStr = `${format(new Date(payment.period_start), 'MMM_d')}_${format(new Date(payment.period_end), 'MMM_d')}`;
      const fileName = `BILL_${periodStr}_${student?.name.replace(/\s+/g, '_')}.pdf`.toUpperCase();

      doc.setFontSize(22);
      doc.setTextColor(5, 150, 105);
      doc.text('RAMADAN FOOD BILL', 105, 20, { align: 'center' });

      doc.setFontSize(10);
      doc.setTextColor(150);
      doc.text('SSN/SNU Muslims Community', 105, 28, { align: 'center' });

      doc.setDrawColor(240);
      doc.line(20, 35, 190, 35);

      doc.setFontSize(11);
      doc.setTextColor(0);
      doc.text(`Student: ${student?.name}`, 20, 50);
      doc.text(`ID: ${student?.student_id}`, 20, 57);
      doc.text(`Period: ${format(new Date(payment.period_start), 'MMMM d')} - ${format(new Date(payment.period_end), 'MMMM d, yyyy')}`, 20, 64);

      doc.setFillColor(248, 250, 252);
      doc.rect(20, 80, 170, 10, 'F');
      doc.setFontSize(12);
      doc.text('Breakdown', 25, 86);
      doc.text('Amount', 160, 86);

      doc.setFontSize(10);
      doc.text(`Food Boxes (${payment.total_boxes} x Rs.${settings?.box_price})`, 25, 100);
      doc.text(`Rs.${payment.box_amount}`, 160, 100);

      doc.text('Base Transportation Fee', 25, 110);
      doc.text(`Rs.${payment.base_fee}`, 160, 110);

      if (payment.adjustment !== 0) {
        doc.text(`Adjustment (${payment.remarks || 'Misc'})`, 25, 120);
        doc.text(`${payment.adjustment > 0 ? '+' : ''}Rs.${payment.adjustment}`, 160, 120);
      }

      doc.line(20, 130, 190, 130);
      doc.setFontSize(14);
      doc.text('TOTAL PAYABLE', 25, 140);
      doc.text(`Rs.${payment.total_amount}`, 160, 140);

      doc.save(fileName);
      toast.success('Bill downloaded!');
    } catch (err) {
      toast.error('Failed to generate PDF');
    }
  };

  const totalDues = payments.filter(p => p.status !== 'paid').reduce((sum, p) => sum + p.total_amount, 0);

  return (
    <div className="space-y-8 pb-10">
      <div className="bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 rounded-[2.5rem] p-10 text-white shadow-2xl overflow-hidden relative border-t border-white/20">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8 text-center md:text-left">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 bg-white/10 px-4 py-1.5 rounded-full backdrop-blur-md border border-white/10">
              <Receipt className="w-4 h-4 text-emerald-300" />
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-50">Payment Dashboard</span>
            </div>
            <div className="space-y-1">
              <p className="text-emerald-100/80 font-medium">Total Pending Balance</p>
              <h1 className="text-6xl font-black tracking-tighter">₹{totalDues}</h1>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="bg-black/10 p-6 rounded-[2rem] border border-white/5 backdrop-blur-xl">
              <p className="text-[10px] items-center text-teal-200/50 uppercase font-black mb-1">UPI ID</p>
              <p className="text-xl font-mono font-bold tracking-tight">{settings?.payment_name || 'Organization'}</p>
            </div>
          </div>
        </div>
        <CreditCard className="absolute -bottom-20 -right-10 w-80 h-80 opacity-5 rotate-12" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-2xl font-black text-gray-900 flex items-center gap-3">
              <Calendar className="h-6 w-6 text-emerald-600" />
              Pending Bills
            </h2>
            <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 font-bold px-3 py-1">
              {payments.filter(p => p.status !== 'paid').length} Bills
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {payments.map(payment => (
              <Card key={payment.id} className={`group relative border-none shadow-sm hover:shadow-xl transition-all duration-500 rounded-[2rem] overflow-hidden ${payment.status === 'paid' ? 'bg-gray-50' : 'bg-white border-2 border-gray-50'
                }`}>
                <CardHeader className="p-8 pb-4">
                  <div className="flex justify-between items-start mb-6">
                    <Badge className={`px-4 py-1.5 rounded-full font-bold uppercase tracking-widest text-[10px] ${payment.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                      payment.screenshot_url ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                      }`}>
                      {payment.status === 'paid' ? 'Paid' : payment.screenshot_url ? 'Awaiting Approval' : 'Unpaid'}
                    </Badge>
                    <span className="text-xs font-bold text-gray-400">
                      {format(new Date(payment.period_start), 'MMM d')} - {format(new Date(payment.period_end), 'MMM d')}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-black text-gray-400 uppercase tracking-tighter">Amount Due</p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-black text-gray-900 tracking-tighter">₹{payment.total_amount}</span>
                      <span className="text-sm font-bold text-gray-400">for {payment.total_boxes} boxes</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-8 pt-4 space-y-6">
                  <div className="space-y-3 p-4 bg-gray-50/50 rounded-2xl border border-gray-100">
                    <div className="flex justify-between text-xs items-center">
                      <span className="text-gray-500 font-medium flex items-center gap-1.5">
                        <Info className="w-3 h-3" /> Box Total
                      </span>
                      <span className="text-gray-900 font-black">₹{payment.box_amount}</span>
                    </div>
                    <div className="flex justify-between text-xs items-center">
                      <span className="text-gray-500 font-medium flex items-center gap-1.5">
                        <Info className="w-3 h-3" /> Base Fee
                      </span>
                      <span className="text-gray-900 font-black">₹{payment.base_fee}</span>
                    </div>
                    {payment.adjustment !== 0 && (
                      <div className="flex justify-between text-xs items-center">
                        <span className="text-gray-500 font-medium">Adjustment</span>
                        <span className={`font-black ${payment.adjustment > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                          {payment.adjustment > 0 ? '+' : ''}₹{payment.adjustment}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    {payment.status !== 'paid' && (
                      <Button
                        className="flex-1 h-14 bg-emerald-600 hover:bg-emerald-700 rounded-2xl font-black shadow-lg shadow-emerald-100 scale-100 hover:scale-[1.02] active:scale-[0.98] transition-all"
                        onClick={() => setSelectedPayment(payment)}
                      >
                        <Upload className="mr-2 h-5 w-5" />
                        {payment.screenshot_url ? 'Renew Proof' : 'Pay Now'}
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="icon"
                      className={`h-14 w-14 rounded-2xl border-gray-100 transition-colors ${payment.status === 'paid'
                        ? 'hover:bg-gray-50'
                        : 'opacity-50 cursor-not-allowed bg-gray-100'
                        }`}
                      onClick={() => payment.status === 'paid' && downloadBill(payment)}
                      title={payment.status !== 'paid' ? 'Bill available after approval' : 'Download Bill'}
                    >
                      <Download className="h-5 w-5 text-gray-600" />
                    </Button>
                  </div>

                  {payment.admin_remarks && (
                    <div className={`p-5 rounded-[1.5rem] border ${payment.status === 'rejected'
                      ? 'bg-red-50 border-red-200 text-red-900 shadow-sm shadow-red-100'
                      : 'bg-blue-50 border-blue-200 text-blue-900 shadow-sm shadow-blue-100'
                      } text-sm font-medium animate-in fade-in slide-in-from-top-2 duration-500`}>
                      <div className="flex gap-3">
                        <div className={`p-2 rounded-xl shrink-0 ${payment.status === 'rejected' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'
                          }`}>
                          <AlertCircle className="w-5 h-5" />
                        </div>
                        <div className="space-y-1">
                          <p className="font-black uppercase tracking-wider text-[10px] opacity-60">
                            {payment.status === 'rejected' ? 'Action Required' : 'Message from Admin'}
                          </p>
                          <p className="leading-relaxed font-semibold">{payment.admin_remarks}</p>
                          {payment.status === 'rejected' && (
                            <p className="text-[10px] font-black text-red-600 mt-2 uppercase tracking-tighter">
                              Please review and re-upload your proof correctly
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-2xl font-black text-gray-900 flex items-center gap-3 px-2">
            <Banknote className="h-6 w-6 text-emerald-600" />
            Payment Info
          </h2>
          <Card className="border-none shadow-sm rounded-[2.5rem] bg-emerald-50/50 p-8 space-y-8 overflow-hidden relative">
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-emerald-100 flex flex-col items-center gap-4 text-center">
                <div className="w-full aspect-square bg-gray-50 rounded-2xl flex items-center justify-center border-2 border-dashed border-gray-200 overflow-hidden">
                  {settings?.payment_qr_url ? (
                    <img src={settings.payment_qr_url} alt="Payment QR" className="w-full h-full object-contain" />
                  ) : (
                    <div className="flex flex-col items-center gap-2 opacity-30">
                      <QrCode className="h-12 w-12" />
                      <p className="text-[10px] font-black uppercase tracking-widest text-center px-4">QR CODE AVAILABLE SOON</p>
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-[10px] font-black text-emerald-900 uppercase tracking-[0.2em] mb-1">
                    {settings?.payment_name || 'Standard UPI'}
                  </p>
                  <p className="text-xs font-medium text-gray-500 max-w-[150px]">
                    Scan the QR above to pay securely
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                {[
                  { step: 1, title: 'UPI Transfer', text: 'Transfer the exact amount to the UPI ID above.', icon: <IndianRupee className="w-4 h-4" /> },
                  { step: 2, title: 'Snapshot', text: 'Capture the transaction details with time/ID visible.', icon: <ImageIcon className="w-4 h-4" /> },
                  { step: 3, title: 'Upload', text: 'Upload the screenshot in the billing card.', icon: <Upload className="w-4 h-4" /> }
                ].map((item) => (
                  <div key={item.step} className="flex gap-5">
                    <div className="h-10 w-10 rounded-2xl bg-white shadow-sm border border-emerald-100 flex items-center justify-center font-black text-emerald-600 shrink-0">
                      {item.step}
                    </div>
                    <div className="space-y-1">
                      <p className="font-black text-gray-900 text-sm flex items-center gap-2">
                        {item.title}
                        {item.icon}
                      </p>
                      <p className="text-xs text-gray-500 leading-relaxed font-medium">{item.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Dialog open={!!selectedPayment} onOpenChange={(open) => !open && setSelectedPayment(null)}>
        <DialogContent className="sm:max-w-md rounded-[2.5rem] p-10">
          <DialogHeader className="space-y-4">
            <div className="w-16 h-16 bg-emerald-100 rounded-[1.5rem] flex items-center justify-center mb-2">
              <Upload className="w-8 h-8 text-emerald-600" />
            </div>
            <DialogTitle className="text-3xl font-black tracking-tighter">Submit Payment</DialogTitle>
            <DialogDescription className="text-gray-500 font-medium">
              Upload your payment proof for ₹{selectedPayment?.total_amount}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 pt-6">
            <div className="space-y-3">
              <Label className="text-xs font-black uppercase text-gray-400 ml-1">Screenshot</Label>
              <Input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="h-14 rounded-2xl border-2 border-gray-100 file:bg-emerald-50 file:text-emerald-700 file:border-none file:h-full file:px-4 file:mr-4 file:font-black"
              />
            </div>
            <div className="space-y-3">
              <Label className="text-xs font-black uppercase text-gray-400 ml-1">Notes (Optional)</Label>
              <Textarea
                placeholder="Transaction ID or special notes..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="rounded-[1.5rem] border-2 border-gray-100 p-4 resize-none h-24"
              />
            </div>
            <Button
              className="w-full h-16 bg-emerald-600 hover:bg-emerald-700 rounded-2xl font-black text-lg shadow-xl shadow-emerald-100 transition-all active:scale-95"
              onClick={uploadScreenshot}
              disabled={!screenshotFile || isUploading}
            >
              {isUploading ? (
                <RefreshCw className="h-5 w-5 animate-spin" />
              ) : (
                'Submit Proof'
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
