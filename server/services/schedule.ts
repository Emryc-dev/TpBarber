import { prisma } from '../db/prisma';

export const DEFAULT_STUDIO_SLOTS = [
  '09:00',
  '10:00',
  '11:00',
  '12:30',
  '14:00',
  '15:30',
  '17:00',
  '18:30',
];

export interface DateAvailabilitySummary {
  dateISO: string;
  isBlocked: boolean;
  isFull: boolean;
  reason: 'blocked' | 'full' | null;
  availableSlots: string[];
  bookedSlots: string[];
  blockedSlots: string[];
  takenSlots: string[];
  maxAppointments: number;
  bookedCount: number;
  remainingCount: number;
}

export async function getAvailabilityForDates(
  dates: string[]
): Promise<Record<string, DateAvailabilitySummary>> {
  const uniqueDates = Array.from(
    new Set(dates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))
  );
  if (uniqueDates.length === 0) return {};

  const [settings, overrides, upcomingAppts] = await Promise.all([
    prisma.studioSettings.findUnique({ where: { id: 'default' } }),
    prisma.daySchedule.findMany({ where: { dateISO: { in: uniqueDates } } }),
    prisma.appointment.findMany({
      where: {
        dateISO: { in: uniqueDates },
        status: 'upcoming',
      },
      select: { dateISO: true, timeSlot: true },
    }),
  ]);

  const defaultSlots =
    settings && settings.defaultTimeSlots.length > 0
      ? settings.defaultTimeSlots
      : DEFAULT_STUDIO_SLOTS;
  const defaultMax = settings?.maxAppointmentsPerDay ?? 8;

  const overrideMap = new Map(overrides.map((o) => [o.dateISO, o]));
  const bookedByDate = new Map<string, string[]>();
  for (const appt of upcomingAppts) {
    const list = bookedByDate.get(appt.dateISO) ?? [];
    list.push(appt.timeSlot);
    bookedByDate.set(appt.dateISO, list);
  }

  const result: Record<string, DateAvailabilitySummary> = {};

  for (const dateISO of uniqueDates) {
    const ov = overrideMap.get(dateISO);
    const availableSlots =
      ov && ov.customSlots.length > 0 ? ov.customSlots : defaultSlots;
    const bookedSlots = Array.from(new Set(bookedByDate.get(dateISO) ?? []));
    const blockedSlots = Array.from(new Set(ov?.blockedSlots ?? []));
    const takenSlots = Array.from(new Set([...bookedSlots, ...blockedSlots]));
    const maxAppointments = ov?.maxAppointments ?? defaultMax;
    const bookedCount = (bookedByDate.get(dateISO) ?? []).length;
    const isBlocked = Boolean(ov?.isBlocked);
    const remainingCount = isBlocked
      ? 0
      : Math.max(0, maxAppointments - bookedCount);

    const openSlotsCount = availableSlots.filter(
      (s) => !takenSlots.includes(s)
    ).length;

    const isFull = isBlocked || remainingCount <= 0 || openSlotsCount === 0;
    const reason = isBlocked ? 'blocked' : isFull ? 'full' : null;

    result[dateISO] = {
      dateISO,
      isBlocked,
      isFull,
      reason,
      availableSlots,
      bookedSlots,
      blockedSlots,
      takenSlots,
      maxAppointments,
      bookedCount,
      remainingCount,
    };
  }

  return result;
}
