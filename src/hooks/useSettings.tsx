import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { SystemSettings } from '@/types';

export function useSettings() {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSettings = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const { data, error: supabaseError } = await supabase
        .from('system_settings')
        .select('*')
        .order('id')
        .limit(1)
        .single();

      if (supabaseError) {
        setError(supabaseError.message);
        return;
      }

      if (data) {
        setSettings(data as SystemSettings);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateSettings = useCallback(async (updates: Partial<SystemSettings>) => {
    try {
      if (!settings?.id) {
        return { success: false, error: 'No settings found' };
      }

      const { error: supabaseError } = await supabase
        .from('system_settings')
        .update({ ...updates, updated_at: new Date().toISOString() } as any)
        .eq('id', settings.id);

      if (supabaseError) {
        return { success: false, error: supabaseError.message };
      }

      await fetchSettings();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, [settings, fetchSettings]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  // Check if orders are currently locked
  const isOrderLocked = useCallback(() => {
    if (!settings) return false;
    
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    // Parse lock and open times
    const lockTime = settings.order_lock_time;
    const openTime = settings.order_open_time;
    
    // If current time is after lock time or before open time, orders are locked
    if (lockTime && openTime) {
      if (currentTime >= lockTime || currentTime < openTime) {
        return true;
      }
    }
    
    return settings.are_orders_locked;
  }, [settings]);

  // Get time remaining until lock
  const getTimeUntilLock = useCallback(() => {
    if (!settings?.order_lock_time) return null;
    
    const now = new Date();
    const [lockHours, lockMinutes] = settings.order_lock_time.split(':').map(Number);
    
    let lockTime = new Date(now);
    lockTime.setHours(lockHours, lockMinutes, 0, 0);
    
    // If lock time has passed for today, calculate for tomorrow
    if (lockTime <= now) {
      lockTime.setDate(lockTime.getDate() + 1);
    }
    
    const diffMs = lockTime.getTime() - now.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    return { hours: diffHours, minutes: diffMinutes, totalMs: diffMs };
  }, [settings]);

  return {
    settings,
    isLoading,
    error,
    refreshSettings: fetchSettings,
    updateSettings,
    isOrderLocked,
    getTimeUntilLock,
  };
}
