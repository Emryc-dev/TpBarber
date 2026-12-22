import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabasePublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ??
  '';
const configuredAuthRedirect =
  (import.meta.env.VITE_AUTH_REDIRECT_URL as string | undefined)
    ?.trim()
    .replace(/\/+$/, '') ?? '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabasePublishableKey
);

/**
 * Resolves the redirect URL for Supabase email confirmation and Google OAuth.
 * Uses VITE_AUTH_REDIRECT_URL (e.g. your ngrok https://... URL) if configured,
 * otherwise falls back to window.location.origin.
 */
export function getAuthRedirectUrl(pathname = ''): string {
  const base =
    configuredAuthRedirect ||
    (typeof window !== 'undefined' ? window.location.origin : '');
  const cleanPath = pathname.startsWith('/') ? pathname : pathname ? `/${pathname}` : '';
  return `${base}${cleanPath}`;
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
