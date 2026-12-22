import crypto from 'node:crypto';
import { env } from '../config/env';

export class SasPayError extends Error {
  status: number;
  code?: string;
  details?: unknown;

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = 'SasPayError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface SasPayCheckoutSessionRequest {
  amount: string; // Decimal string e.g. "5500.00"
  currency: string;
  description?: string;
  country?: string;
  customer_email: string;
  customer_name: string;
  customer_phone?: string;
  return_url?: string;
  metadata?: Record<string, unknown>;
  fee_charge_mode?: 'ADD_ON' | 'DEDUCTED';
  expires_at?: string;
}

export interface SasPayCheckoutSessionResponse {
  id: string;
  slug?: string;
  checkout_url: string;
  status?: string;
  payment_id?: string;
  amount?: string;
  currency?: string;
  [key: string]: unknown;
}

export interface SasPayPaymentVerifyResponse {
  id?: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | string;
  amount?: string;
  charged?: string;
  net_amount?: string;
  currency?: string;
  [key: string]: unknown;
}

export interface SasPayCheckoutStatusResponse {
  id?: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'PAID' | 'EXPIRED' | string;
  payment_id?: string;
  payment?: {
    id?: string;
    status?: string;
    charged?: string;
    net_amount?: string;
    currency?: string;
  };
  charged?: string;
  net_amount?: string;
  currency?: string;
  [key: string]: unknown;
}

export interface SasPayPayoutInitializeRequest {
  amount: string; // Decimal string e.g. "25000.00"
  currency: string;
  country: string;
  method: string;
  recipient: {
    msisdn: string;
    name?: string;
  };
  customer: {
    email: string;
    first_name: string;
    last_name: string;
    phone: string;
  };
  description?: string;
  metadata?: Record<string, unknown>;
  fee_charge_mode?: 'ADD_ON' | 'DEDUCTED';
}

export interface SasPayPayoutResponse {
  id: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | string;
  amount?: string;
  charged?: string;
  net_amount?: string;
  currency?: string;
  [key: string]: unknown;
}

function assertSasPayConfigured(): void {
  if (!env.saspayApiKey) {
    throw new SasPayError(
      'SasPay API key is not configured on the server (SASPAY_API_KEY).',
      503,
      'saspay_not_configured'
    );
  }
}

async function saspayFetch<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST';
    body?: Record<string, unknown>;
    idempotencyKey?: string;
    authenticated?: boolean;
  } = {}
): Promise<T> {
  const authenticated = options.authenticated ?? true;
  if (authenticated) {
    assertSasPayConfigured();
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (authenticated) {
    headers['Authorization'] = `Bearer ${env.saspayApiKey}`;
  }
  if (options.body) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.idempotencyKey) {
    headers['Idempotency-Key'] = options.idempotencyKey;
  }

  const res = await fetch(`${env.saspayBaseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const text = await res.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    parsed = { raw: text };
  }

  if (!res.ok) {
    const errObj =
      typeof parsed.error === 'object' && parsed.error !== null
        ? (parsed.error as { message?: string; detail?: string; code?: string })
        : undefined;
    const message =
      errObj?.message ||
      errObj?.detail ||
      (typeof parsed.detail === 'string' ? parsed.detail : undefined) ||
      `SasPay request failed with HTTP ${res.status}`;

    // Explicit error classification per SasPay spec
    switch (res.status) {
      case 401:
        throw new SasPayError(
          `SasPay authentication failed (401): ${message}`,
          401,
          errObj?.code ?? 'unauthorized',
          parsed
        );
      case 403:
        throw new SasPayError(message, 403, errObj?.code ?? 'forbidden', parsed);
      case 404:
        throw new SasPayError('SasPay resource not found.', 404, errObj?.code ?? 'not_found', parsed);
      case 409:
        throw new SasPayError('SasPay idempotency or state conflict.', 409, errObj?.code ?? 'conflict', parsed);
      case 410:
        throw new SasPayError('SasPay checkout session has expired.', 410, errObj?.code ?? 'expired', parsed);
      case 422:
        throw new SasPayError(message, 422, errObj?.code ?? 'unprocessable', parsed);
      case 429:
        throw new SasPayError('SasPay rate limit reached. Please retry shortly.', 429, errObj?.code ?? 'rate_limited', parsed);
      default:
        throw new SasPayError(message, res.status, errObj?.code, parsed);
    }
  }

  // Unwrap standard SasPay envelope {"success": true, "data": {...}, "code": 200} if present
  if (parsed && typeof parsed === 'object' && 'data' in parsed && parsed.data !== undefined) {
    return parsed.data as T;
  }
  return parsed as T;
}

/**
 * Creates a SasPay Hosted Checkout Session (POST /checkout-sessions/).
 * Amounts MUST be decimal strings (e.g. "5500.00").
 */
export async function createCheckoutSession(
  payload: SasPayCheckoutSessionRequest
): Promise<SasPayCheckoutSessionResponse> {
  return saspayFetch<SasPayCheckoutSessionResponse>('/checkout-sessions/', {
    method: 'POST',
    body: payload as unknown as Record<string, unknown>,
  });
}

/**
 * Checks status of a Hosted Checkout Session (GET /checkout-sessions/{id}/status/).
 */
export async function getCheckoutSessionStatus(
  sessionId: string
): Promise<SasPayCheckoutStatusResponse> {
  return saspayFetch<SasPayCheckoutStatusResponse>(
    `/checkout-sessions/${encodeURIComponent(sessionId)}/status/`,
    { method: 'GET' }
  );
}

/**
 * Cancels a Hosted Checkout Session (POST /checkout-sessions/{id}/cancel/).
 */
export async function cancelCheckoutSession(sessionId: string): Promise<unknown> {
  return saspayFetch(`/checkout-sessions/${encodeURIComponent(sessionId)}/cancel/`, {
    method: 'POST',
  });
}

/**
 * Verifies a payment directly (GET /payments/{payment_id}/verify/).
 * Only status === 'SUCCESS' authorizes order fulfillment.
 */
export async function verifyPayment(
  paymentId: string
): Promise<SasPayPaymentVerifyResponse> {
  return saspayFetch<SasPayPaymentVerifyResponse>(
    `/payments/${encodeURIComponent(paymentId)}/verify/`,
    { method: 'GET' }
  );
}

/**
 * Initializes a payout to a mobile money recipient (POST /payouts/initialize/).
 * ALWAYS requires a unique Idempotency-Key per withdrawal intent.
 * Requires the server's public IP to be whitelisted in app.saspay.me (otherwise 403 ip_not_whitelisted).
 */
export async function initializePayout(
  payload: SasPayPayoutInitializeRequest,
  idempotencyKey: string
): Promise<SasPayPayoutResponse> {
  if (!idempotencyKey || idempotencyKey.trim().length < 8) {
    throw new SasPayError(
      'An Idempotency-Key is mandatory for SasPay payouts.',
      400,
      'missing_idempotency_key'
    );
  }
  return saspayFetch<SasPayPayoutResponse>('/payouts/initialize/', {
    method: 'POST',
    body: payload as unknown as Record<string, unknown>,
    idempotencyKey,
  });
}

/**
 * Verifies the live status of a payout (GET /payouts/{payout_id}/verify/).
 */
export async function verifyPayout(
  payoutId: string
): Promise<SasPayPayoutResponse> {
  return saspayFetch<SasPayPayoutResponse>(
    `/payouts/${encodeURIComponent(payoutId)}/verify/`,
    { method: 'GET' }
  );
}

/**
 * Configuration verification helper using GET /countries/ (public) and GET /pricing/my-rates/ (authenticated).
 */
export async function checkSasPayConfiguration(): Promise<{
  configured: boolean;
  mode: 'sandbox' | 'live' | 'unconfigured';
  countriesReachable: boolean;
  ratesAuthenticated: boolean;
  error?: string;
}> {
  const mode = !env.saspayApiKey
    ? 'unconfigured'
    : env.saspayApiKey.startsWith('sk_live_')
    ? 'live'
    : 'sandbox';

  let countriesReachable = false;
  let ratesAuthenticated = false;
  let error: string | undefined;

  try {
    await saspayFetch('/countries/', { authenticated: false });
    countriesReachable = true;
  } catch (err) {
    error = err instanceof Error ? err.message : 'Unable to reach SasPay /countries/';
  }

  if (env.saspayApiKey) {
    try {
      await saspayFetch('/pricing/my-rates/', { authenticated: true });
      ratesAuthenticated = true;
    } catch (err) {
      error = err instanceof Error ? err.message : 'SasPay authentication check failed';
    }
  }

  return {
    configured: Boolean(env.saspayApiKey),
    mode,
    countriesReachable,
    ratesAuthenticated,
    error,
  };
}

/**
 * Verifies SasPay webhook signature on the RAW request body buffer.
 * 1. Rejects if X-Webhook-Timestamp deviates by more than 300 seconds.
 * 2. Computes HMAC-SHA256 of `${timestamp}.${rawBody}` with SASPAY_WEBHOOK_SECRET.
 * 3. Compares in constant time.
 */
export function verifySasPayWebhookSignature(
  rawBody: Buffer,
  signatureHeader: string | undefined,
  timestampHeader: string | undefined,
  secret: string = env.saspayWebhookSecret
): { valid: boolean; reason?: string } {
  if (!secret) {
    return { valid: false, reason: 'SASPAY_WEBHOOK_SECRET is not configured' };
  }
  if (!signatureHeader || !timestampHeader) {
    return { valid: false, reason: 'Missing X-Webhook-Signature or X-Webhook-Timestamp' };
  }

  const tsSeconds = Number(timestampHeader);
  if (!Number.isFinite(tsSeconds)) {
    return { valid: false, reason: 'Invalid X-Webhook-Timestamp' };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - tsSeconds) > 300) {
    return { valid: false, reason: 'Webhook timestamp outside 300s tolerance window' };
  }

  const signedPayload = Buffer.concat([
    Buffer.from(`${timestampHeader}.`, 'utf8'),
    rawBody,
  ]);
  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(signedPayload)
    .digest('hex');

  const actualBuf = Buffer.from(signatureHeader.trim().toLowerCase(), 'utf8');
  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  if (actualBuf.length !== expectedBuf.length) {
    return { valid: false, reason: 'Invalid webhook signature length' };
  }
  if (!crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return { valid: false, reason: 'Webhook signature mismatch' };
  }

  return { valid: true };
}
