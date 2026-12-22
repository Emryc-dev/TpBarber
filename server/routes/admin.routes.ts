import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { env } from '../config/env';
import {
  requireAdminAuth,
  verifyAdminOrigin,
  type AdminAuthedRequest,
} from '../middleware/auth';
import {
  calculateLoyaltyPointsFromAmount,
  slugifyProductName,
  toSasPayDecimalAmount,
} from '../utils/business';
import { hashPassword, safeEqualStrings } from '../utils/crypto';
import { recordAdminAuditLog } from '../services/audit';
import {
  checkSasPayConfiguration,
  initializePayout,
  SasPayError,
  verifyPayout,
} from '../services/saspay';

const router = Router();

router.use(verifyAdminOrigin);
router.use(requireAdminAuth);

const createAppointmentSchema = z.object({
  clientName: z.string().trim().min(2).max(90),
  clientPhone: z.string().trim().max(30).optional().default('+237 6 94 28 11 40'),
  barber: z.string().trim().min(2).max(60).default('Thierry P.'),
  serviceName: z.string().trim().min(2).max(160),
  dateISO: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().regex(/^\d{2}:\d{2}$/),
  totalFCFA: z.number().int().min(500).max(500000),
  durationMin: z.number().int().min(15).max(180).default(45),
});

const patchAppointmentSchema = z.object({
  status: z.enum(['upcoming', 'completed', 'cancelled']),
});

const patchOrderSchema = z.object({
  status: z.enum([
    'Pending Payment',
    'Ready at Salon',
    'Out for Delivery',
    'Completed',
    'Returned',
    'Payment Failed',
  ]),
});

const productCategories = [
  'Beard Care',
  'Hair Styling',
  'Shampoos & Wash',
  'Tools & Kits',
] as const;

const createProductSchema = z.object({
  name: z.string().trim().min(2).max(100),
  category: z.enum(productCategories),
  volume: z.string().trim().min(1).max(40).default('100 ml'),
  priceFCFA: z.number().int().min(500).max(500000),
  points: z.number().int().min(0).max(50000).optional(),
  stock: z.number().int().min(0).max(1000),
  shortDesc: z.string().trim().max(500).optional(),
  ingredients: z.array(z.string().trim().min(1)).optional(),
  barberTip: z.string().trim().max(500).optional(),
  image: z.string().trim().optional(),
  bestseller: z.boolean().optional(),
});

const updateProductSchema = createProductSchema.partial().extend({
  promo: z.boolean().optional(),
});

const createPromotionSchema = z.object({
  title: z.string().trim().min(2).max(120),
  targetType: z.enum(['product', 'global']),
  productId: z.string().trim().optional(),
  discountPercent: z.number().int().min(1).max(85),
  promoStockLimit: z.number().int().min(1).max(10000),
  durationHours: z.union([z.literal(24), z.literal(48), z.literal(168)]),
  active: z.boolean().default(true),
});

const adjustPointsSchema = z.object({
  delta: z.number().int().min(-5000).max(5000).refine((n) => n !== 0),
  reason: z.string().trim().max(160).optional(),
});

const updateSettingsSchema = z.object({
  hours: z.string().trim().min(4).max(60).optional(),
  deliveryFeeFCFA: z.number().int().min(0).max(25000).optional(),
  allowWalkIns: z.boolean().optional(),
  phone: z.string().trim().min(6).max(30).optional(),
  maxAppointmentsPerDay: z.number().int().min(1).max(40).optional(),
  defaultTimeSlots: z
    .array(z.string().regex(/^\d{2}:\d{2}$/))
    .min(1)
    .max(24)
    .optional(),
});

const updateDayScheduleSchema = z.object({
  isBlocked: z.boolean().optional(),
  blockedSlots: z.array(z.string().regex(/^\d{2}:\d{2}$/)).max(24).optional(),
  customSlots: z.array(z.string().regex(/^\d{2}:\d{2}$/)).max(24).optional(),
  maxAppointments: z.number().int().min(1).max(40).nullable().optional(),
  note: z.string().trim().max(160).nullable().optional(),
});

const createPayoutSchema = z.object({
  amountFCFA: z.number().int().min(100).max(5000000),
  method: z.string().trim().min(2).max(40),
  recipientName: z.string().trim().min(2).max(90),
  recipientPhone: z.string().trim().min(8).max(24),
  description: z.string().trim().max(160).optional(),
  adminPassword: z.string().min(1).max(128),
});

// ── Overview ──────────────────────────────────────────────────────────────────
router.get('/overview', async (_req, res) => {
  try {
    const [appointments, orders, products, promotions, users, settings, daySchedules] =
      await Promise.all([
        prisma.appointment.findMany({ orderBy: { createdAt: 'desc' } }),
        prisma.order.findMany({
          include: { items: true },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.product.findMany({
          where: { active: true },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.promotion.findMany({ orderBy: { createdAt: 'desc' } }),
        prisma.user.findMany({
          include: {
            appointments: { where: { status: 'completed' }, select: { totalFCFA: true, dateISO: true } },
            orders: { where: { paymentStatus: 'SUCCESS' }, select: { finalFCFA: true } },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.studioSettings.findUnique({ where: { id: 'default' } }),
        prisma.daySchedule.findMany({ orderBy: { dateISO: 'asc' } }),
      ]);

    const mappedAppointments = appointments.map((a) => ({
      id: a.id,
      clientName: a.clientName,
      clientPhone: a.clientPhone,
      barber: a.barber,
      serviceName: a.serviceNames.join(' + '),
      dateISO: a.dateISO,
      timeSlot: a.timeSlot,
      durationMin: a.durationMin,
      totalFCFA: a.totalFCFA,
      pointsEarned: a.pointsEarned,
      status: a.status as 'upcoming' | 'completed' | 'cancelled',
    }));

    const mappedOrders = orders.map((o) => ({
      id: o.id,
      clientName: o.clientName,
      itemsSummary: o.items.map((i) => `${i.name} × ${i.quantity}`).join(', '),
      itemCount: o.items.reduce((sum, i) => sum + i.quantity, 0),
      deliveryMethod: o.deliveryMethod as 'pickup' | 'delivery',
      totalFCFA: o.finalFCFA,
      status: o.status,
      paymentStatus: o.paymentStatus,
      chargedAmount: o.chargedAmount,
      netAmount: o.netAmount,
      createdAtISO: o.createdAtISO,
    }));

    const mappedCustomers = users.map((u) => {
      const visits = u.appointments.length;
      const apptSpent = u.appointments.reduce((s, a) => s + a.totalFCFA, 0);
      const orderSpent = u.orders.reduce((s, o) => s + o.finalFCFA, 0);
      const lastVisitISO =
        u.appointments
          .map((a) => a.dateISO)
          .sort()
          .pop() ?? u.createdAt.toISOString().slice(0, 10);

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone || '—',
        visits,
        totalSpentFCFA: apptSpent + orderSpent,
        points: u.points,
        memberSince: u.memberSince,
        lastVisitISO,
      };
    });

    res.json({
      appointments: mappedAppointments,
      orders: mappedOrders,
      products: products.map((p) => ({
        ...p,
        promo: false,
      })),
      promotions,
      customers: mappedCustomers,
      daySchedules,
      settings: settings ?? {
        studioName: 'TP Barber · Douala',
        district: 'Denver Plaza Hotel, Bonamoussadi — Douala, Cameroon',
        hours: 'Tue–Sat · 09:00–20:00',
        phone: '+237 6 94 28 11 40',
        deliveryFeeFCFA: 1500,
        loyaltyPointsRateLabel: '10 PTS = 100 FCFA Store Credit',
        allowWalkIns: true,
        maxAppointmentsPerDay: 8,
        defaultTimeSlots: [
          '09:00',
          '10:00',
          '11:00',
          '12:30',
          '14:00',
          '15:30',
          '17:00',
          '18:30',
        ],
      },
    });
  } catch (err) {
    console.error('[Admin] GET /overview error:', err);
    res.status(500).json({ error: 'Failed to load studio operations overview.' });
  }
});

// ── Appointments ──────────────────────────────────────────────────────────────
router.post('/appointments', async (req: AdminAuthedRequest, res) => {
  const parsed = createAppointmentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid appointment details.' });
    return;
  }

  const d = parsed.data;
  const todayISO = new Date().toISOString().slice(0, 10);
  const id = `APT-${Date.now().toString().slice(-6)}`;

  try {
    const created = await prisma.appointment.create({
      data: {
        id,
        clientName: d.clientName,
        clientPhone: d.clientPhone || '+237 6 94 28 11 40',
        barber: d.barber,
        serviceIds: [],
        serviceNames: [d.serviceName],
        dateISO: d.dateISO,
        timeSlot: d.timeSlot,
        durationMin: d.durationMin,
        totalFCFA: d.totalFCFA,
        pointsEarned: calculateLoyaltyPointsFromAmount(d.totalFCFA),
        pointsAwarded: false,
        status: 'upcoming',
        reviewed: false,
        createdAtISO: todayISO,
      },
    });

    await recordAdminAuditLog({
      adminId: req.adminSession?.adminId,
      adminEmail: req.adminSession!.sub,
      action: 'appointment.create',
      targetType: 'Appointment',
      targetId: created.id,
      details: { clientName: created.clientName, dateISO: created.dateISO, timeSlot: created.timeSlot },
      ipAddress: req.ip ?? null,
    });

    res.status(201).json({
      appointment: {
        id: created.id,
        clientName: created.clientName,
        clientPhone: created.clientPhone,
        barber: created.barber,
        serviceName: created.serviceNames.join(' + '),
        dateISO: created.dateISO,
        timeSlot: created.timeSlot,
        durationMin: created.durationMin,
        totalFCFA: created.totalFCFA,
        pointsEarned: created.pointsEarned,
        status: created.status,
      },
    });
  } catch (err) {
    console.error('[Admin] POST /appointments error:', err);
    res.status(500).json({ error: 'Failed to create appointment.' });
  }
});

router.patch('/appointments/:id', async (req: AdminAuthedRequest, res) => {
  const parsed = patchAppointmentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid appointment status.' });
    return;
  }

  const { status } = parsed.data;
  const { id } = req.params;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const target = await tx.appointment.findUnique({ where: { id } });
      if (!target) return null;

      const shouldAwardPoints =
        status === 'completed' && !target.pointsAwarded && target.userId !== null;

      const updated = await tx.appointment.update({
        where: { id },
        data: {
          status,
          ...(shouldAwardPoints ? { pointsAwarded: true } : {}),
        },
      });

      let updatedCustomer = undefined;

      if (shouldAwardPoints && target.userId) {
        const user = await tx.user.update({
          where: { id: target.userId },
          data: { points: { increment: target.pointsEarned } },
        });

        await tx.loyaltyTransaction.create({
          data: {
            userId: user.id,
            type: 'earned',
            points: target.pointsEarned,
            label: `Completed: ${target.serviceNames.join(' + ')}`,
            referenceId: target.id,
            dateISO: new Date().toISOString().slice(0, 10),
          },
        });

        const [completedAppts, paidOrders] = await Promise.all([
          tx.appointment.findMany({
            where: { userId: user.id, status: 'completed' },
            select: { totalFCFA: true, dateISO: true },
          }),
          tx.order.findMany({
            where: { userId: user.id, paymentStatus: 'SUCCESS' },
            select: { finalFCFA: true },
          }),
        ]);

        updatedCustomer = {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone || '—',
          visits: completedAppts.length,
          totalSpentFCFA:
            completedAppts.reduce((s, a) => s + a.totalFCFA, 0) +
            paidOrders.reduce((s, o) => s + o.finalFCFA, 0),
          points: user.points,
          memberSince: user.memberSince,
          lastVisitISO: target.dateISO,
        };
      }

      return { updated, updatedCustomer };
    });

    if (!result) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }

    await recordAdminAuditLog({
      adminId: req.adminSession?.adminId,
      adminEmail: req.adminSession!.sub,
      action: 'appointment.status_update',
      targetType: 'Appointment',
      targetId: id,
      details: { status },
      ipAddress: req.ip ?? null,
    });

    res.json({
      appointment: {
        id: result.updated.id,
        clientName: result.updated.clientName,
        clientPhone: result.updated.clientPhone,
        barber: result.updated.barber,
        serviceName: result.updated.serviceNames.join(' + '),
        dateISO: result.updated.dateISO,
        timeSlot: result.updated.timeSlot,
        durationMin: result.updated.durationMin,
        totalFCFA: result.updated.totalFCFA,
        pointsEarned: result.updated.pointsEarned,
        status: result.updated.status,
      },
      customer: result.updatedCustomer,
    });
  } catch (err) {
    console.error('[Admin] PATCH /appointments/:id error:', err);
    res.status(500).json({ error: 'Failed to update appointment.' });
  }
});

// ── Orders ────────────────────────────────────────────────────────────────────
router.patch('/orders/:id', async (req: AdminAuthedRequest, res) => {
  const parsed = patchOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }

  try {
    const updated = await prisma.order.update({
      where: { id: req.params.id },
      data: { status: parsed.data.status },
      include: { items: true },
    });

    await recordAdminAuditLog({
      adminId: req.adminSession?.adminId,
      adminEmail: req.adminSession!.sub,
      action: 'order.status_update',
      targetType: 'Order',
      targetId: updated.id,
      details: { status: updated.status },
      ipAddress: req.ip ?? null,
    });

    res.json({
      order: {
        id: updated.id,
        clientName: updated.clientName,
        itemsSummary: updated.items.map((i) => `${i.name} × ${i.quantity}`).join(', '),
        itemCount: updated.items.reduce((s, i) => s + i.quantity, 0),
        deliveryMethod: updated.deliveryMethod,
        totalFCFA: updated.finalFCFA,
        status: updated.status,
        paymentStatus: updated.paymentStatus,
        createdAtISO: updated.createdAtISO,
      },
    });
  } catch (err) {
    console.error('[Admin] PATCH /orders/:id error:', err);
    res.status(404).json({ error: 'Order not found.' });
  }
});

// ── Products CRUD ─────────────────────────────────────────────────────────────
router.post('/products', async (req: AdminAuthedRequest, res) => {
  const parsed = createProductSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product payload.', issues: parsed.error.issues });
    return;
  }

  const d = parsed.data;
  try {
    const existing = await prisma.product.findMany({ select: { id: true } });
    const slug = slugifyProductName(d.name, existing.map((e) => e.id));
    const cleanImage = d.image?.trim() || null;

    const created = await prisma.product.create({
      data: {
        id: slug,
        name: d.name,
        category: d.category,
        volume: d.volume || '100 ml',
        priceFCFA: d.priceFCFA,
        points: d.points ?? calculateLoyaltyPointsFromAmount(d.priceFCFA),
        stock: d.stock,
        bestseller: d.bestseller ?? false,
        tag: d.bestseller ? 'BESTSELLER' : null,
        shortDesc:
          d.shortDesc ||
          'Formule artisanale TP Barber élaborée pour le soin quotidien à Douala.',
        ingredients:
          d.ingredients && d.ingredients.length > 0
            ? d.ingredients
            : ['Extraits botaniques naturels', 'Huiles végétales pressées à froid'],
        barberTip:
          d.barberTip ||
          'Appliquez une petite quantité sur peau ou cheveux propres après votre rituel.',
        image: cleanImage,
        artworkVariant: cleanImage ? null : 'balm',
      },
    });

    await recordAdminAuditLog({
      adminId: req.adminSession?.adminId,
      adminEmail: req.adminSession!.sub,
      action: 'product.create',
      targetType: 'Product',
      targetId: created.id,
      details: { name: created.name, priceFCFA: created.priceFCFA, stock: created.stock },
      ipAddress: req.ip ?? null,
    });

    res.status(201).json({ product: created });
  } catch (err) {
    console.error('[Admin] POST /products error:', err);
    res.status(500).json({ error: 'Failed to create product.' });
  }
});

router.patch('/products/:id', async (req: AdminAuthedRequest, res) => {
  const parsed = updateProductSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product update payload.' });
    return;
  }

  const d = parsed.data;
  try {
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const nextImage =
      d.image !== undefined ? d.image.trim() || null : existing.image;

    const updated = await prisma.product.update({
      where: { id: existing.id },
      data: {
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.category !== undefined ? { category: d.category } : {}),
        ...(d.volume !== undefined ? { volume: d.volume } : {}),
        ...(d.priceFCFA !== undefined ? { priceFCFA: d.priceFCFA } : {}),
        ...(d.points !== undefined ? { points: d.points } : {}),
        ...(d.stock !== undefined ? { stock: d.stock } : {}),
        ...(d.shortDesc !== undefined ? { shortDesc: d.shortDesc } : {}),
        ...(d.ingredients !== undefined ? { ingredients: d.ingredients } : {}),
        ...(d.barberTip !== undefined ? { barberTip: d.barberTip } : {}),
        ...(d.bestseller !== undefined
          ? { bestseller: d.bestseller, tag: d.bestseller ? 'BESTSELLER' : null }
          : {}),
        image: nextImage,
        artworkVariant: nextImage ? null : existing.artworkVariant ?? 'balm',
      },
    });

    await recordAdminAuditLog({
      adminId: req.adminSession?.adminId,
      adminEmail: req.adminSession!.sub,
      action: 'product.update',
      targetType: 'Product',
      targetId: updated.id,
      details: d,
      ipAddress: req.ip ?? null,
    });

    res.json({ product: updated });
  } catch (err) {
    console.error('[Admin] PATCH /products/:id error:', err);
    res.status(500).json({ error: 'Failed to update product.' });
  }
});

router.delete('/products/:id', async (req: AdminAuthedRequest, res) => {
  try {
    const updated = await prisma.product.update({
      where: { id: req.params.id },
      data: { active: false },
    });

    await recordAdminAuditLog({
      adminId: req.adminSession?.adminId,
      adminEmail: req.adminSession!.sub,
      action: 'product.delete',
      targetType: 'Product',
      targetId: updated.id,
      details: { name: updated.name },
      ipAddress: req.ip ?? null,
    });

    res.json({ ok: true, id: updated.id });
  } catch (err) {
    console.error('[Admin] DELETE /products/:id error:', err);
    res.status(404).json({ error: 'Product not found.' });
  }
});

// ── Promotions CRUD ───────────────────────────────────────────────────────────
router.post('/promotions', async (req: AdminAuthedRequest, res) => {
  const parsed = createPromotionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid promotion payload.' });
    return;
  }

  const d = parsed.data;
  const now = Date.now();
  try {
    const created = await prisma.promotion.create({
      data: {
        title: d.title,
        targetType: d.targetType,
        productId: d.targetType === 'product' ? d.productId ?? null : null,
        discountPercent: d.discountPercent,
        promoStockLimit: d.promoStockLimit,
        promoStockRemaining: d.promoStockLimit,
        durationHours: d.durationHours,
        expiresAtISO: new Date(now + d.durationHours * 3600 * 1000).toISOString(),
        active: d.active,
        createdAtISO: new Date(now).toISOString().slice(0, 10),
      },
    });

    await recordAdminAuditLog({
      adminId: req.adminSession?.adminId,
      adminEmail: req.adminSession!.sub,
      action: 'promotion.create',
      targetType: 'Promotion',
      targetId: created.id,
      details: { title: created.title, discountPercent: created.discountPercent },
      ipAddress: req.ip ?? null,
    });

    res.status(201).json({ promotion: created });
  } catch (err) {
    console.error('[Admin] POST /promotions error:', err);
    res.status(500).json({ error: 'Failed to create promotion.' });
  }
});

router.patch('/promotions/:id/toggle', async (req: AdminAuthedRequest, res) => {
  try {
    const promo = await prisma.promotion.findUnique({ where: { id: req.params.id } });
    if (!promo) {
      res.status(404).json({ error: 'Promotion not found.' });
      return;
    }

    const nextActive = !promo.active;
    const expired = Date.parse(promo.expiresAtISO) <= Date.now();

    const updated = await prisma.promotion.update({
      where: { id: promo.id },
      data: {
        active: nextActive,
        expiresAtISO:
          nextActive && expired
            ? new Date(Date.now() + promo.durationHours * 3600 * 1000).toISOString()
            : promo.expiresAtISO,
        promoStockRemaining:
          nextActive && promo.promoStockRemaining <= 0
            ? promo.promoStockLimit
            : promo.promoStockRemaining,
      },
    });

    await recordAdminAuditLog({
      adminId: req.adminSession?.adminId,
      adminEmail: req.adminSession!.sub,
      action: 'promotion.toggle',
      targetType: 'Promotion',
      targetId: updated.id,
      details: { active: updated.active },
      ipAddress: req.ip ?? null,
    });

    res.json({ promotion: updated });
  } catch (err) {
    console.error('[Admin] PATCH /promotions/:id/toggle error:', err);
    res.status(500).json({ error: 'Failed to toggle promotion.' });
  }
});

router.delete('/promotions/:id', async (req: AdminAuthedRequest, res) => {
  try {
    await prisma.promotion.delete({ where: { id: req.params.id } });
    await recordAdminAuditLog({
      adminId: req.adminSession?.adminId,
      adminEmail: req.adminSession!.sub,
      action: 'promotion.delete',
      targetType: 'Promotion',
      targetId: req.params.id,
      ipAddress: req.ip ?? null,
    });
    res.json({ ok: true });
  } catch (err) {
    console.error('[Admin] DELETE /promotions/:id error:', err);
    res.status(404).json({ error: 'Promotion not found.' });
  }
});

// ── Customers Loyalty Adjustment ──────────────────────────────────────────────
router.post('/customers/:id/points', async (req: AdminAuthedRequest, res) => {
  const parsed = adjustPointsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Points adjustment must be between -5000 and 5000 (non-zero).' });
    return;
  }

  const { delta, reason } = parsed.data;
  try {
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }

    const nextPoints = Math.max(0, user.points + delta);
    const [updated] = await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { points: nextPoints },
      }),
      prisma.loyaltyTransaction.create({
        data: {
          userId: user.id,
          type: delta > 0 ? 'earned' : 'redeemed',
          points: Math.abs(delta),
          label: reason || (delta > 0 ? 'Studio Bonus Adjustment' : 'Studio Points Adjustment'),
          dateISO: new Date().toISOString().slice(0, 10),
        },
      }),
    ]);

    await recordAdminAuditLog({
      adminId: req.adminSession?.adminId,
      adminEmail: req.adminSession!.sub,
      action: 'customer.points_adjust',
      targetType: 'User',
      targetId: user.id,
      details: { previousPoints: user.points, delta, nextPoints },
      ipAddress: req.ip ?? null,
    });

    res.json({
      customer: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        phone: updated.phone || '—',
        points: updated.points,
        memberSince: updated.memberSince,
      },
    });
  } catch (err) {
    console.error('[Admin] POST /customers/:id/points error:', err);
    res.status(500).json({ error: 'Failed to adjust customer points.' });
  }
});

// ── Studio Settings ───────────────────────────────────────────────────────────
router.patch('/settings', async (req: AdminAuthedRequest, res) => {
  const parsed = updateSettingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid settings payload.' });
    return;
  }

  try {
    const settings = await prisma.studioSettings.upsert({
      where: { id: 'default' },
      update: parsed.data,
      create: {
        id: 'default',
        ...parsed.data,
      },
    });

    await recordAdminAuditLog({
      adminId: req.adminSession?.adminId,
      adminEmail: req.adminSession!.sub,
      action: 'settings.update',
      targetType: 'StudioSettings',
      targetId: 'default',
      details: parsed.data,
      ipAddress: req.ip ?? null,
    });

    res.json({ settings });
  } catch (err) {
    console.error('[Admin] PATCH /settings error:', err);
    res.status(500).json({ error: 'Failed to update settings.' });
  }
});

// ── Barber Day Schedule (Block dates / slots & per-day capacity) ──────────────
router.put('/schedule/:dateISO', async (req: AdminAuthedRequest, res) => {
  const { dateISO } = req.params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
    res.status(400).json({ error: 'Invalid date format (YYYY-MM-DD required).' });
    return;
  }

  const parsed = updateDayScheduleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid schedule payload.' });
    return;
  }

  const d = parsed.data;
  try {
    const schedule = await prisma.daySchedule.upsert({
      where: { dateISO },
      update: {
        ...(d.isBlocked !== undefined ? { isBlocked: d.isBlocked } : {}),
        ...(d.blockedSlots !== undefined
          ? { blockedSlots: Array.from(new Set(d.blockedSlots)).sort() }
          : {}),
        ...(d.customSlots !== undefined
          ? { customSlots: Array.from(new Set(d.customSlots)).sort() }
          : {}),
        ...(d.maxAppointments !== undefined
          ? { maxAppointments: d.maxAppointments }
          : {}),
        ...(d.note !== undefined ? { note: d.note } : {}),
      },
      create: {
        dateISO,
        isBlocked: d.isBlocked ?? false,
        blockedSlots: Array.from(new Set(d.blockedSlots ?? [])).sort(),
        customSlots: Array.from(new Set(d.customSlots ?? [])).sort(),
        maxAppointments: d.maxAppointments ?? null,
        note: d.note ?? null,
      },
    });

    await recordAdminAuditLog({
      adminId: req.adminSession?.adminId,
      adminEmail: req.adminSession!.sub,
      action: 'schedule.update',
      targetType: 'DaySchedule',
      targetId: dateISO,
      details: d,
      ipAddress: req.ip ?? null,
    });

    res.json({ schedule });
  } catch (err) {
    console.error('[Admin] PUT /schedule/:dateISO error:', err);
    res.status(500).json({ error: 'Failed to update day schedule.' });
  }
});

// ── Audit Logs & SasPay Health ────────────────────────────────────────────────
router.get('/audit-logs', async (_req, res) => {
  try {
    const logs = await prisma.adminAuditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ logs });
  } catch (err) {
    console.error('[Admin] GET /audit-logs error:', err);
    res.status(500).json({ error: 'Failed to load audit logs.' });
  }
});

router.get('/saspay/health', async (_req, res) => {
  const status = await checkSasPayConfiguration();
  res.json(status);
});

// ── Payouts / Retraits SasPay (Studio Director Only + Password Re-confirm) ───
async function computePayoutBalanceSummary() {
  const [paidOrders, payouts] = await Promise.all([
    prisma.order.findMany({
      where: { paymentStatus: 'SUCCESS' },
      select: { finalFCFA: true, netAmount: true },
    }),
    prisma.payout.findMany({
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const totalNetRevenueFCFA = paidOrders.reduce((sum, o) => {
    const net = o.netAmount ? Math.round(Number(o.netAmount)) : o.finalFCFA;
    return sum + (Number.isFinite(net) ? net : o.finalFCFA);
  }, 0);

  const totalWithdrawnFCFA = payouts
    .filter((p) => p.status === 'SUCCESS')
    .reduce((sum, p) => sum + p.amountFCFA, 0);

  const pendingWithdrawalsFCFA = payouts
    .filter((p) => p.status === 'PENDING')
    .reduce((sum, p) => sum + p.amountFCFA, 0);

  const availableBalanceFCFA = Math.max(
    0,
    totalNetRevenueFCFA - totalWithdrawnFCFA - pendingWithdrawalsFCFA
  );

  const saspayMode = !env.saspayApiKey
    ? 'unconfigured'
    : env.saspayApiKey.startsWith('sk_live_')
    ? 'live'
    : 'sandbox';

  return {
    payouts,
    summary: {
      totalNetRevenueFCFA,
      totalWithdrawnFCFA,
      pendingWithdrawalsFCFA,
      availableBalanceFCFA,
      currency: env.saspayCurrency,
      country: env.saspayCountry,
      saspayMode,
    },
  };
}

router.get('/payouts', async (_req, res) => {
  try {
    const data = await computePayoutBalanceSummary();
    res.json(data);
  } catch (err) {
    console.error('[Admin] GET /payouts error:', err);
    res.status(500).json({ error: 'Impossible de charger les retraits.' });
  }
});

router.post('/payouts', async (req: AdminAuthedRequest, res) => {
  if (req.adminSession?.role !== 'Studio Director') {
    res.status(403).json({
      error: 'Seul le Studio Director est autorisé à effectuer des retraits.',
    });
    return;
  }

  const parsed = createPayoutSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Informations de retrait invalides (montant, opérateur, téléphone et mot de passe requis).',
    });
    return;
  }

  const {
    amountFCFA,
    method,
    recipientName,
    recipientPhone,
    description,
    adminPassword,
  } = parsed.data;

  // 1. Re-verify admin password before moving money
  const admin = req.adminRecord;
  let passwordVerified = false;
  if (env.adminPasscode.length > 0 && safeEqualStrings(adminPassword, env.adminPasscode)) {
    passwordVerified = true;
  } else if (admin) {
    const candidateHash = hashPassword(adminPassword, admin.passwordSalt);
    if (safeEqualStrings(candidateHash, admin.passwordHash)) {
      passwordVerified = true;
    }
  }

  if (!passwordVerified) {
    await recordAdminAuditLog({
      adminId: req.adminSession?.adminId,
      adminEmail: req.adminSession!.sub,
      action: 'payout.password_failed',
      targetType: 'Payout',
      details: { amountFCFA, recipientPhone },
      ipAddress: req.ip ?? null,
    });
    res.status(401).json({ error: 'Mot de passe administrateur incorrect.' });
    return;
  }

  // 2. Create local Payout record with unique Idempotency-Key BEFORE calling SasPay
  const payoutId = `PAY-${Date.now().toString().slice(-6)}`;
  const idempotencyKey = crypto.randomUUID();
  const todayISO = new Date().toISOString().slice(0, 10);
  const cleanPhone = recipientPhone.replace(/\s+/g, '');
  const nameParts = recipientName.trim().split(/\s+/);
  const firstName = nameParts[0] || 'TP';
  const lastName = nameParts.slice(1).join(' ') || 'Barber';

  const payout = await prisma.payout.create({
    data: {
      id: payoutId,
      adminId: req.adminSession?.adminId ?? null,
      adminEmail: req.adminSession!.sub,
      amountFCFA,
      currency: env.saspayCurrency,
      country: env.saspayCountry,
      method,
      recipientName,
      recipientPhone: cleanPhone,
      description: description || `Retrait gains TP Barber #${payoutId}`,
      status: 'PENDING',
      idempotencyKey,
      createdAtISO: todayISO,
    },
  });

  try {
    const saspayRes = await initializePayout(
      {
        amount: toSasPayDecimalAmount(amountFCFA),
        currency: env.saspayCurrency,
        country: env.saspayCountry,
        method,
        recipient: {
          msisdn: cleanPhone,
          name: recipientName,
        },
        customer: {
          email: req.adminSession!.sub,
          first_name: firstName,
          last_name: lastName,
          phone: cleanPhone,
        },
        description: payout.description ?? undefined,
        metadata: {
          payout_id: payout.id,
          admin_email: req.adminSession!.sub,
        },
      },
      idempotencyKey
    );

    const normalizedStatus = String(saspayRes.status ?? 'PENDING').toUpperCase();
    const updated = await prisma.payout.update({
      where: { id: payout.id },
      data: {
        saspayPayoutId: saspayRes.id ?? null,
        status:
          normalizedStatus === 'SUCCESS' || normalizedStatus === 'FAILED'
            ? normalizedStatus
            : 'PENDING',
        chargedAmount: saspayRes.charged ?? null,
        netAmount: saspayRes.net_amount ?? null,
      },
    });

    await recordAdminAuditLog({
      adminId: req.adminSession?.adminId,
      adminEmail: req.adminSession!.sub,
      action: 'payout.initialize',
      targetType: 'Payout',
      targetId: updated.id,
      details: {
        amountFCFA,
        method,
        recipientPhone: cleanPhone,
        saspayPayoutId: updated.saspayPayoutId,
        status: updated.status,
      },
      ipAddress: req.ip ?? null,
    });

    const refreshed = await computePayoutBalanceSummary();
    res.status(201).json({ payout: updated, summary: refreshed.summary });
  } catch (err) {
    let errorMessage = 'Échec de la demande de retrait SasPay.';
    let statusCode = 502;

    if (err instanceof SasPayError) {
      statusCode = err.status >= 400 && err.status < 600 ? err.status : 502;
      if (err.status === 403 || err.code === 'ip_not_whitelisted') {
        errorMessage =
          'IP du serveur non whitelistée sur SasPay (403 ip_not_whitelisted). Ajoutez votre IP publique dans app.saspay.me → Développeur → Whitelist IP avant de tester un retrait.';
      } else if (err.code === 'insufficient_balance') {
        errorMessage = 'Solde insuffisant sur votre compte marchand SasPay (422).';
      } else if (err.code === 'currency_country_mismatch') {
        errorMessage =
          'Incompatibilité devise/pays sur le retrait (XAF ↔ CM requis, 422).';
      } else {
        errorMessage = err.message;
      }
    }

    await prisma.payout.update({
      where: { id: payout.id },
      data: {
        status: 'FAILED',
        failureReason: errorMessage,
      },
    });

    await recordAdminAuditLog({
      adminId: req.adminSession?.adminId,
      adminEmail: req.adminSession!.sub,
      action: 'payout.failed',
      targetType: 'Payout',
      targetId: payout.id,
      details: { amountFCFA, method, error: errorMessage },
      ipAddress: req.ip ?? null,
    });

    res.status(statusCode).json({ error: errorMessage });
  }
});

router.post('/payouts/:id/verify', async (req: AdminAuthedRequest, res) => {
  try {
    const payout = await prisma.payout.findUnique({ where: { id: req.params.id } });
    if (!payout) {
      res.status(404).json({ error: 'Retrait introuvable.' });
      return;
    }
    if (!payout.saspayPayoutId) {
      res.json({ payout });
      return;
    }

    const check = await verifyPayout(payout.saspayPayoutId);
    const nextStatus = String(check.status ?? payout.status).toUpperCase();
    const updated = await prisma.payout.update({
      where: { id: payout.id },
      data: {
        status:
          nextStatus === 'SUCCESS' || nextStatus === 'FAILED'
            ? nextStatus
            : 'PENDING',
        chargedAmount: check.charged ?? payout.chargedAmount,
        netAmount: check.net_amount ?? payout.netAmount,
      },
    });

    const refreshed = await computePayoutBalanceSummary();
    res.json({ payout: updated, summary: refreshed.summary });
  } catch (err) {
    if (err instanceof SasPayError) {
      res.status(err.status >= 400 && err.status < 600 ? err.status : 502).json({
        error: err.message,
      });
      return;
    }
    console.error('[Admin] POST /payouts/:id/verify error:', err);
    res.status(500).json({ error: 'Impossible de vérifier le statut du retrait.' });
  }
});

export default router;
