import { createClient } from '@supabase/supabase-js';

// Supabase configuration
const SUPABASE_URL = 'https://sriqmebznkucnkggijrl.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNyaXFtZWJ6bmt1Y25rZ2dpanJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI5OTE1NjQsImV4cCI6MjA4ODU2NzU2NH0.NArgcQtZmQqL7sbKL1VD0JQOchGONPCNsMOR000N_hw';

// Client-side Supabase client (anon key)
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});

// Helper function to handle Supabase errors
export const handleSupabaseError = (error: any): string => {
  if (!error) return '';
  console.error('Supabase Error:', error);
  return error.message || 'An unexpected error occurred.';
};
