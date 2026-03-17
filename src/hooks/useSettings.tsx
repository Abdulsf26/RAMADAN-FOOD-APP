import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { isBefore, isSameDay, addDays } from 'date-fns';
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
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load settings');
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
        .update({ ...updates, updated_at: new Date().toISOString() } as Record<string, unknown>)
        .eq('id', settings.id);

      if (supabaseError) {
        return { success: false, error: supabaseError.message };
      }

      await fetchSettings();
      return { success: true };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : 'Failed to update settings' };
    }
  }, [settings, fetchSettings]);

  useEffect(() => {
    fetchSettings();

    // Subscribe to real-time updates for system settings
    const subscription = supabase
      .channel('system_settings_changes')
      .on('postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'system_settings'
        },
        (payload) => {
          if (payload.new) {
            setSettings(payload.new as SystemSettings);
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [fetchSettings]);

  // Check if orders are currently locked (overall status)
  const isOrderLocked = useCallback(() => {
    if (!settings) return false;
    if (settings.are_orders_locked) return true;

    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const lockTime = settings.order_lock_time;
    const openTime = settings.order_open_time;

    if (lockTime && openTime) {
      if (openTime < lockTime) {
        // Normal case (e.g., Open 6am, Lock 6pm): Locked outside [6am, 6pm)
        return currentTime < openTime || currentTime >= lockTime;
      } else {
        // Wrapped case (e.g., Open 6pm, Lock 6am): Locked only in the "closed" window [lockTime, openTime)
        // This is where lock is usually in the morning and open is slightly after.
        return currentTime >= lockTime && currentTime < openTime;
      }
    }
    return false;
  }, [settings]);

  // Check if ordering is locked for a SPECIFIC date
  const isDateLocked = useCallback((date: Date) => {
    if (!settings) return true;
    if (settings.are_orders_locked) return true;

    const today = new Date();
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    // Past dates are always locked
    if (isBefore(targetDate, today)) return true;

    // Today is always locked (Sahar for today is already being/been delivered)
    if (isSameDay(targetDate, today)) return true;

    // Tomorrow is locked if we are past the lock time TODAY
    const tomorrow = addDays(today, 1);
    if (isSameDay(targetDate, tomorrow)) {
      return isOrderLocked();
    }

    // Future dates (after tomorrow) are currently always open unless a force-lock is active
    return false;
  }, [settings, isOrderLocked]);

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
    isDateLocked,
    getTimeUntilLock,
  };
}
