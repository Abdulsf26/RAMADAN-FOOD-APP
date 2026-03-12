import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  FileSpreadsheet, 
  Download, 
  Users, 
  Utensils, 
  CreditCard,
  Calendar,
  CheckCircle
} from 'lucide-react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import { format, addDays } from 'date-fns';

export function AdminExcel() {
  const [isExporting, setIsExporting] = useState<Record<string, boolean>>({});

  const exportToExcel = async (type: string) => {
    setIsExporting(prev => ({ ...prev, [type]: true }));

    try {
      let data: any[] = [];
      let filename = '';
      let sheetName = '';

      switch (type) {
        case 'all-students':
          const { data: studentsData } = await supabase
            .from('students')
            .select('*')
            .order('name');
          
          data = studentsData?.map((s: any) => ({
            'S.No': s.student_id,
            'Name': s.name,
            'Email': s.email,
            'Phone': s.phone,
            'Gender': s.gender,
            'Course': s.course,
            'Department': s.department,
            'Year': s.year,
            'College': s.college,
            'Hostel': s.hostel,
          })) || [];
          
          filename = 'all_students.xlsx';
          sheetName = 'All Students';
          break;

        case 'todays-orders':
          const today = new Date().toISOString().split('T')[0];
          const { data: todayOrders } = await supabase
            .from('food_orders')
            .select('*, students(name, student_id, phone, hostel)')
            .eq('order_date', today)
            .gt('box_count', 0);
          
          data = todayOrders?.map((o: any) => ({
            'Student ID': o.students?.student_id,
            'Name': o.students?.name,
            'Phone': o.students?.phone,
            'Hostel': o.students?.hostel,
            'Box Count': o.box_count,
            'Status': o.status,
          })) || [];
          
          filename = `todays_orders_${today}.xlsx`;
          sheetName = 'Today\'s Orders';
          break;

        case 'tomorrows-orders':
          const tomorrow = addDays(new Date(), 1).toISOString().split('T')[0];
          const { data: tomorrowOrders } = await supabase
            .from('food_orders')
            .select('*, students(name, student_id, phone, hostel)')
            .eq('order_date', tomorrow)
            .gt('box_count', 0);
          
          data = tomorrowOrders?.map((o: any) => ({
            'Student ID': o.students?.student_id,
            'Name': o.students?.name,
            'Phone': o.students?.phone,
            'Hostel': o.students?.hostel,
            'Box Count': o.box_count,
            'Status': o.status,
          })) || [];
          
          filename = `tomorrows_orders_${tomorrow}.xlsx`;
          sheetName = 'Tomorrow\'s Orders';
          break;

        case 'full-order-data':
          const { data: allOrders } = await supabase
            .from('food_orders')
            .select('*, students(name, student_id)')
            .order('order_date');
          
          // Group by student
          const studentOrders: Record<string, any> = {};
          allOrders?.forEach((o: any) => {
            if (!studentOrders[o.student_id]) {
              studentOrders[o.student_id] = {
                'Student ID': o.students?.student_id,
                'Name': o.students?.name,
              };
            }
            studentOrders[o.student_id][o.order_date] = o.box_count;
          });
          
          data = Object.values(studentOrders);
          filename = 'full_order_data.xlsx';
          sheetName = 'Order Data';
          break;

        case 'paid-students':
          const { data: paidPayments } = await supabase
            .from('payments')
            .select('*, students(name, student_id, phone)')
            .eq('status', 'paid');
          
          data = paidPayments?.map((p: any) => ({
            'Student ID': p.students?.student_id,
            'Name': p.students?.name,
            'Phone': p.students?.phone,
            'Period': `${format(new Date(p.period_start), 'MMM d')} - ${format(new Date(p.period_end), 'MMM d')}`,
            'Total Boxes': p.total_boxes,
            'Box Amount': p.box_amount,
            'Base Fee': p.base_fee,
            'Adjustment': p.adjustment,
            'Total Amount': p.total_amount,
            'Paid Date': format(new Date(p.updated_at), 'MMM d, yyyy'),
          })) || [];
          
          filename = 'paid_students.xlsx';
          sheetName = 'Paid Students';
          break;

        case 'unpaid-students':
          const { data: unpaidPayments } = await supabase
            .from('payments')
            .select('*, students(name, student_id, phone)')
            .eq('status', 'pending');
          
          data = unpaidPayments?.map((p: any) => ({
            'Student ID': p.students?.student_id,
            'Name': p.students?.name,
            'Phone': p.students?.phone,
            'Period': `${format(new Date(p.period_start), 'MMM d')} - ${format(new Date(p.period_end), 'MMM d')}`,
            'Total Boxes': p.total_boxes,
            'Box Amount': p.box_amount,
            'Base Fee': p.base_fee,
            'Adjustment': p.adjustment,
            'Total Amount': p.total_amount,
          })) || [];
          
          filename = 'unpaid_students.xlsx';
          sheetName = 'Unpaid Students';
          break;

        case 'payment-summary':
          const { data: allPayments } = await supabase
            .from('payments')
            .select('*, students(name, student_id)');
          
          data = allPayments?.map((p: any) => ({
            'Student ID': p.students?.student_id,
            'Name': p.students?.name,
            'Period Start': p.period_start,
            'Period End': p.period_end,
            'Total Boxes': p.total_boxes,
            'Box Amount': p.box_amount,
            'Base Fee': p.base_fee,
            'Adjustment': p.adjustment,
            'Total Amount': p.total_amount,
            'Paid Amount': p.paid_amount,
            'Status': p.status,
          })) || [];
          
          filename = 'payment_summary.xlsx';
          sheetName = 'Payment Summary';
          break;

        default:
          toast.error('Unknown export type');
          return;
      }

      if (data.length === 0) {
        toast.warning('No data to export');
        return;
      }

      // Create workbook
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(wb, ws, sheetName);

      // Download
      XLSX.writeFile(wb, filename);
      toast.success(`${sheetName} exported successfully!`);
    } catch (error: any) {
      toast.error('Failed to export: ' + error.message);
    } finally {
      setIsExporting(prev => ({ ...prev, [type]: false }));
    }
  };

  const exportOptions = [
    { id: 'all-students', label: 'All Students', icon: Users, description: 'Complete student list with details' },
    { id: 'todays-orders', label: 'Today\'s Orders', icon: Utensils, description: 'Students who ordered for today' },
    { id: 'tomorrows-orders', label: 'Tomorrow\'s Orders', icon: Calendar, description: 'Students who ordered for tomorrow' },
    { id: 'full-order-data', label: 'Full Order Data', icon: FileSpreadsheet, description: 'All orders by date for each student' },
    { id: 'paid-students', label: 'Paid Students', icon: CheckCircle, description: 'List of students who have paid' },
    { id: 'unpaid-students', label: 'Unpaid Students', icon: CreditCard, description: 'List of students with pending payments' },
    { id: 'payment-summary', label: 'Payment Summary', icon: FileSpreadsheet, description: 'Complete payment status for all students' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Excel Exports</h2>
        <p className="text-gray-500">Download data in Excel format</p>
      </div>

      {/* Export Options Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {exportOptions.map((option) => {
          const Icon = option.icon;
          return (
            <Card key={option.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                    <Icon className="h-5 w-5 text-emerald-600" />
                  </div>
                  <div>
                    <CardTitle className="text-base">{option.label}</CardTitle>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-500 mb-4">{option.description}</p>
                <Button 
                  onClick={() => exportToExcel(option.id)}
                  disabled={isExporting[option.id]}
                  className="w-full"
                  variant="outline"
                >
                  {isExporting[option.id] ? (
                    <>
                      <div className="h-4 w-4 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mr-2" />
                      Exporting...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Info Card */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <FileSpreadsheet className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <p className="font-medium text-blue-900">Export Information</p>
              <p className="text-sm text-blue-700 mt-1">
                All exports are in .xlsx format and can be opened in Microsoft Excel, Google Sheets, or any spreadsheet application.
                The data is exported in real-time from the database.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
