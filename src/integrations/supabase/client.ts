import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://sdeakxysdretbpnhejfk.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNkZWFreHlzZHJldGJwbmhlamZrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQxNTQ5MTEsImV4cCI6MjA3OTczMDkxMX0.am3MdmklbMHH_qgUE0AK-2yS-jGaIjwnoyi-ltfrnUo';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);