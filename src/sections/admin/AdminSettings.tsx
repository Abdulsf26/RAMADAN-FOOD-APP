import React, { useState, useEffect } from 'react';
import { useSettings } from '@/hooks/useSettings';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Settings, 
  Clock, 
  Moon, 
  Sun, 
  MapPin,
  IndianRupee,
  Lock,
  Save,
  Loader2,
  Calendar
} from 'lucide-react';
import { toast } from 'sonner';

export function AdminSettings() {
  const { settings, updateSettings, refreshSettings } = useSettings();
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
    order_lock_time: '17:30',
    order_open_time: '04:00',
    box_price: 25,
    base_fee: 250,
    ramadan_start: '2025-02-18',
    ramadan_end: '2025-03-19',
    are_orders_locked: false,
  });

  useEffect(() => {
    if (settings) {
      setFormData({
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
      // Get current admin
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        const { error } = await supabase.auth.updateUser({
          password: newPassword,
        });

        if (error) throw error;

        toast.success('Admin password changed successfully!');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (error: any) {
      toast.error('Failed to change password: ' + error.message);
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
              <div className="space-y-2">
                <Label htmlFor="jummahVenue">Jummah Venue</Label>
                <Input
                  id="jummahVenue"
                  value={formData.jummah_venue}
                  onChange={(e) => setFormData({ ...formData, jummah_venue: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="foodDistributionVenue">Food Distribution Venue</Label>
                <Input
                  id="foodDistributionVenue"
                  value={formData.food_distribution_venue}
                  onChange={(e) => setFormData({ ...formData, food_distribution_venue: e.target.value })}
                />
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
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
      <div className="flex justify-end">
        <Button 
          onClick={handleSaveSettings}
          disabled={isSaving}
          className="bg-emerald-600 hover:bg-emerald-700"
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
