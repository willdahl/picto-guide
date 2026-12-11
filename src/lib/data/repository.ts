import type { StopRepository } from '@/contracts';
import { demoRepository } from './demo';
import { supabaseRepository } from '../supabase/repository';
import { isSupabaseConfigured } from '../supabase/client';
export function getRepository(): StopRepository {
  return isSupabaseConfigured() ? supabaseRepository : demoRepository;
}
