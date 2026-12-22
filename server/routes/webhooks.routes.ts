import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { prisma } from '../db/prisma';
import {
  verifyPayment,
  verifySasPayWebhookSignature,
} from '../services/saspay';
import { fulfillOrderIdempotently } from '../services/orderFulfillment';

const router = Router();

/**
 * SasPay Webhook receiver.
 * MUST be mounted with `express.raw({ type: 'application/json' })` BEFORE `express.json()`
 * so `req.body` is the exact raw Buffer for HMAC-SHA256 signature verification.
 */
router.post('/saspay', async (req: Request, res: Response) => {
  const rawBody = Buffer.isBuffer(req.body)
    ? req.body
    : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {}), 'utf8');

  const signature = req.header('X-Webhook-Signature');
  const timestamp = req.header('X-Webhook-Timestamp');
  const eventHeader = req.header('X-Webhook-Event');

  const check = verifySasPayWebhookSignature(rawBody, signature, timestamp);
  if (!check.valid) {
    console.warn('[SasPay Webhook] Rejected:', check.reason);
    res.status(401).json({ error: check.reason ?? 'Invalid webhook signature' });
    return;
  }

  let parsed: { event?: string; data?: Record<string, unknown> };
  try {
    parsed = JSON.parse(rawBody.toString('utf8')) as {
      event?: string;
      data?: Record<string, unknown>;
    };
  } catch {
    res.status(400).json({ error: 'Invalid JSON webhook body' });
    return;
  }

  const eventType = String(parsed.event ?? eventHeader ?? 'unknown');
  const data = parsed.data ?? {};
  const paymentId =
    typeof data.id === 'string'
      ? data.id
      : typeof data.payment_id === 'string'
      ? data.payment_id
      : undefined;

  // Idempotency key for the webhook delivery
  const payloadHash = crypto
    .createHash('sha256')
    .update(rawBody)
    .digest('hex')
    .slice(0, 24);
  const eventKey = `${eventType}:${paymentId ?? 'none'}:${timestamp ?? '0'}:${payloadHash}`;

  // Handle webhook.test immediately
  if (eventType === 'webhook.test') {
    res.status(200).json({ received: true, event: 'webhook.test' });
    return;
  }

  // Respond 200 quickly after recording idempotency, then process asynchronously
  try {
    const existing = await prisma.sasPayWebhookEvent.findUnique({
      where: { eventKey },
    });
    if (existing) {
      res.status(200).json({ received: true, duplicate: true });
      return;
    }

    await prisma.sasPayWebhookEvent.create({
      data: {
        eventKey,
        eventType,
        paymentId: paymentId ?? null,
        payload: parsed as object,
      },
    });
  } catch (err) {
    console.error('[SasPay Webhook] Failed to record event:', err);
  }

  // Acknowledge receipt immediately (2xx)
  res.status(200).json({ received: true });

  // Background idempotent processing
  void processSasPayEvent(eventType, data, paymentId).catch((err) => {
    console.error('[SasPay Webhook] Background processing error:', err);
  });
});

async function processSasPayEvent(
  eventType: string,
  data: Record<string, unknown>,
  paymentId?: string
): Promise<void> {
  const metadata =
    typeof data.metadata === 'object' && data.metadata !== null
      ? (data.metadata as Record<string, unknown>)
      : undefined;
  const orderIdFromMeta =
    typeof metadata?.order_id === 'string' ? metadata.order_id : undefined;
  const sessionId =
    typeof data.checkout_session_id === 'string'
      ? data.checkout_session_id
      : typeof data.session_id === 'string'
      ? data.session_id
      : undefined;

  const order = orderIdFromMeta
    ? await prisma.order.findUnique({ where: { id: orderIdFromMeta } })
    : sessionId
    ? await prisma.order.findUnique({ where: { saspaySessionId: sessionId } })
    : paymentId
    ? await prisma.order.findUnique({ where: { saspayPaymentId: paymentId } })
    : null;

  if (!order) {
    console.warn('[SasPay Webhook] No matching order for event:', eventType, {
      orderIdFromMeta,
      sessionId,
      paymentId,
    });
    return;
  }

  if (eventType === 'transaction.success') {
    let chargedAmount =
      typeof data.charged === 'string' ? data.charged : undefined;
    let netAmount =
      typeof data.net_amount === 'string' ? data.net_amount : undefined;
    let currency =
      typeof data.currency === 'string' ? data.currency : order.currency;

    // Cross-check with GET /payments/{payment_id}/verify/ if paymentId is present
    if (paymentId) {
      try {
        const verified = await verifyPayment(paymentId);
        if (String(verified.status).toUpperCase() !== 'SUCCESS') {
          console.warn(
            `[SasPay Webhook] Verify returned ${verified.status} for ${paymentId}, skipping fulfillment.`
          );
          return;
        }
        chargedAmount = verified.charged ?? chargedAmount;
        netAmount = verified.net_amount ?? netAmount;
        currency = verified.currency ?? currency;
      } catch (err) {
        console.error('[SasPay Webhook] Verify fallback error:', err);
      }
    }

    await fulfillOrderIdempotently(order.id, {
      saspayPaymentId: paymentId,
      chargedAmount,
      netAmount,
      currency,
    });
    return;
  }

  if (eventType === 'transaction.failed' || eventType === 'transaction.cancelled') {
    if (order.fulfilledAt === null) {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: 'FAILED',
          status: 'Payment Failed',
          ...(paymentId ? { saspayPaymentId: paymentId } : {}),
        },
      });
    }
  }
}

export default router;
