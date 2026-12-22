import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { env } from '../config/env';
import {
  requireClientAuth,
  type ClientAuthedRequest,
} from '../middleware/auth';
import {
  applyPromotionsToProducts,
  calculateLoyaltyPointsFromAmount,
  calculateMaxRedeemablePoints,
  FCFA_PER_POINT,
  POINTS_STEP,
  toSasPayDecimalAmount,
} from '../utils/business';
import {
  cancelCheckoutSession,
  createCheckoutSession,
  getCheckoutSessionStatus,
  SasPayError,
  verifyPayment,
} from '../services/saspay';
import { fulfillOrderIdempotently } from '../services/orderFulfillment';

const router = Router();

const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(10),
      })
    )
    .min(1)
    .max(30),
  deliveryMethod: z.enum(['pickup', 'delivery']),
  redeemedPoints: z.number().int().min(0).default(0),
});

// Helper: Checks a single PENDING SasPay order against SasPay API and fulfills idempotently if paid
async function reconcileSasPayOrder(order: {
  id: string;
  paymentStatus: string;
  fulfilledAt: Date | null;
  saspaySessionId: string | null;
  saspayPaymentId: string | null;
  currency: string;
}) {
  if (order.paymentStatus === 'SUCCESS' && order.fulfilledAt) {
    const full = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
      include: { items: true },
    });
    return { status: 'SUCCESS' as const, order: full };
  }

  let verifiedStatus: 'PENDING' | 'SUCCESS' | 'FAILED' = 'PENDING';
  let paymentId = order.saspayPaymentId ?? undefined;
  let chargedAmount: string | undefined;
  let netAmount: string | undefined;
  let currency = order.currency;

  const isSuccessStatus = (s: unknown): boolean => {
    const u = String(s ?? '').toUpperCase();
    return u === 'SUCCESS' || u === 'PAID' || u === 'COMPLETED' || u === 'SUCCEEDED';
  };
  const isFailedStatus = (s: unknown): boolean => {
    const u = String(s ?? '').toUpperCase();
    return u === 'FAILED' || u === 'EXPIRED' || u === 'CANCELLED' || u === 'CANCELED';
  };

  if (order.saspaySessionId) {
    const sessionStatus = await getCheckoutSessionStatus(order.saspaySessionId);
    if (!env.isProd) {
      console.log(
        `[SasPay] Session ${order.saspaySessionId} status:`,
        JSON.stringify(sessionStatus)
      );
    }

    const extra = sessionStatus as Record<string, unknown>;
    const txObj =
      typeof extra.transaction === 'object' && extra.transaction !== null
        ? (extra.transaction as Record<string, unknown>)
        : undefined;

    paymentId =
      sessionStatus.payment_id ??
      sessionStatus.payment?.id ??
      (typeof extra.transaction_id === 'string' ? extra.transaction_id : undefined) ??
      (typeof txObj?.id === 'string' ? txObj.id : undefined) ??
      paymentId;

    chargedAmount =
      sessionStatus.charged ??
      sessionStatus.payment?.charged ??
      (typeof txObj?.charged === 'string' ? txObj.charged : undefined);
    netAmount =
      sessionStatus.net_amount ??
      sessionStatus.payment?.net_amount ??
      (typeof txObj?.net_amount === 'string' ? txObj.net_amount : undefined);
    currency =
      sessionStatus.currency ??
      sessionStatus.payment?.currency ??
      (typeof txObj?.currency === 'string' ? txObj.currency : undefined) ??
      currency;

    const rawSessionStatus = sessionStatus.status;
    const rawPaymentStatus =
      sessionStatus.payment?.status ?? txObj?.status;

    if (isFailedStatus(rawSessionStatus) || isFailedStatus(rawPaymentStatus)) {
      verifiedStatus = 'FAILED';
    } else if (
      isSuccessStatus(rawSessionStatus) ||
      isSuccessStatus(rawPaymentStatus)
    ) {
      if (paymentId) {
        try {
          const paymentCheck = await verifyPayment(paymentId);
          if (isSuccessStatus(paymentCheck.status)) {
            verifiedStatus = 'SUCCESS';
          } else if (isFailedStatus(paymentCheck.status)) {
            verifiedStatus = 'FAILED';
          }
          chargedAmount = paymentCheck.charged ?? chargedAmount;
          netAmount = paymentCheck.net_amount ?? netAmount;
          currency = paymentCheck.currency ?? currency;
        } catch (err) {
          // If session status is already COMPLETED/PAID/SUCCESS, trust it if verifyPayment returns 404
          if (err instanceof SasPayError && err.status === 404) {
            verifiedStatus = 'SUCCESS';
          } else {
            throw err;
          }
        }
      } else {
        verifiedStatus = 'SUCCESS';
      }
    }
  } else if (paymentId) {
    const paymentCheck = await verifyPayment(paymentId);
    if (isSuccessStatus(paymentCheck.status)) {
      verifiedStatus = 'SUCCESS';
    } else if (isFailedStatus(paymentCheck.status)) {
      verifiedStatus = 'FAILED';
    }
    chargedAmount = paymentCheck.charged;
    netAmount = paymentCheck.net_amount;
    currency = paymentCheck.currency ?? currency;
  }

  if (verifiedStatus === 'SUCCESS') {
    const fulfilled = await fulfillOrderIdempotently(order.id, {
      saspayPaymentId: paymentId,
      chargedAmount,
      netAmount,
      currency,
    });
    return { status: 'SUCCESS' as const, order: fulfilled };
  }

  if (verifiedStatus === 'FAILED') {
    const failed = await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: 'FAILED',
        status: 'Payment Failed',
        ...(paymentId ? { saspayPaymentId: paymentId } : {}),
      },
      include: { items: true },
    });
    return { status: 'FAILED' as const, order: failed };
  }

  const unchanged = await prisma.order.findUniqueOrThrow({
    where: { id: order.id },
    include: { items: true },
  });
  return { status: 'PENDING' as const, order: unchanged };
}

// Client: Get my orders (auto-reconciles recent PENDING SasPay orders)
router.get('/orders/me', requireClientAuth, async (req: ClientAuthedRequest, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.clientUser!.id },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });

    // Auto-reconcile up to 3 recent PENDING SasPay orders so client sees live status immediately
    const recentPending = orders
      .filter(
        (o) =>
          o.paymentStatus === 'PENDING' &&
          o.paymentProvider === 'saspay' &&
          Boolean(o.saspaySessionId || o.saspayPaymentId) &&
          Date.now() - o.createdAt.getTime() < 24 * 60 * 60 * 1000
      )
      .slice(0, 3);

    if (recentPending.length > 0 && env.saspayApiKey) {
      let changed = false;
      for (const pending of recentPending) {
        try {
          const result = await reconcileSasPayOrder(pending);
          if (result.status !== 'PENDING') {
            changed = true;
          }
        } catch (err) {
          console.warn(`[Orders] Auto-reconcile failed for ${pending.id}:`, err);
        }
      }
      if (changed) {
        const refreshed = await prisma.order.findMany({
          where: { userId: req.clientUser!.id },
          include: { items: true },
          orderBy: { createdAt: 'desc' },
        });
        res.json({ orders: refreshed });
        return;
      }
    }

    res.json({ orders });
  } catch (err) {
    console.error('[Orders] GET /orders/me error:', err);
    res.status(500).json({ error: 'Failed to load orders.' });
  }
});

// Client: Create a store order & SasPay Hosted Checkout Session
router.post(
  '/checkout/session',
  requireClientAuth,
  async (req: ClientAuthedRequest, res) => {
    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid cart checkout payload.', issues: parsed.error.issues });
      return;
    }

    const user = req.clientUser!;
    const { items, deliveryMethod, redeemedPoints } = parsed.data;

    try {
      const [dbProducts, promotions, settings, freshUser] = await Promise.all([
        prisma.product.findMany({ where: { active: true } }),
        prisma.promotion.findMany({ where: { active: true } }),
        prisma.studioSettings.findUnique({ where: { id: 'default' } }),
        prisma.user.findUniqueOrThrow({ where: { id: user.id } }),
      ]);

      const effectiveProducts = applyPromotionsToProducts(dbProducts, promotions);
      const productMap = new Map(effectiveProducts.map((p) => [p.id, p]));

      let subtotalFCFA = 0;
      const lineItems: Array<{
        productId: string;
        promoId: string | null;
        name: string;
        quantity: number;
        unitPriceFCFA: number;
      }> = [];

      for (const reqItem of items) {
        const product = productMap.get(reqItem.productId);
        if (!product) {
          res.status(400).json({ error: `Product not found: ${reqItem.productId}` });
          return;
        }
        if (product.stock < reqItem.quantity) {
          res.status(409).json({
            error: `Insufficient stock for ${product.name} (${product.stock} left).`,
          });
          return;
        }
        subtotalFCFA += product.priceFCFA * reqItem.quantity;
        lineItems.push({
          productId: product.id,
          promoId: product.activePromoId ?? null,
          name: product.name,
          quantity: reqItem.quantity,
          unitPriceFCFA: product.priceFCFA,
        });
      }

      const maxRedeemable = calculateMaxRedeemablePoints(
        subtotalFCFA,
        freshUser.points
      );
      const clampedRedeemedPoints = Math.max(
        0,
        Math.min(
          maxRedeemable,
          Math.floor(redeemedPoints / POINTS_STEP) * POINTS_STEP
        )
      );
      const discountFCFA = clampedRedeemedPoints * FCFA_PER_POINT;
      const deliveryFeeFCFA =
        deliveryMethod === 'delivery' ? settings?.deliveryFeeFCFA ?? 1500 : 0;
      const netItemsFCFA = Math.max(0, subtotalFCFA - discountFCFA);
      const finalFCFA = netItemsFCFA + deliveryFeeFCFA;
      const earnedPoints = calculateLoyaltyPointsFromAmount(netItemsFCFA);

      const orderId = `TP-${Date.now().toString().slice(-6)}`;
      const todayISO = new Date().toISOString().slice(0, 10);
      const idempotencyKey = crypto.randomUUID();

      // Create PENDING order in PostgreSQL first
      const pendingOrder = await prisma.order.create({
        data: {
          id: orderId,
          userId: freshUser.id,
          clientName: freshUser.name,
          clientEmail: freshUser.email,
          clientPhone: freshUser.phone || null,
          deliveryMethod,
          subtotalFCFA,
          deliveryFeeFCFA,
          discountFCFA,
          redeemedPoints: clampedRedeemedPoints,
          earnedPoints,
          finalFCFA,
          status: 'Pending Payment',
          paymentStatus: 'PENDING',
          paymentProvider: finalFCFA === 0 ? 'loyalty_points' : 'saspay',
          idempotencyKey,
          currency: env.saspayCurrency,
          createdAtISO: todayISO,
          items: {
            create: lineItems,
          },
        },
        include: { items: true },
      });

      // If 100% covered by loyalty points (0 FCFA due), fulfill immediately without SasPay
      if (finalFCFA === 0) {
        const fulfilled = await fulfillOrderIdempotently(pendingOrder.id, {
          chargedAmount: '0.00',
          netAmount: '0.00',
          currency: env.saspayCurrency,
        });
        const updatedUser = await prisma.user.findUnique({ where: { id: freshUser.id } });
        res.status(201).json({
          mode: 'points_only',
          order: fulfilled,
          points: updatedUser?.points ?? 0,
        });
        return;
      }

      // Create SasPay Hosted Checkout Session (POST /checkout-sessions/)
      const returnUrl = `${env.frontendUrl}/store?saspay_order=${encodeURIComponent(orderId)}`;
      const session = await createCheckoutSession({
        amount: toSasPayDecimalAmount(finalFCFA),
        currency: env.saspayCurrency,
        country: env.saspayCountry,
        description: `TP Barber Store · Order #${orderId}`,
        customer_email: freshUser.email,
        customer_name: freshUser.name,
        ...(freshUser.phone ? { customer_phone: freshUser.phone } : {}),
        return_url: returnUrl,
        metadata: {
          order_id: orderId,
          user_id: freshUser.id,
          delivery_method: deliveryMethod,
        },
      });

      const updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: {
          saspaySessionId: session.id,
          saspayCheckoutUrl: session.checkout_url,
          ...(session.payment_id ? { saspayPaymentId: session.payment_id } : {}),
        },
        include: { items: true },
      });

      res.status(201).json({
        mode: 'saspay_checkout',
        order: updatedOrder,
        checkoutUrl: session.checkout_url,
        sessionId: session.id,
      });
    } catch (err) {
      if (err instanceof SasPayError) {
        console.error('[SasPay] Checkout session error:', err.status, err.code, err.message);
        res.status(err.status >= 400 && err.status < 600 ? err.status : 502).json({
          error: err.message,
          code: err.code ?? 'saspay_error',
        });
        return;
      }
      console.error('[Orders] POST /checkout/session error:', err);
      res.status(500).json({ error: 'Unable to initiate checkout session.' });
    }
  }
);

// Client: Verify payment status directly against SasPay before fulfilling
router.get(
  '/orders/:id/verify',
  requireClientAuth,
  async (req: ClientAuthedRequest, res) => {
    try {
      const order = await prisma.order.findUnique({
        where: { id: req.params.id },
        include: { items: true },
      });

      if (!order || order.userId !== req.clientUser!.id) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }

      const result = await reconcileSasPayOrder(order);
      if (result.status === 'SUCCESS') {
        const freshUser = await prisma.user.findUnique({
          where: { id: req.clientUser!.id },
        });
        res.json({
          status: 'SUCCESS',
          order: result.order,
          points: freshUser?.points ?? req.clientUser!.points,
        });
        return;
      }

      res.json({ status: result.status, order: result.order });
    } catch (err) {
      if (err instanceof SasPayError) {
        res.status(err.status >= 400 && err.status < 600 ? err.status : 502).json({
          error: err.message,
          code: err.code,
        });
        return;
      }
      console.error('[Orders] GET /orders/:id/verify error:', err);
      res.status(500).json({ error: 'Failed to verify payment status.' });
    }
  }
);

// Client: Cancel a pending checkout session
router.post(
  '/orders/:id/cancel',
  requireClientAuth,
  async (req: ClientAuthedRequest, res) => {
    try {
      const order = await prisma.order.findUnique({
        where: { id: req.params.id },
      });
      if (!order || order.userId !== req.clientUser!.id) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      if (order.paymentStatus !== 'PENDING') {
        res.status(400).json({ error: 'Only pending orders can be cancelled.' });
        return;
      }

      if (order.saspaySessionId) {
        try {
          await cancelCheckoutSession(order.saspaySessionId);
        } catch (err) {
          console.warn('[SasPay] Cancel checkout session warning:', err);
        }
      }

      const updated = await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: 'FAILED',
          status: 'Payment Failed',
        },
      });
      res.json({ order: updated });
    } catch (err) {
      console.error('[Orders] POST /orders/:id/cancel error:', err);
      res.status(500).json({ error: 'Failed to cancel pending order.' });
    }
  }
);

export default router;
