import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSalesCsv,
  computeAdminKPIs,
  filterAdminAppointments,
  filterAdminOrders,
  formatAdminDateFR,
  formatAdminFCFA,
  getClientInitials,
  validateAdminEmail,
  validateAdminPassword,
  type AdminAppointment,
  type AdminOrder,
  type AdminProduct,
} from './adminLogic';

const sampleAppointments: AdminAppointment[] = [
  {
    id: 'APT-1',
    clientName: 'Stéphane Kamga',
    clientPhone: '+237 6 91 44 82 15',
    barber: 'Thierry P.',
    serviceName: 'Skin Fade & Taper',
    dateISO: '2026-12-01',
    timeSlot: '11:00',
    durationMin: 45,
    totalFCFA: 4500,
    pointsEarned: 45,
    status: 'upcoming',
  },
  {
    id: 'APT-2',
    clientName: 'Franck Tchatchoua',
    clientPhone: '+237 6 90 11 63 54',
    barber: 'Kevin N.',
    serviceName: 'Classic Cut',
    dateISO: '2026-11-30',
    timeSlot: '15:30',
    durationMin: 30,
    totalFCFA: 3000,
    pointsEarned: 30,
    status: 'cancelled',
  },
];

const sampleOrders: AdminOrder[] = [
  {
    id: 'TP-1001',
    clientName: 'Jean-Marc Fotso',
    itemsSummary: 'Atlas Cedar Beard Elixir × 2',
    itemCount: 2,
    deliveryMethod: 'delivery',
    totalFCFA: 14500,
    status: 'Out for Delivery',
    createdAtISO: '2026-12-01',
  },
  {
    id: 'TP-1002',
    clientName: 'Lionel Ngassa',
    itemsSummary: 'Wave Brush × 1',
    itemCount: 1,
    deliveryMethod: 'pickup',
    totalFCFA: 4500,
    status: 'Returned',
    createdAtISO: '2026-11-28',
  },
];

const sampleProducts: AdminProduct[] = [
  {
    id: 'clay',
    name: 'Architectural Matte Clay',
    category: 'Hair Styling',
    volume: '60 ml',
    priceFCFA: 5500,
    points: 55,
    stock: 8,
    promo: true,
    bestseller: false,
  },
  {
    id: 'elixir',
    name: 'Atlas Cedar Beard Elixir',
    category: 'Beard Care',
    volume: '50 ml',
    priceFCFA: 6500,
    points: 65,
    stock: 18,
    promo: false,
    bestseller: true,
  },
];

test('formatAdminFCFA formats thousands cleanly', () => {
  assert.equal(formatAdminFCFA(284500), '284 500 FCFA');
  assert.equal(formatAdminFCFA(-50), '0 FCFA');
});

test('validateAdminEmail and validateAdminPassword enforce boundaries', () => {
  assert.equal(validateAdminEmail('director@tpbarber.cm'), true);
  assert.equal(validateAdminEmail('invalid-email'), false);
  assert.equal(validateAdminPassword('short').valid, false);
  assert.equal(validateAdminPassword('StrongPass2026').valid, true);
});

test('computeAdminKPIs excludes cancelled bookings and returned orders from revenue', () => {
  const kpis = computeAdminKPIs(sampleAppointments, sampleOrders, sampleProducts);
  assert.equal(kpis.totalRevenueFCFA, 4500 + 14500);
  assert.equal(kpis.activeAppointmentsCount, 1);
  assert.equal(kpis.unfulfilledOrdersCount, 1);
  assert.equal(kpis.avgOrderValueFCFA, 14500);
  assert.equal(kpis.lowStockCount, 1);
  assert.equal(kpis.returnRatePct, 50);
});

test('filterAdminAppointments and filterAdminOrders narrow results accurately', () => {
  assert.equal(filterAdminAppointments(sampleAppointments, 'upcoming', '').length, 1);
  assert.equal(filterAdminAppointments(sampleAppointments, 'all', 'thierry').length, 1);
  assert.equal(filterAdminOrders(sampleOrders, 'unfulfilled', '').length, 1);
  assert.equal(filterAdminOrders(sampleOrders, 'returns', '').length, 1);
});

test('buildSalesCsv escapes commas and outputs header plus rows', () => {
  const csv = buildSalesCsv(sampleAppointments, sampleOrders);
  const lines = csv.split('\n');
  assert.equal(lines.length, 5);
  assert.match(lines[0], /^Type,Reference,Client/);
  assert.match(lines[1], /Appointment,APT-1,Stéphane Kamga/);
});

test('getClientInitials and formatAdminDateFR format client display metadata cleanly', () => {
  assert.equal(getClientInitials('Jean-Marc Fotso'), 'JF');
  assert.equal(getClientInitials('Stéphane'), 'ST');
  assert.equal(formatAdminDateFR('2026-12-01'), '1 déc. 2026');
  assert.equal(formatAdminDateFR(undefined), '—');
});
