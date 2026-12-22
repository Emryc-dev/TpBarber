import crypto from 'node:crypto';

const IS_PROD = process.env.NODE_ENV === 'production';

function resolveSessionSecret(): string {
  const fromEnv = (process.env.ADMIN_SESSION_SECRET ?? '').trim();
  if (fromEnv.length >= 32) return fromEnv;
  if (IS_PROD) {
    throw new Error(
      'ADMIN_SESSION_SECRET must be set (>= 32 chars) in production.'
    );
  }
  return fromEnv.length >= 16
    ? fromEnv
    : crypto.randomBytes(32).toString('hex');
}

const DEFAULT_PORT = Number(process.env.PORT) || 4000;

export const env = {
  port: DEFAULT_PORT,
  isProd: IS_PROD,
  appUrl: (process.env.APP_URL || `http://localhost:${DEFAULT_PORT}`).replace(/\/+$/, ''),
  frontendUrl: (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  supabaseUrl: (process.env.SUPABASE_URL || '').trim(),
  // Prefer new Supabase Secret key (sb_secret_...) on backend; falls back to publishable key if provided
  supabaseKey: (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim(),
  adminSessionSecret: resolveSessionSecret(),
  adminEmail: (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase(),
  adminPasscode: (process.env.ADMIN_PASSCODE ?? '').trim(),
  adminSessionTtlMs: 1000 * 60 * 60 * 8, // 8 hours
  saspayApiKey: (process.env.SASPAY_API_KEY ?? '').trim(),
  saspayWebhookSecret: (process.env.SASPAY_WEBHOOK_SECRET ?? '').trim(),
  saspayCurrency: (process.env.SASPAY_CURRENCY || 'XAF').trim().toUpperCase(),
  saspayCountry: (process.env.SASPAY_COUNTRY || 'CM').trim().toUpperCase(),
  saspayBaseUrl: (
    process.env.SASPAY_BASE_URL ||
    ((process.env.SASPAY_API_KEY ?? '').trim().startsWith('sk_live_')
      ? 'https://api.saspay.me/api/v1'
      : 'https://sandbox-api.saspay.me/api/v1')
  ).replace(/\/+$/, ''),
};
