import React, { useState, useEffect } from 'react';
import { useSettings } from '@/hooks/useSettings';
import { useAdmin } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Calendar,
  Bell,
  QrCode,
  Settings,
  Clock,
  Moon,
  Sun,
  MapPin,
  IndianRupee,
  Lock,
  Save,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';

export function AdminSettings() {
  const { settings, updateSettings, refreshSettings } = useSettings();
  const admin = useAdmin();
  const [isSaving, setIsSaving] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Form states
  const [formData, setFormData] = useState({
    sahar_time: '04:00',
    iftar_time: '18:30',
    jummah_time: '13:30',
    jummah_venue: 'College Mosque',
    food_distribution_venue: 'GH-5 Common Area',
    fajr_time: '04:30',
    dhuhr_time: '12:30',
    asr_time: '15:45',
    maghrib_time: '18:30',
    isha_time: '19:45',
    order_lock_time: '17:30',
    order_open_time: '04:00',
    box_price: 25,
    base_fee: 250,
    ramadan_start: '2026-02-18',
    ramadan_end: '2026-03-19',
    are_orders_locked: false,
    broadcast_message: '',
    payment_qr_url: '',
    payment_name: '',
  });

  useEffect(() => {
    if (settings) {
      setFormData({
        fajr_time: settings.fajr_time || '04:30',
        dhuhr_time: settings.dhuhr_time || '12:30',
        asr_time: settings.asr_time || '15:45',
        maghrib_time: settings.maghrib_time || '18:30',
        isha_time: settings.isha_time || '19:45',
        sahar_time: settings.sahar_time,
        iftar_time: settings.iftar_time,
        jummah_time: settings.jummah_time,
        jummah_venue: settings.jummah_venue,
        food_distribution_venue: settings.food_distribution_venue,
        order_lock_time: settings.order_lock_time,
        order_open_time: settings.order_open_time,
        box_price: settings.box_price,
        base_fee: settings.base_fee,
        ramadan_start: settings.ramadan_start,
        ramadan_end: settings.ramadan_end,
        are_orders_locked: settings.are_orders_locked,
        broadcast_message: settings.broadcast_message || '',
        payment_qr_url: settings.payment_qr_url || '',
        payment_name: settings.payment_name || '',
      });
    }
  }, [settings]);

  const handleSaveSettings = async () => {
    setIsSaving(true);

    const result = await updateSettings({
      ...formData,
      updated_at: new Date().toISOString(),
    });

    if (result.success) {
      toast.success('Settings saved successfully!');
      refreshSettings();
    } else {
      toast.error('Failed to save settings: ' + result.error);
    }

    setIsSaving(false);
  };

  const handleChangeAdminPassword = async () => {
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setIsChangingPassword(true);

    try {
      if (!admin) {
        toast.error('Admin not found');
        return;
      }

      const { error } = await supabase
        .from('admins')
        .update({ password: newPassword })
        .eq('id', admin.id);

      if (error) throw error;

      toast.success('Admin password changed successfully!');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: unknown) {
      toast.error('Failed: ' + getErrorMessage(error));
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Settings</h2>
        <p className="text-gray-500">Manage system settings and configurations</p>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="timings">Timings</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        {/* General Settings */}
        <TabsContent value="general" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <QrCode className="h-5 w-5" />
                Payment QR Code
              </CardTitle>
              <CardDescription>Upload a QR code for students to use during payment</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col md:flex-row gap-6 items-start">
                <div className="w-40 h-40 bg-gray-100 rounded-2xl flex items-center justify-center border-2 border-dashed border-gray-200 overflow-hidden">
                  {formData.payment_qr_url ? (
                    <img src={formData.payment_qr_url} alt="Payment QR" className="w-full h-full object-contain" />
                  ) : (
                    <div className="flex flex-col items-center gap-2 opacity-30 text-center p-4">
                      <QrCode className="h-8 w-8" />
                      <p className="text-[10px] font-black uppercase">No QR Uploaded</p>
                    </div>
                  )}
                </div>
                <div className="space-y-4 flex-1">
                  <div className="space-y-2">
                    <Label htmlFor="qrUpload">Upload New QR Code</Label>
                    <Input
                      id="qrUpload"
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;

                        toast.loading('Uploading QR code...');
                        try {
                          const fileExt = file.name.split('.').pop();
                          const fileName = `system/payment_qr_${Date.now()}.${fileExt}`;

                          const { error: uploadError } = await supabase.storage
                            .from('payment_screenshots') // Reuse existing bucket or use a specific one
                            .upload(fileName, file);

                          if (uploadError) throw uploadError;

                          const { data: { publicUrl } } = supabase.storage
                            .from('payment_screenshots')
                            .getPublicUrl(fileName);

                          setFormData({ ...formData, payment_qr_url: publicUrl });
                          toast.dismiss();
                          toast.success('QR code uploaded! Save settings to apply.');
                        } catch (err: any) {
                          toast.dismiss();
                          toast.error('Upload failed: ' + err.message);
                        }
                      }}
                    />
                  </div>
                  {formData.payment_qr_url && (
                    <Button
                      variant="outline"
                      className="text-red-600 border-red-100 hover:bg-red-50"
                      onClick={() => setFormData({ ...formData, payment_qr_url: '' })}
                    >
                      Remove QR
                    </Button>
                  )}
                </div>
              </div>
              <div className="pt-4 border-t space-y-2">
                <Label htmlFor="paymentName">Payment Recipient Name</Label>
                <Input
                  id="paymentName"
                  placeholder="e.g. SNU SSN MADRASSA"
                  value={formData.payment_name}
                  onChange={(e) => setFormData({ ...formData, payment_name: e.target.value })}
                />
                <p className="text-xs text-gray-500">This name will be displayed to students below the QR code</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IndianRupee className="h-5 w-5" />
                Pricing Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="boxPrice">Box Price (₹)</Label>
                  <Input
                    id="boxPrice"
                    type="number"
                    value={formData.box_price}
                    onChange={(e) => setFormData({ ...formData, box_price: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="baseFee">Base Fee (₹)</Label>
                  <Input
                    id="baseFee"
                    type="number"
                    value={formData.base_fee}
                    onChange={(e) => setFormData({ ...formData, base_fee: parseInt(e.target.value) || 0 })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Ramadan Period
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="ramadanStart">Ramadan Start Date</Label>
                  <Input
                    id="ramadanStart"
                    type="date"
                    value={formData.ramadan_start}
                    onChange={(e) => setFormData({ ...formData, ramadan_start: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ramadanEnd">Ramadan End Date</Label>
                  <Input
                    id="ramadanEnd"
                    type="date"
                    value={formData.ramadan_end}
                    onChange={(e) => setFormData({ ...formData, ramadan_end: e.target.value })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Venue Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="jummahVenue">Jummah Venue</Label>
                  <Input
                    id="jummahVenue"
                    value={formData.jummah_venue}
                    onChange={(e) => setFormData({ ...formData, jummah_venue: e.target.value })}
                    placeholder="e.g. College Mosque"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="foodDistributionVenue">Food Distribution Venue</Label>
                  <Input
                    id="foodDistributionVenue"
                    value={formData.food_distribution_venue}
                    onChange={(e) => setFormData({ ...formData, food_distribution_venue: e.target.value })}
                    placeholder="e.g. GH-5 Common Area"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Dashboard Broadcast
              </CardTitle>
              <CardDescription>
                Set a custom message or notice to be displayed at the top of student dashboards
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="broadcastMessage">Broadcast Message</Label>
                <Textarea
                  id="broadcastMessage"
                  placeholder="Enter a message for all students..."
                  value={formData.broadcast_message}
                  onChange={(e) => setFormData({ ...formData, broadcast_message: e.target.value })}
                  rows={3}
                  className="resize-none"
                />
                <p className="text-xs text-gray-500 italic">Leave empty to hide the broadcast section</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Timings Settings */}
        <TabsContent value="timings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Prayer & Food Timings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fajrTime">Fajr</Label>
                  <Input
                    id="fajrTime"
                    type="time"
                    value={formData.fajr_time}
                    onChange={(e) => setFormData({ ...formData, fajr_time: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dhuhrTime">Dhuhr</Label>
                  <Input
                    id="dhuhrTime"
                    type="time"
                    value={formData.dhuhr_time}
                    onChange={(e) => setFormData({ ...formData, dhuhr_time: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="asrTime">Asr</Label>
                  <Input
                    id="asrTime"
                    type="time"
                    value={formData.asr_time}
                    onChange={(e) => setFormData({ ...formData, asr_time: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="maghribTime">Maghrib</Label>
                  <Input
                    id="maghribTime"
                    type="time"
                    value={formData.maghrib_time}
                    onChange={(e) => setFormData({ ...formData, maghrib_time: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ishaTime">Isha</Label>
                  <Input
                    id="ishaTime"
                    type="time"
                    value={formData.isha_time}
                    onChange={(e) => setFormData({ ...formData, isha_time: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4">
                <div className="space-y-2">
                  <Label htmlFor="saharTime" className="flex items-center gap-2">
                    <Moon className="h-4 w-4" />
                    Sahar Time
                  </Label>
                  <Input
                    id="saharTime"
                    type="time"
                    value={formData.sahar_time}
                    onChange={(e) => setFormData({ ...formData, sahar_time: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="iftarTime" className="flex items-center gap-2">
                    <Sun className="h-4 w-4" />
                    Iftar Time
                  </Label>
                  <Input
                    id="iftarTime"
                    type="time"
                    value={formData.iftar_time}
                    onChange={(e) => setFormData({ ...formData, iftar_time: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="jummahTime" className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Jummah Time
                  </Label>
                  <Input
                    id="jummahTime"
                    type="time"
                    value={formData.jummah_time}
                    onChange={(e) => setFormData({ ...formData, jummah_time: e.target.value })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-5 w-5" />
                Order Lock Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="orderLockTime">Order Lock Time</Label>
                  <Input
                    id="orderLockTime"
                    type="time"
                    value={formData.order_lock_time}
                    onChange={(e) => setFormData({ ...formData, order_lock_time: e.target.value })}
                  />
                  <p className="text-xs text-gray-500">Orders will be locked after this time</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="orderOpenTime">Order Open Time</Label>
                  <Input
                    id="orderOpenTime"
                    type="time"
                    value={formData.order_open_time}
                    onChange={(e) => setFormData({ ...formData, order_open_time: e.target.value })}
                  />
                  <p className="text-xs text-gray-500">Orders will open after this time</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="forceLock"
                  checked={formData.are_orders_locked}
                  onCheckedChange={(checked) => setFormData({ ...formData, are_orders_locked: checked })}
                />
                <Label htmlFor="forceLock">Force lock all orders (overrides time-based lock)</Label>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Settings */}
        <TabsContent value="security" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-5 w-5" />
                Change Admin Password
              </CardTitle>
              <CardDescription>
                Update your admin account password
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="newAdminPassword">New Password</Label>
                <Input
                  id="newAdminPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmAdminPassword">Confirm Password</Label>
                <Input
                  id="confirmAdminPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
              <Button
                onClick={handleChangeAdminPassword}
                disabled={isChangingPassword || !newPassword || !confirmPassword}
              >
                {isChangingPassword ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Changing...
                  </>
                ) : (
                  'Change Password'
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Save Button */}
      <div className="flex justify-end p-4 border-t bg-gray-50 -mx-6 -mb-6 rounded-b-xl">
        <Button
          onClick={handleSaveSettings}
          disabled={isSaving}
          className="bg-emerald-600 hover:bg-emerald-700 min-w-[150px]"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Settings
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
