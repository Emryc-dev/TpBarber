import { prisma } from '../db/prisma';

export interface FulfillmentAccounting {
  saspayPaymentId?: string;
  chargedAmount?: string;
  netAmount?: string;
  currency?: string;
}

/**
 * Idempotently fulfills a paid order strictly ONCE using a PostgreSQL transaction.
 * Safe to call from both the SasPay webhook and the /verify polling endpoint.
 */
export async function fulfillOrderIdempotently(
  orderId: string,
  accounting: FulfillmentAccounting = {}
) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      throw new Error(`Order ${orderId} not found`);
    }

    // Already fulfilled — idempotent no-op
    if (order.fulfilledAt !== null) {
      return order;
    }

    const nextFulfillmentStatus =
      order.deliveryMethod === 'pickup' ? 'Ready at Salon' : 'Out for Delivery';

    // Conditional update acts as an atomic database lock against concurrent webhooks/verify calls
    const lockResult = await tx.order.updateMany({
      where: {
        id: orderId,
        fulfilledAt: null,
      },
      data: {
        paymentStatus: 'SUCCESS',
        status: nextFulfillmentStatus,
        fulfilledAt: new Date(),
        ...(accounting.saspayPaymentId
          ? { saspayPaymentId: accounting.saspayPaymentId }
          : {}),
        ...(accounting.chargedAmount
          ? { chargedAmount: accounting.chargedAmount }
          : {}),
        ...(accounting.netAmount ? { netAmount: accounting.netAmount } : {}),
        ...(accounting.currency ? { currency: accounting.currency } : {}),
      },
    });

    if (lockResult.count === 0) {
      // Another concurrent transaction fulfilled it first
      return tx.order.findUniqueOrThrow({
        where: { id: orderId },
        include: { items: true },
      });
    }

    // 1. Decrement product stock & active promo stock
    for (const item of order.items) {
      if (item.productId) {
        const prod = await tx.product.findUnique({
          where: { id: item.productId },
        });
        if (prod) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: Math.max(0, prod.stock - item.quantity) },
          });
        }
      }
      if (item.promoId) {
        const promo = await tx.promotion.findUnique({
          where: { id: item.promoId },
        });
        if (promo) {
          await tx.promotion.update({
            where: { id: item.promoId },
            data: {
              promoStockRemaining: Math.max(
                0,
                promo.promoStockRemaining - item.quantity
              ),
            },
          });
        }
      }
    }

    // 2. Apply loyalty points (deduct redeemed + credit earned)
    if (order.userId) {
      const user = await tx.user.findUnique({
        where: { id: order.userId },
      });

      if (user) {
        const todayISO = new Date().toISOString().slice(0, 10);
        const nextPoints = Math.max(
          0,
          user.points - order.redeemedPoints + order.earnedPoints
        );

        await tx.user.update({
          where: { id: user.id },
          data: { points: nextPoints },
        });

        if (order.redeemedPoints > 0) {
          await tx.loyaltyTransaction.create({
            data: {
              userId: user.id,
              type: 'redeemed',
              points: order.redeemedPoints,
              label: `Store Discount · Order #${order.id}`,
              referenceId: order.id,
              dateISO: todayISO,
            },
          });
        }

        if (order.earnedPoints > 0) {
          await tx.loyaltyTransaction.create({
            data: {
              userId: user.id,
              type: 'earned',
              points: order.earnedPoints,
              label: `Store Purchase · Order #${order.id}`,
              referenceId: order.id,
              dateISO: todayISO,
            },
          });
        }
      }
    }

    return tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { items: true },
    });
  });
}
