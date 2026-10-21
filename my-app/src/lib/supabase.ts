import { createClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://qxofcwheqxootpanwiam.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF4b2Zjd2hlcXhvb3RwYW53aWFtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI1NDYzODUsImV4cCI6MjEwODEyMjM4NX0.B6Z4X3BfU8jm4I6YqXMcYKMhta6WS_ej1FtdHucdaWc';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
const supabaseAnonKey =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});
