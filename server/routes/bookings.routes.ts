import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import {
  requireClientAuth,
  type ClientAuthedRequest,
} from '../middleware/auth';
import { calculateLoyaltyPointsFromAmount } from '../utils/business';
import { getAvailabilityForDates } from '../services/schedule';

const router = Router();

const createBookingSchema = z.object({
  serviceIds: z.array(z.string().min(1)).min(1).max(6),
  dateISO: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().regex(/^\d{2}:\d{2}$/),
  customNote: z.string().trim().max(240).optional(),
  barber: z.string().trim().min(2).max(60).optional(),
});

const createReviewSchema = z.object({
  appointmentId: z.string().min(1),
  rating: z.number().min(1).max(5),
  comment: z.string().trim().min(8).max(600),
});

// Public: Real-time availability for a single date (?date=YYYY-MM-DD) or batch (?dates=d1,d2,...)
router.get('/appointments/availability', async (req, res) => {
  try {
    const datesParam =
      typeof req.query.dates === 'string' ? req.query.dates.trim() : '';
    const singleDate =
      typeof req.query.date === 'string' ? req.query.date.trim() : '';

    if (datesParam) {
      const list = datesParam
        .split(',')
        .map((d) => d.trim())
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
        .slice(0, 31);
      if (list.length === 0) {
        res.status(400).json({ error: 'Provide valid YYYY-MM-DD dates.' });
        return;
      }
      const availability = await getAvailabilityForDates(list);
      res.json({ availability });
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(singleDate)) {
      res.status(400).json({
        error: 'Query parameter `date` (YYYY-MM-DD) or `dates` is required.',
      });
      return;
    }

    const map = await getAvailabilityForDates([singleDate]);
    const summary = map[singleDate];
    res.json({
      dateISO: singleDate,
      takenSlots: summary?.takenSlots ?? [],
      availableSlots: summary?.availableSlots ?? [],
      isBlocked: summary?.isBlocked ?? false,
      isFull: summary?.isFull ?? false,
      remainingCount: summary?.remainingCount ?? 0,
      maxAppointments: summary?.maxAppointments ?? 8,
    });
  } catch (err) {
    console.error('[Bookings] GET /availability error:', err);
    res.status(500).json({ error: 'Failed to check slot availability.' });
  }
});

// Client: Get my appointments
router.get('/appointments/me', requireClientAuth, async (req: ClientAuthedRequest, res) => {
  try {
    const appointments = await prisma.appointment.findMany({
      where: { userId: req.clientUser!.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ appointments });
  } catch (err) {
    console.error('[Bookings] GET /appointments/me error:', err);
    res.status(500).json({ error: 'Failed to load appointments.' });
  }
});

// Client: Create a new booking (points are awarded when admin marks it completed)
router.post('/appointments', requireClientAuth, async (req: ClientAuthedRequest, res) => {
  const parsed = createBookingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid booking details.', issues: parsed.error.issues });
    return;
  }

  const user = req.clientUser!;
  const { serviceIds, dateISO, timeSlot, customNote, barber } = parsed.data;

  try {
    const services = await prisma.service.findMany({
      where: { id: { in: serviceIds }, active: true },
    });

    if (services.length === 0) {
      res.status(400).json({ error: 'Selected services were not found.' });
      return;
    }

    const totalFCFA = services.reduce((sum, s) => sum + s.priceFCFA, 0);
    const durationMin = services.reduce((sum, s) => sum + s.durationMin, 0);
    const pointsEarned = calculateLoyaltyPointsFromAmount(totalFCFA);
    const todayISO = new Date().toISOString().slice(0, 10);

    const created = await prisma.$transaction(async (tx) => {
      const [settings, override, upcomingOnDate] = await Promise.all([
        tx.studioSettings.findUnique({ where: { id: 'default' } }),
        tx.daySchedule.findUnique({ where: { dateISO } }),
        tx.appointment.findMany({
          where: { dateISO, status: 'upcoming' },
          select: { timeSlot: true },
        }),
      ]);

      if (override?.isBlocked) {
        throw new Error('DATE_BLOCKED');
      }

      const maxPerDay =
        override?.maxAppointments ?? settings?.maxAppointmentsPerDay ?? 8;
      if (upcomingOnDate.length >= maxPerDay) {
        throw new Error('DATE_FULL');
      }

      if (
        override?.blockedSlots.includes(timeSlot) ||
        upcomingOnDate.some((a) => a.timeSlot === timeSlot)
      ) {
        throw new Error('SLOT_TAKEN');
      }

      const id = `APT-${Date.now().toString().slice(-6)}`;
      return tx.appointment.create({
        data: {
          id,
          userId: user.id,
          clientName: user.name,
          clientPhone: user.phone || '+237 6 00 00 00 00',
          barber: barber || 'Thierry P.',
          serviceIds: services.map((s) => s.id),
          serviceNames: services.map((s) => s.name),
          customNote: customNote || null,
          dateISO,
          timeSlot,
          durationMin,
          totalFCFA,
          pointsEarned,
          pointsAwarded: false,
          status: 'upcoming',
          reviewed: false,
          createdAtISO: todayISO,
        },
      });
    });

    res.status(201).json({ appointment: created });
  } catch (err) {
    if (err instanceof Error && err.message === 'DATE_BLOCKED') {
      res.status(409).json({
        error: 'Cette date est marquée comme indisponible par le barbier.',
      });
      return;
    }
    if (err instanceof Error && err.message === 'DATE_FULL') {
      res.status(409).json({
        error: 'Cette date est complète (nombre maximum de rendez-vous atteint).',
      });
      return;
    }
    if (err instanceof Error && err.message === 'SLOT_TAKEN') {
      res.status(409).json({
        error: 'Ce créneau vient d’être réservé. Veuillez choisir une autre heure.',
      });
      return;
    }
    console.error('[Bookings] POST /appointments error:', err);
    res.status(500).json({ error: 'Failed to create appointment.' });
  }
});

// Client: Cancel own upcoming appointment
router.patch(
  '/appointments/:id/cancel',
  requireClientAuth,
  async (req: ClientAuthedRequest, res) => {
    try {
      const target = await prisma.appointment.findUnique({
        where: { id: req.params.id },
      });
      if (!target || target.userId !== req.clientUser!.id) {
        res.status(404).json({ error: 'Appointment not found.' });
        return;
      }
      if (target.status !== 'upcoming') {
        res.status(400).json({ error: 'Only upcoming appointments can be cancelled.' });
        return;
      }

      const updated = await prisma.appointment.update({
        where: { id: target.id },
        data: { status: 'cancelled' },
      });

      res.json({ appointment: updated });
    } catch (err) {
      console.error('[Bookings] PATCH /appointments/:id/cancel error:', err);
      res.status(500).json({ error: 'Failed to cancel appointment.' });
    }
  }
);

// Client: Submit verified review for own completed appointment
router.post('/reviews', requireClientAuth, async (req: ClientAuthedRequest, res) => {
  const parsed = createReviewSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a rating (1–5) and a comment (min 8 chars).' });
    return;
  }

  const user = req.clientUser!;
  const { appointmentId, rating, comment } = parsed.data;

  try {
    const appt = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!appt || appt.userId !== user.id) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }
    if (appt.status !== 'completed') {
      res.status(400).json({ error: 'You can only review completed appointments.' });
      return;
    }
    if (appt.reviewed) {
      res.status(409).json({ error: 'You have already reviewed this appointment.' });
      return;
    }

    const todayISO = new Date().toISOString().slice(0, 10);

    const review = await prisma.$transaction(async (tx) => {
      await tx.appointment.update({
        where: { id: appt.id },
        data: { reviewed: true },
      });

      return tx.review.create({
        data: {
          userId: user.id,
          appointmentId: appt.id,
          authorName: user.name,
          authorLocation: 'Douala · Verified Client',
          serviceName: appt.serviceNames.join(' + '),
          rating,
          comment,
          dateISO: todayISO,
          verified: true,
        },
      });
    });

    res.status(201).json({ review });
  } catch (err) {
    console.error('[Bookings] POST /reviews error:', err);
    res.status(500).json({ error: 'Failed to submit review.' });
  }
});

// Client: Loyalty points balance and transaction history
router.get('/loyalty/me', requireClientAuth, async (req: ClientAuthedRequest, res) => {
  try {
    const user = req.clientUser!;
    const transactions = await prisma.loyaltyTransaction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({
      points: user.points,
      transactions,
    });
  } catch (err) {
    console.error('[Loyalty] GET /loyalty/me error:', err);
    res.status(500).json({ error: 'Failed to load loyalty history.' });
  }
});

export default router;
