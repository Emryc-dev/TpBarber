export interface AdminAppointment {
  id: string;
  clientName: string;
  clientPhone: string;
  barber: string;
  serviceName: string;
  dateISO: string;
  timeSlot: string;
  durationMin: number;
  totalFCFA: number;
  pointsEarned: number;
  status: 'upcoming' | 'completed' | 'cancelled';
}

export interface AdminOrder {
  id: string;
  clientName: string;
  itemsSummary: string;
  itemCount: number;
  deliveryMethod: 'pickup' | 'delivery';
  totalFCFA: number;
  status: 'Ready at Salon' | 'Out for Delivery' | 'Completed' | 'Returned';
  createdAtISO: string;
}

export interface AdminProduct {
  id: string;
  name: string;
  category: 'Beard Care' | 'Hair Styling' | 'Shampoos & Wash' | 'Tools & Kits';
  volume: string;
  priceFCFA: number;
  originalPriceFCFA?: number;
  points: number;
  stock: number;
  promo: boolean;
  bestseller: boolean;
}

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  visits: number;
  totalSpentFCFA: number;
  points: number;
  memberSince: string;
  lastVisitISO?: string;
}

export interface StudioSettings {
  studioName: string;
  district: string;
  hours: string;
  phone: string;
  deliveryFeeFCFA: number;
  loyaltyPointsRateLabel: string;
  allowWalkIns: boolean;
  maxAppointmentsPerDay?: number;
  defaultTimeSlots?: string[];
}

export interface AdminDaySchedule {
  dateISO: string;
  isBlocked: boolean;
  blockedSlots: string[];
  customSlots: string[];
  maxAppointments: number | null;
  note: string | null;
}

export function formatAdminFCFA(amount: number): string {
  const safe = Math.max(0, Math.round(amount));
  return `${safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`;
}

export function getClientInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'TP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function formatAdminDateFR(dateISO?: string): string {
  if (!dateISO) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateISO.trim());
  if (!match) return dateISO;
  const [, year, monthStr, day] = match;
  const months = [
    'janv.',
    'févr.',
    'mars',
    'avr.',
    'mai',
    'juin',
    'juil.',
    'août',
    'sept.',
    'oct.',
    'nov.',
    'déc.',
  ];
  const monthIdx = Number(monthStr) - 1;
  const monthLabel = months[monthIdx] ?? monthStr;
  return `${Number(day)} ${monthLabel} ${year}`;
}

export function validateAdminEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validateAdminPassword(password: string): {
  valid: boolean;
  message?: string;
} {
  if (password.length < 8) {
    return {
      valid: false,
      message: 'Password must contain at least 8 characters.',
    };
  }
  if (password.length > 128) {
    return {
      valid: false,
      message: 'Password cannot exceed 128 characters.',
    };
  }
  return { valid: true };
}

export function computeAdminKPIs(
  appointments: AdminAppointment[],
  orders: AdminOrder[],
  products: AdminProduct[]
): {
  totalRevenueFCFA: number;
  activeAppointmentsCount: number;
  unfulfilledOrdersCount: number;
  avgOrderValueFCFA: number;
  lowStockCount: number;
  returnRatePct: number;
} {
  const serviceRevenue = appointments
    .filter((a) => a.status !== 'cancelled')
    .reduce((sum, a) => sum + a.totalFCFA, 0);

  const nonReturnedOrders = orders.filter((o) => o.status !== 'Returned');
  const orderRevenue = nonReturnedOrders.reduce((sum, o) => sum + o.totalFCFA, 0);

  const totalRevenueFCFA = serviceRevenue + orderRevenue;
  const activeAppointmentsCount = appointments.filter(
    (a) => a.status === 'upcoming'
  ).length;
  const unfulfilledOrdersCount = orders.filter(
    (o) => o.status === 'Ready at Salon' || o.status === 'Out for Delivery'
  ).length;
  const avgOrderValueFCFA =
    nonReturnedOrders.length > 0
      ? Math.round(orderRevenue / nonReturnedOrders.length)
      : 0;
  const lowStockCount = products.filter((p) => p.stock <= 10).length;
  const returnedCount = orders.filter((o) => o.status === 'Returned').length;
  const returnRatePct =
    orders.length > 0
      ? Math.round((returnedCount / orders.length) * 1000) / 10
      : 0;

  return {
    totalRevenueFCFA,
    activeAppointmentsCount,
    unfulfilledOrdersCount,
    avgOrderValueFCFA,
    lowStockCount,
    returnRatePct,
  };
}

export function filterAdminAppointments(
  appointments: AdminAppointment[],
  statusFilter: 'all' | 'upcoming' | 'completed' | 'cancelled',
  query: string
): AdminAppointment[] {
  const q = query.trim().toLowerCase();
  return appointments.filter((appt) => {
    const matchesStatus =
      statusFilter === 'all' || appt.status === statusFilter;
    const matchesQuery =
      q.length === 0 ||
      appt.clientName.toLowerCase().includes(q) ||
      appt.serviceName.toLowerCase().includes(q) ||
      appt.barber.toLowerCase().includes(q) ||
      appt.id.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });
}

export function filterAdminOrders(
  orders: AdminOrder[],
  view: 'all' | 'unfulfilled' | 'returns',
  query: string
): AdminOrder[] {
  const q = query.trim().toLowerCase();
  return orders.filter((order) => {
    const matchesView =
      view === 'all'
        ? true
        : view === 'unfulfilled'
        ? order.status === 'Ready at Salon' || order.status === 'Out for Delivery'
        : order.status === 'Returned';
    const matchesQuery =
      q.length === 0 ||
      order.id.toLowerCase().includes(q) ||
      order.clientName.toLowerCase().includes(q) ||
      order.itemsSummary.toLowerCase().includes(q);
    return matchesView && matchesQuery;
  });
}

export function buildSalesCsv(
  appointments: AdminAppointment[],
  orders: AdminOrder[]
): string {
  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows: string[] = [
    ['Type', 'Reference', 'Client', 'Description', 'Date', 'Status', 'Total_FCFA'].join(','),
  ];

  for (const appt of appointments) {
    rows.push(
      [
        'Appointment',
        appt.id,
        appt.clientName,
        appt.serviceName,
        appt.dateISO,
        appt.status,
        appt.totalFCFA,
      ]
        .map(escapeCsv)
        .join(',')
    );
  }

  for (const order of orders) {
    rows.push(
      [
        'Store Order',
        order.id,
        order.clientName,
        order.itemsSummary,
        order.createdAtISO,
        order.status,
        order.totalFCFA,
      ]
        .map(escapeCsv)
        .join(',')
    );
  }

  return rows.join('\n');
}
