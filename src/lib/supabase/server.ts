import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { supabaseConfig } from '../../config/supabase';
import { logger } from '../../utils/logger/logger';
import { Database } from '../../types/database.types';

let serverAdminClient: SupabaseClient<Database> | null = null;

/**
 * Server-only Supabase Client with Service Role Privileges
 * Used exclusively for server-side trusted operations (e.g. ledger, settlement)
 * NEVER import this file into Client Components
 */
export function getSupabaseServerClient(): SupabaseClient<Database> {
  if (typeof window !== 'undefined') {
    throw new Error('FATAL SECURITY VIOLATION: getSupabaseServerClient cannot be called in client bundle.');
  }

  const key = supabaseConfig.serviceRoleKey || supabaseConfig.anonKey;
  if (!serverAdminClient) {
    logger.info('Initializing Supabase Server Client', { url: supabaseConfig.url });
    serverAdminClient = createClient<Database>(supabaseConfig.url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return serverAdminClient;
}

