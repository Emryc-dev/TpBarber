import test from 'node:test';
import assert from 'node:assert/strict';
import { SERVICES, STORE_PRODUCTS, STUDIO_TIME_SLOTS, INITIAL_REVIEWS } from '../data/catalog';
import {
  applyPromotionsToProducts,
  calculateAverageRating,
  calculateBookingSummary,
  calculateCartTotals,
  calculateLoyaltyPointsFromAmount,
  calculateMaxRedeemablePoints,
  calculatePromoPriceFCFA,
  filterAndSortProducts,
  filterBookingServices,
  findProductBySlug,
  formatCountdown,
  formatFCFA,
  getActiveFastDeal,
  getAvailableStudioDates,
  getActiveServiceStackIndex,
  getLoyaltyTier,
  getNextAvailableStudioSlot,
  getRecommendedProducts,
  getRemainingSecondsFromISO,
  getServiceCardOffset,
  getServiceStackWindows,
  getTakenSlotsForDate,
  getTestimonialScrollWindows,
  getTestimonialWordRange,
  isPromotionCurrentlyActive,
  isValidCameroonPhone,
  parseAppRoute,
  shouldShowHeaderCart,
  slugifyProductName,
  toggleWishlistItem,
} from './logic';
import type { StorePromotion } from '../types';

test('formatFCFA formats currency with space thousands separator', () => {
  assert.equal(formatFCFA(3000), '3 000 FCFA');
  assert.equal(formatFCFA(14500), '14 500 FCFA');
  assert.equal(formatFCFA(0), '0 FCFA');
});

test('calculateBookingSummary aggregates selected services accurately', () => {
  const chosen = [SERVICES[1], SERVICES[2]]; // Skin Fade (4500, 45m, 45pts) + Beard (3000, 30m, 30pts)
  const summary = calculateBookingSummary(chosen);
  assert.equal(summary.totalFCFA, 7500);
  assert.equal(summary.totalMinutes, 75);
  assert.equal(summary.totalPoints, 75);
});

test('calculateMaxRedeemablePoints respects 10-point steps and subtotal cap', () => {
  assert.equal(calculateMaxRedeemablePoints(5500, 125), 120);
  assert.equal(calculateMaxRedeemablePoints(500, 120), 50);
  assert.equal(calculateMaxRedeemablePoints(5000, 8), 0);
});

test('calculateLoyaltyPointsFromAmount simulates backend loyalty reward from FCFA spend', () => {
  assert.equal(calculateLoyaltyPointsFromAmount(0), 0);
  assert.equal(calculateLoyaltyPointsFromAmount(-500), 0);
  assert.equal(calculateLoyaltyPointsFromAmount(4500), 45);
  assert.equal(calculateLoyaltyPointsFromAmount(11800), 118);
  assert.equal(calculateLoyaltyPointsFromAmount(6490), 64);
});

test('calculateCartTotals applies pickup vs delivery, loyalty redemption, and amount-based points', () => {
  const cart = [{ productId: 'atlas-cedar-beard-elixir', quantity: 2 }]; // 13 000 FCFA subtotal
  const pickup = calculateCartTotals(cart, STORE_PRODUCTS, 'pickup', 120, 120);
  assert.equal(pickup.itemCount, 2);
  assert.equal(pickup.subtotalFCFA, 13000);
  assert.equal(pickup.deliveryFeeFCFA, 0);
  assert.equal(pickup.clampedRedeemedPoints, 120);
  assert.equal(pickup.discountFCFA, 1200);
  assert.equal(pickup.finalFCFA, 11800);
  // 11 800 FCFA net purchase -> 118 PTS simulated from purchase amount
  assert.equal(pickup.earnedPoints, 118);

  const delivery = calculateCartTotals(cart, STORE_PRODUCTS, 'delivery', 50, 120);
  assert.equal(delivery.deliveryFeeFCFA, 1500);
  assert.equal(delivery.discountFCFA, 500);
  assert.equal(delivery.finalFCFA, 14000);
  assert.equal(delivery.earnedPoints, 125);
});

test('calculateAverageRating computes rounded average and count', () => {
  const result = calculateAverageRating(INITIAL_REVIEWS);
  assert.equal(result.count, 3);
  assert.equal(result.average, 4.9);
});

test('getLoyaltyTier computes tier progression correctly', () => {
  const classic = getLoyaltyTier(120);
  assert.equal(classic.name, 'Classic');
  assert.equal(classic.nextTier, 'Silver');
  assert.equal(classic.pointsToNext, 30);

  const silver = getLoyaltyTier(250);
  assert.equal(silver.name, 'Silver');
  assert.equal(silver.nextTier, 'Gold');

  const sig = getLoyaltyTier(800);
  assert.equal(sig.name, 'Signature');
  assert.equal(sig.progressPct, 100);
});

test('getAvailableStudioDates skips Sundays and Mondays (Tue–Sat schedule)', () => {
  // 2026-12-06 is a Sunday
  const dates = getAvailableStudioDates(new Date(2026, 11, 6), 5);
  assert.equal(dates.length, 5);
  for (const d of dates) {
    assert.notEqual(d.weekday, 'Sun');
    assert.notEqual(d.weekday, 'Mon');
  }
});

test('getTakenSlotsForDate includes deterministic taken slots plus active bookings', () => {
  const taken = getTakenSlotsForDate('2026-12-08', [
    {
      id: 'a1',
      serviceIds: ['classic-cut'],
      serviceNames: ['Classic Cut'],
      dateISO: '2026-12-08',
      timeSlot: '12:30',
      durationMin: 30,
      totalFCFA: 3000,
      pointsEarned: 30,
      status: 'upcoming',
      reviewed: false,
      createdAtISO: '2026-12-01',
    },
  ]);
  assert.ok(taken.includes('12:30'));
  assert.ok(taken.length >= 3);
});

test('filterAndSortProducts filters by category, query, and sorts properly', () => {
  const beard = filterAndSortProducts(STORE_PRODUCTS, 'Beard Care', '', 'price-asc');
  assert.equal(beard.length, 2);
  assert.ok(beard[0].priceFCFA <= beard[1].priceFCFA);

  const searched = filterAndSortProducts(STORE_PRODUCTS, 'All', 'clay', 'featured');
  assert.equal(searched.length, 1);
  assert.equal(searched[0].id, 'architectural-matte-clay');
});

test('formatCountdown and Cameroon phone validation work accurately', () => {
  assert.equal(formatCountdown(3665), '01:01:05');
  assert.equal(isValidCameroonPhone('+237 6 94 28 11 40'), true);
  assert.equal(isValidCameroonPhone('+237 5 00 00 00 00'), false);
});

test('parseAppRoute resolves landing, store, product detail slugs, profile, and admin cleanly', () => {
  assert.deepEqual(parseAppRoute('/'), { page: 'landing' });
  assert.deepEqual(parseAppRoute('/profile'), { page: 'profile' });
  assert.deepEqual(parseAppRoute('/profile/'), { page: 'profile' });
  assert.deepEqual(parseAppRoute('/admin'), { page: 'landing' });
  assert.deepEqual(parseAppRoute('/studio-console-tp'), { page: 'admin' });
  assert.deepEqual(parseAppRoute('/store'), { page: 'store' });
  assert.deepEqual(parseAppRoute('/store/'), { page: 'store' });
  assert.deepEqual(parseAppRoute('/store/atlas-cedar-beard-elixir'), {
    page: 'product',
    slug: 'atlas-cedar-beard-elixir',
  });
  assert.deepEqual(parseAppRoute('/store/architectural-matte-clay/'), {
    page: 'product',
    slug: 'architectural-matte-clay',
  });
  assert.deepEqual(parseAppRoute('/unknown'), { page: 'landing' });
});

test('findProductBySlug and getRecommendedProducts return valid studio products', () => {
  const found = findProductBySlug(STORE_PRODUCTS, 'atlas-cedar-beard-elixir');
  assert.ok(found);
  assert.equal(found.name, 'Atlas Cedar Beard Elixir');
  assert.equal(findProductBySlug(STORE_PRODUCTS, 'does-not-exist'), null);

  const recs = getRecommendedProducts(
    STORE_PRODUCTS,
    'atlas-cedar-beard-elixir',
    3
  );
  assert.equal(recs.length, 3);
  assert.ok(recs.every((p) => p.id !== 'atlas-cedar-beard-elixir'));
});

test('toggleWishlistItem adds and removes product ids idempotently', () => {
  const added = toggleWishlistItem([], 'atlas-cedar-beard-elixir');
  assert.deepEqual(added, ['atlas-cedar-beard-elixir']);
  const addedSecond = toggleWishlistItem(added, 'architectural-matte-clay');
  assert.deepEqual(addedSecond, [
    'atlas-cedar-beard-elixir',
    'architectural-matte-clay',
  ]);
  const removed = toggleWishlistItem(addedSecond, 'atlas-cedar-beard-elixir');
  assert.deepEqual(removed, ['architectural-matte-clay']);
});

test('filterBookingServices filters services by name, category, and protocol keywords', () => {
  assert.equal(filterBookingServices(SERVICES, '').length, SERVICES.length);
  const fadeMatches = filterBookingServices(SERVICES, 'fade');
  assert.ok(fadeMatches.some((s) => s.id === 'skin-fade-taper'));
  const charcoalMatches = filterBookingServices(SERVICES, 'charcoal');
  assert.ok(charcoalMatches.some((s) => s.id === 'black-mask-facial'));
  assert.equal(
    filterBookingServices(SERVICES, 'Low taper with custom freestyle design').length,
    0
  );
});

test('getNextAvailableStudioSlot skips reserved and already-booked slots', () => {
  const dates = getAvailableStudioDates(new Date(2026, 11, 2), 6); // Wed 02 Dec 2026
  const todayISO = dates[0].iso;
  const firstOpen = getNextAvailableStudioSlot(
    dates,
    STUDIO_TIME_SLOTS,
    [],
    todayISO
  );
  assert.ok(firstOpen);
  assert.equal(firstOpen.dayLabel, 'Today');
  assert.equal(firstOpen.timeSlot, '09:00');

  // If 09:00 is booked and 10:00 is preset reserved, next available advances to 11:00
  const afterBooking = getNextAvailableStudioSlot(
    dates,
    STUDIO_TIME_SLOTS,
    [
      {
        id: 'appt-test',
        serviceIds: ['classic-cut'],
        serviceNames: ['Classic Cut'],
        dateISO: todayISO,
        timeSlot: '09:00',
        durationMin: 30,
        totalFCFA: 3000,
        pointsEarned: 30,
        status: 'upcoming',
        reviewed: false,
        createdAtISO: todayISO,
      },
    ],
    todayISO
  );
  assert.deepEqual(afterBooking, { dayLabel: 'Today', timeSlot: '11:00' });
});

test('getServiceStackWindows animates all 6 cards including Card 01 with monotonic slices and plateaus', () => {
  const windows = getServiceStackWindows(6);
  assert.equal(windows.length, 6);
  // Card 01 also animates in from offscreen
  assert.ok(windows[0].enterStart > 0);
  assert.ok(windows[0].enterEnd > windows[0].enterStart);
  for (let i = 0; i < windows.length; i++) {
    assert.ok(windows[i].enterStart >= 0.02);
    assert.ok(windows[i].enterEnd <= 0.94);
    assert.ok(windows[i].enterEnd > windows[i].enterStart);
    if (i > 0) {
      // Ensure a comfortable reading plateau between card i-1 landing and card i starting
      assert.ok(windows[i].enterStart > windows[i - 1].enterEnd);
    }
  }
});

test('getActiveServiceStackIndex progresses 0..5 on scroll down and reverses cleanly', () => {
  assert.equal(getActiveServiceStackIndex(0, 6), 0);
  assert.equal(getActiveServiceStackIndex(0.12, 6), 0);
  assert.equal(getActiveServiceStackIndex(0.28, 6), 1);
  assert.equal(getActiveServiceStackIndex(0.42, 6), 2);
  assert.equal(getActiveServiceStackIndex(0.58, 6), 3);
  assert.equal(getActiveServiceStackIndex(0.73, 6), 4);
  assert.equal(getActiveServiceStackIndex(0.92, 6), 5);
  // Reversible back to card 01
  assert.equal(getActiveServiceStackIndex(0.26, 6), 1);
  assert.equal(getActiveServiceStackIndex(0.05, 6), 0);
});

test('getServiceCardOffset computes horizontal and downward stepped offsets cleanly', () => {
  assert.deepEqual(getServiceCardOffset(0, true), { x: 0, y: 0 });
  assert.deepEqual(getServiceCardOffset(5, true), { x: 280, y: 40 });
  assert.deepEqual(getServiceCardOffset(0, false), { x: 0, y: 0 });
  assert.deepEqual(getServiceCardOffset(5, false), { x: 60, y: 30 });
});

test('shouldShowHeaderCart hides shopping bag on landing page and shows it on store routes', () => {
  assert.equal(shouldShowHeaderCart('/'), false);
  assert.equal(shouldShowHeaderCart('/admin'), false);
  assert.equal(shouldShowHeaderCart('/store'), true);
  assert.equal(shouldShowHeaderCart('/store/atlas-cedar-beard-elixir'), true);
});

test('getTestimonialScrollWindows matches exact [0.05..0.35], [0.35..0.65], [0.65..0.95] slices with 35%/75% sub-steps', () => {
  const windows = getTestimonialScrollWindows(3);
  assert.equal(windows.length, 3);
  assert.deepEqual(
    windows.map((w) => [w.start, w.end]),
    [
      [0.05, 0.35],
      [0.35, 0.65],
      [0.65, 0.95],
    ]
  );
  // Card 1: 35% of 0.30 = 0.105 -> 0.155; 75% of 0.30 = 0.225 -> 0.275
  assert.equal(windows[0].linesStart, 0.05);
  assert.equal(windows[0].linesEnd, 0.155);
  assert.equal(windows[0].textStart, 0.155);
  assert.equal(windows[0].textEnd, 0.275);
  assert.equal(windows[0].profileStart, 0.275);
  assert.equal(windows[0].profileEnd, 0.35);
});

test('getTestimonialWordRange maps words monotonically within text reveal slice', () => {
  const count = 12;
  let prevStart = 0;
  for (let i = 0; i < count; i++) {
    const [s, e] = getTestimonialWordRange(0.17, 0.275, i, count);
    assert.ok(s >= 0.17 && s < e);
    assert.ok(e <= 0.276);
    if (i > 0) assert.ok(s > prevStart);
    prevStart = s;
  }
});

test('calculatePromoPriceFCFA calculates discounted FCFA prices accurately', () => {
  assert.equal(calculatePromoPriceFCFA(6500, 20), 5200);
  assert.equal(calculatePromoPriceFCFA(6000, 25), 4500);
  assert.equal(calculatePromoPriceFCFA(5000, 0), 5000);
  assert.equal(calculatePromoPriceFCFA(10000, 15), 8500);
});

test('applyPromotionsToProducts and getActiveFastDeal sync active promos and ignore inactive or expired ones', () => {
  const nowMs = Date.parse('2026-12-02T12:00:00.000Z');
  const futureISO = '2026-12-03T12:00:00.000Z';
  const pastISO = '2026-12-01T12:00:00.000Z';

  const baseProducts = STORE_PRODUCTS.slice(0, 3).map((p) => ({
    ...p,
    priceFCFA: p.originalPriceFCFA ?? p.priceFCFA,
    originalPriceFCFA: undefined,
  }));

  const promos: StorePromotion[] = [
    {
      id: 'promo-1',
      title: 'Pack Barbe -25%',
      targetType: 'product',
      productId: 'atlas-cedar-beard-elixir',
      discountPercent: 25,
      promoStockLimit: 10,
      promoStockRemaining: 8,
      durationHours: 24,
      expiresAtISO: futureISO,
      active: true,
      createdAtISO: '2026-12-02',
    },
    {
      id: 'promo-inactive',
      title: 'Offre Inactive',
      targetType: 'global',
      discountPercent: 30,
      promoStockLimit: 20,
      promoStockRemaining: 20,
      durationHours: 48,
      expiresAtISO: futureISO,
      active: false,
      createdAtISO: '2026-12-02',
    },
    {
      id: 'promo-expired',
      title: 'Offre Expirée',
      targetType: 'product',
      productId: 'botanical-hair-beard-wash',
      discountPercent: 40,
      promoStockLimit: 5,
      promoStockRemaining: 5,
      durationHours: 24,
      expiresAtISO: pastISO,
      active: true,
      createdAtISO: '2026-12-01',
    },
  ];

  assert.equal(isPromotionCurrentlyActive(promos[0], nowMs), true);
  assert.equal(isPromotionCurrentlyActive(promos[1], nowMs), false);
  assert.equal(isPromotionCurrentlyActive(promos[2], nowMs), false);

  const effective = applyPromotionsToProducts(baseProducts, promos, nowMs);
  const elixir = effective.find((p) => p.id === 'atlas-cedar-beard-elixir')!;
  const wash = effective.find((p) => p.id === 'botanical-hair-beard-wash')!;

  assert.equal(elixir.basePriceFCFA, 6500);
  assert.equal(elixir.priceFCFA, 4875);
  assert.equal(elixir.originalPriceFCFA, 6500);
  assert.equal(elixir.promoDiscountPct, 25);
  assert.equal(elixir.tag, 'PROMO');

  assert.equal(wash.priceFCFA, 6000);
  assert.equal(wash.originalPriceFCFA, undefined);
  assert.equal(wash.promoDiscountPct, undefined);

  const fastDeal = getActiveFastDeal(effective, promos, nowMs);
  assert.ok(fastDeal);
  assert.equal(fastDeal.promotion.id, 'promo-1');
  assert.equal(fastDeal.product.id, 'atlas-cedar-beard-elixir');
  assert.equal(getRemainingSecondsFromISO(futureISO, nowMs), 86400);
});

test('slugifyProductName produces clean deduplicated URL slugs', () => {
  assert.equal(
    slugifyProductName('Crème Coiffante Cèdre & Karité', []),
    'creme-coiffante-cedre-karite'
  );
  assert.equal(
    slugifyProductName('Atlas Cedar Oil', ['atlas-cedar-oil']),
    'atlas-cedar-oil-2'
  );
});
