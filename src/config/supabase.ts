/**
 * Supabase Environment & Client Configuration
 * Supports both Vite browser client (import.meta.env) and Node.js server (process.env)
 */

function getEnvVar(key: string, viteKey?: string): string {
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key] as string;
  }
  const meta = import.meta as { env?: Record<string, string> };
  if (viteKey && meta && meta.env && meta.env[viteKey]) {
    return meta.env[viteKey] as string;
  }
  return '';
}


const url = getEnvVar('SUPABASE_URL', 'VITE_SUPABASE_URL') || 'https://placeholder-project.supabase.co';
const anonKey = getEnvVar('SUPABASE_ANON_KEY', 'VITE_SUPABASE_ANON_KEY') || 'placeholder-anon-key';
const serviceRoleKey = getEnvVar('SUPABASE_SERVICE_ROLE_KEY'); // Server-only, never from VITE_
const databaseUrl = getEnvVar('DATABASE_URL');

export const supabaseConfig = {
  url,
  anonKey,
  serviceRoleKey,
  databaseUrl,
  isConfigured: Boolean(
    url &&
    !url.includes('placeholder-project') &&
    anonKey &&
    anonKey !== 'placeholder-anon-key'
  ),
};
