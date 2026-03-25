import { createClient } from '@supabase/supabase-js';
import { ENV } from '../config/env';

if (!ENV.SUPABASE_URL || !ENV.SUPABASE_KEY) {
  console.warn('⚠️ Faltan credenciales de Supabase en .env');
}

export const supabase = createClient(ENV.SUPABASE_URL, ENV.SUPABASE_KEY);
