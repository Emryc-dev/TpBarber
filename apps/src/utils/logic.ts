import {
  ActiveFastDeal,
  AppRoute,
  Appointment,
  CartItem,
  DeliveryMethod,
  EffectiveStoreProduct,
  ParsedRoute,
  ProductCategory,
  ProductSortOption,
  Review,
  ServiceItem,
  StoreProduct,
  StorePromotion,
} from '../types';

export const DELIVERY_FEE_FCFA = 1500;
export const POINTS_STEP = 10;
export const FCFA_PER_POINT = 10; // 10 PTS = 100 FCFA
export const LOYALTY_FCFA_PER_EARNED_POINT = 100; // Front-end simulation: 1 PT earned per 100 FCFA spent

export function formatFCFA(amount: number): string {
  const safe = Math.max(0, Math.round(amount));
  const formatted = safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formatted} FCFA`;
}

/**
 * Simulates backend loyalty point calculation from an order or booking total (FCFA),
 * rather than static per-product point values.
 */
export function calculateLoyaltyPointsFromAmount(amountFCFA: number): number {
  if (!Number.isFinite(amountFCFA) || amountFCFA <= 0) return 0;
  return Math.floor(Math.round(amountFCFA) / LOYALTY_FCFA_PER_EARNED_POINT);
}

export function calculateBookingSummary(selectedServices: ServiceItem[]): {
  totalFCFA: number;
  totalMinutes: number;
  totalPoints: number;
} {
  const totals = selectedServices.reduce(
    (acc, service) => ({
      totalFCFA: acc.totalFCFA + service.priceFCFA,
      totalMinutes: acc.totalMinutes + service.durationMin,
    }),
    { totalFCFA: 0, totalMinutes: 0 }
  );
  return {
    ...totals,
    totalPoints: calculateLoyaltyPointsFromAmount(totals.totalFCFA),
  };
}

export function calculateMaxRedeemablePoints(
  subtotalFCFA: number,
  availablePoints: number
): number {
  if (subtotalFCFA <= 0 || availablePoints < POINTS_STEP) return 0;
  const maxBySubtotal = Math.floor(subtotalFCFA / FCFA_PER_POINT);
  const rawMax = Math.min(availablePoints, maxBySubtotal);
  return Math.floor(rawMax / POINTS_STEP) * POINTS_STEP;
}

export function calculateCartTotals(
  cartItems: CartItem[],
  products: StoreProduct[],
  deliveryMethod: DeliveryMethod,
  requestedRedeemPoints: number,
  availablePoints: number
): {
  itemCount: number;
  subtotalFCFA: number;
  deliveryFeeFCFA: number;
  clampedRedeemedPoints: number;
  discountFCFA: number;
  finalFCFA: number;
  earnedPoints: number;
} {
  const productMap = new Map(products.map((p) => [p.id, p]));
  let itemCount = 0;
  let subtotalFCFA = 0;

  for (const item of cartItems) {
    const product = productMap.get(item.productId);
    if (!product || item.quantity <= 0) continue;
    itemCount += item.quantity;
    subtotalFCFA += product.priceFCFA * item.quantity;
  }

  const maxRedeemable = calculateMaxRedeemablePoints(
    subtotalFCFA,
    availablePoints
  );
  const clampedRedeemedPoints = Math.max(
    0,
    Math.min(
      maxRedeemable,
      Math.floor(requestedRedeemPoints / POINTS_STEP) * POINTS_STEP
    )
  );
  const discountFCFA = clampedRedeemedPoints * FCFA_PER_POINT;
  const deliveryFeeFCFA =
    itemCount > 0 && deliveryMethod === 'delivery' ? DELIVERY_FEE_FCFA : 0;
  const netItemsFCFA = Math.max(0, subtotalFCFA - discountFCFA);
  const finalFCFA = netItemsFCFA + deliveryFeeFCFA;
  const earnedPoints = calculateLoyaltyPointsFromAmount(netItemsFCFA);

  return {
    itemCount,
    subtotalFCFA,
    deliveryFeeFCFA,
    clampedRedeemedPoints,
    discountFCFA,
    finalFCFA,
    earnedPoints,
  };
}

export function calculateAverageRating(reviews: Review[]): {
  average: number;
  count: number;
} {
  if (reviews.length === 0) {
    return { average: 5.0, count: 0 };
  }
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  const average = Math.round((sum / reviews.length) * 10) / 10;
  return { average, count: reviews.length };
}

export function getLoyaltyTier(points: number): {
  name: 'Classic' | 'Silver' | 'Gold' | 'Signature';
  nextTier: string | null;
  nextThreshold: number;
  progressPct: number;
  pointsToNext: number;
} {
  const safePts = Math.max(0, points);
  if (safePts < 150) {
    return {
      name: 'Classic',
      nextTier: 'Silver',
      nextThreshold: 150,
      progressPct: Math.min(100, Math.round((safePts / 150) * 100)),
      pointsToNext: 150 - safePts,
    };
  }
  if (safePts < 350) {
    return {
      name: 'Silver',
      nextTier: 'Gold',
      nextThreshold: 350,
      progressPct: Math.min(100, Math.round(((safePts - 150) / 200) * 100)),
      pointsToNext: 350 - safePts,
    };
  }
  if (safePts < 700) {
    return {
      name: 'Gold',
      nextTier: 'Signature',
      nextThreshold: 700,
      progressPct: Math.min(100, Math.round(((safePts - 350) / 350) * 100)),
      pointsToNext: 700 - safePts,
    };
  }
  return {
    name: 'Signature',
    nextTier: null,
    nextThreshold: 700,
    progressPct: 100,
    pointsToNext: 0,
  };
}

export interface StudioDateOption {
  iso: string;
  weekday: string;
  dayNum: string;
  monthShort: string;
}

/**
 * Generates the next `count` open studio days (Tue–Sat).
 */
export function getAvailableStudioDates(
  baseDate: Date = new Date(),
  count = 6
): StudioDateOption[] {
  const days: StudioDateOption[] = [];
  const cursor = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate()
  );

  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];

  while (days.length < count) {
    const dow = cursor.getDay();
    // Open Tuesday (2) through Saturday (6)
    if (dow >= 2 && dow <= 6) {
      const yyyy = cursor.getFullYear();
      const mm = String(cursor.getMonth() + 1).padStart(2, '0');
      const dd = String(cursor.getDate()).padStart(2, '0');
      days.push({
        iso: `${yyyy}-${mm}-${dd}`,
        weekday: weekdays[dow],
        dayNum: dd,
        monthShort: months[cursor.getMonth()],
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

/**
 * Deterministically returns unavailable slots for a given date + any active user bookings.
 */
export function getTakenSlotsForDate(
  dateISO: string,
  appointments: Appointment[]
): string[] {
  const daySeed = dateISO
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const taken = new Set<string>();
  const presetTaken = [
    ['10:00', '14:00'],
    ['11:00', '15:30'],
    ['09:00', '17:00'],
  ];
  for (const slot of presetTaken[daySeed % presetTaken.length]) {
    taken.add(slot);
  }

  for (const appt of appointments) {
    if (appt.dateISO === dateISO && appt.status === 'upcoming') {
      taken.add(appt.timeSlot);
    }
  }

  return Array.from(taken);
}

export function filterAndSortProducts(
  products: StoreProduct[],
  category: ProductCategory,
  searchQuery: string,
  sortBy: ProductSortOption
): StoreProduct[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filtered = products.filter((product) => {
    const matchesCategory =
      category === 'All' || product.category === category;
    const matchesQuery =
      normalizedQuery.length === 0 ||
      product.name.toLowerCase().includes(normalizedQuery) ||
      product.category.toLowerCase().includes(normalizedQuery) ||
      product.shortDesc.toLowerCase().includes(normalizedQuery);
    return matchesCategory && matchesQuery;
  });

  const sorted = [...filtered];
  if (sortBy === 'price-asc') {
    sorted.sort((a, b) => a.priceFCFA - b.priceFCFA);
  } else if (sortBy === 'price-desc') {
    sorted.sort((a, b) => b.priceFCFA - a.priceFCFA);
  }
  return sorted;
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  return [hours, minutes, seconds]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}

export function isValidCameroonPhone(input: string): boolean {
  const cleaned = input.replace(/[\s-]/g, '');
  return /^\+2376\d{8}$/.test(cleaned);
}

export function getAdminPortalPath(): string {
  const raw =
    typeof import.meta !== 'undefined' &&
    typeof (import.meta as { env?: Record<string, string> }).env
      ?.VITE_ADMIN_PORTAL_PATH === 'string'
      ? (import.meta as { env: Record<string, string> }).env.VITE_ADMIN_PORTAL_PATH.trim()
      : '';
  const cleaned = raw.replace(/\/+$/, '');
  if (!cleaned || cleaned === '/admin' || cleaned.startsWith('/admin/')) {
    return '/studio-console-tp';
  }
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

export function parseAppRoute(pathname: string): ParsedRoute {
  const trimmed = pathname.replace(/\/+$/, '') || '/';
  const adminPath = getAdminPortalPath();
  // Never expose /admin — only match the private portal path
  if (trimmed === adminPath || trimmed.startsWith(`${adminPath}/`)) {
    return { page: 'admin' };
  }
  if (trimmed === '/profile' || trimmed.startsWith('/profile/')) {
    return { page: 'profile' };
  }
  if (trimmed === '/store') {
    return { page: 'store' };
  }
  if (trimmed.startsWith('/store/')) {
    const slug = decodeURIComponent(trimmed.slice('/store/'.length)).trim();
    if (slug.length > 0 && !slug.includes('/')) {
      return { page: 'product', slug };
    }
    return { page: 'store' };
  }
  return { page: 'landing' };
}

export function findProductBySlug(
  products: StoreProduct[],
  slug: string
): StoreProduct | null {
  return products.find((p) => p.id === slug) ?? null;
}

export function getRecommendedProducts(
  products: StoreProduct[],
  excludeSlug: string,
  count = 3
): StoreProduct[] {
  const current = findProductBySlug(products, excludeSlug);
  const others = products.filter((p) => p.id !== excludeSlug);
  // Prioritize complementary categories first so the ritual feels curated
  const complementary = current
    ? [
        ...others.filter((p) => p.category !== current.category),
        ...others.filter((p) => p.category === current.category),
      ]
    : others;
  return complementary.slice(0, count);
}

export function toggleWishlistItem(
  wishlist: string[],
  productId: string
): string[] {
  if (wishlist.includes(productId)) {
    return wishlist.filter((id) => id !== productId);
  }
  return [...wishlist, productId];
}

export function filterBookingServices(
  services: ServiceItem[],
  query: string
): ServiceItem[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return services;

  return services.filter(
    (service) =>
      service.name.toLowerCase().includes(normalized) ||
      service.category.toLowerCase().includes(normalized) ||
      service.description.toLowerCase().includes(normalized) ||
      service.protocol.some((step) => step.toLowerCase().includes(normalized))
  );
}

export function getNextAvailableStudioSlot(
  dates: StudioDateOption[],
  allSlots: string[],
  appointments: Appointment[],
  todayISO: string
): { dayLabel: string; timeSlot: string } | null {
  for (const date of dates) {
    const taken = getTakenSlotsForDate(date.iso, appointments);
    const openSlot = allSlots.find((slot) => !taken.includes(slot));
    if (openSlot) {
      const dayLabel =
        date.iso === todayISO
          ? 'Today'
          : `${date.weekday} ${date.dayNum} ${date.monthShort}`;
      return { dayLabel, timeSlot: openSlot };
    }
  }
  return null;
}

export interface ServiceStackWindow {
  index: number;
  enterStart: number;
  enterEnd: number;
  coverStart: number;
  coverEnd: number;
}

/**
 * Computes evenly spaced scrollYProgress interpolation windows across [0.02..0.94]
 * so ALL cards (including Card 01) enter smoothly on scroll with generous travel
 * duration and calm reading plateaus between cards.
 */
export function getServiceStackWindows(
  totalCards: number
): ServiceStackWindow[] {
  if (totalCards <= 0) return [];
  if (totalCards === 1) {
    return [
      {
        index: 0,
        enterStart: 0.05,
        enterEnd: 0.45,
        coverStart: 1,
        coverEnd: 1,
      },
    ];
  }

  const rangeStart = 0.02;
  const rangeEnd = 0.94;
  const stride = (rangeEnd - rangeStart) / totalCards;
  const travelDuration = stride * 0.72;

  const enterWindows = Array.from({ length: totalCards }, (_, i) => {
    const enterStart = Number((rangeStart + i * stride).toFixed(4));
    const enterEnd = Number((enterStart + travelDuration).toFixed(4));
    return { enterStart, enterEnd };
  });

  return enterWindows.map((win, i) => {
    const next = enterWindows[i + 1];
    return {
      index: i,
      enterStart: win.enterStart,
      enterEnd: win.enterEnd,
      coverStart: next ? next.enterStart : 1,
      coverEnd: next ? next.enterEnd : 1,
    };
  });
}

/**
 * Returns the cascading horizontal (x) and downward (y) pixel offsets for card `index`.
 */
export function getServiceCardOffset(
  index: number,
  isDesktop: boolean
): { x: number; y: number } {
  const safeIdx = Math.max(0, index);
  return isDesktop
    ? { x: safeIdx * 56, y: safeIdx * 8 }
    : { x: safeIdx * 12, y: safeIdx * 6 };
}

/**
 * Returns the 0-based index of the foreground service card at a given scroll progress [0..1].
 */
export function getActiveServiceStackIndex(
  progress: number,
  totalCards: number
): number {
  if (totalCards <= 1) return 0;
  const clamped = Math.max(0, Math.min(1, progress));
  const windows = getServiceStackWindows(totalCards);
  let active = 0;
  for (let i = 1; i < windows.length; i++) {
    const midpoint = (windows[i].enterStart + windows[i].enterEnd) / 2;
    if (clamped >= midpoint) {
      active = i;
    }
  }
  return active;
}

/**
 * Shows the header shopping bag icon only on store catalog and product detail routes,
 * keeping the landing page navbar uncluttered.
 */
export function shouldShowHeaderCart(route: AppRoute): boolean {
  return route === '/store' || route.startsWith('/store/');
}

export interface TestimonialScrollWindow {
  index: number;
  start: number;
  end: number;
  linesStart: number;
  linesEnd: number;
  textStart: number;
  textEnd: number;
  profileStart: number;
  profileEnd: number;
}

/**
 * Splits scrollYProgress [0.05..0.95] into sequential windows per testimonial card
 * (e.g. for 3 cards: [0.05..0.35], [0.35..0.65], [0.65..0.95]), each subdivided into:
 * - Step A (0%–35%): 4 overhanging border lines crossing + corner "+" + white surface
 * - Step B (35%–75%): rating/date/quote mark + word-by-word progressive text reveal
 * - Step C (75%–100%): client profile rising from below
 */
export function getTestimonialScrollWindows(
  totalCards: number
): TestimonialScrollWindow[] {
  if (totalCards <= 0) return [];
  const rangeStart = 0.05;
  const rangeEnd = 0.95;
  const stride = (rangeEnd - rangeStart) / totalCards;

  return Array.from({ length: totalCards }, (_, index) => {
    const start = Number((rangeStart + index * stride).toFixed(4));
    const end = Number((rangeStart + (index + 1) * stride).toFixed(4));
    const span = end - start;
    const linesEnd = Number((start + span * 0.35).toFixed(4));
    const textEnd = Number((start + span * 0.75).toFixed(4));

    return {
      index,
      start,
      end,
      linesStart: start,
      linesEnd,
      textStart: linesEnd,
      textEnd,
      profileStart: textEnd,
      profileEnd: end,
    };
  });
}

/**
 * Computes the scroll progress sub-range [start, end] for revealing word `wordIndex`
 * of `totalWords` smoothly inside [wordsStart, wordsEnd].
 */
export function getTestimonialWordRange(
  wordsStart: number,
  wordsEnd: number,
  wordIndex: number,
  totalWords: number
): [number, number] {
  if (totalWords <= 1 || wordsEnd <= wordsStart) {
    return [wordsStart, Math.max(wordsEnd, wordsStart + 0.001)];
  }
  const safeIdx = Math.max(0, Math.min(totalWords - 1, wordIndex));
  const span = wordsEnd - wordsStart;
  const step = span / totalWords;
  const start = Number((wordsStart + safeIdx * step).toFixed(5));
  // Slight overlap (1.35x step) gives an ink-flow typing feel while finishing strictly by wordsEnd
  const end = Number(
    Math.min(wordsEnd, start + Math.max(step * 1.35, 0.004)).toFixed(5)
  );
  return [start, Math.max(end, Number((start + 0.001).toFixed(5)))];
}

/**
 * Calculates the promotional price in FCFA from a base price and discount percentage.
 */
export function calculatePromoPriceFCFA(
  basePriceFCFA: number,
  discountPercent: number
): number {
  const safeBase = Math.max(0, Math.round(basePriceFCFA));
  const safePct = Math.max(0, Math.min(90, Math.round(discountPercent)));
  if (safePct === 0) return safeBase;
  return Math.max(0, Math.round((safeBase * (100 - safePct)) / 100));
}

/**
 * Checks if a promotion is currently active (enabled, has remaining promo stock, and not expired).
 */
export function isPromotionCurrentlyActive(
  promo: StorePromotion,
  nowMs: number = Date.now()
): boolean {
  if (!promo.active) return false;
  if (promo.promoStockRemaining <= 0) return false;
  const expiresMs = Date.parse(promo.expiresAtISO);
  if (Number.isFinite(expiresMs) && expiresMs <= nowMs) return false;
  return promo.discountPercent > 0;
}

/**
 * Applies active promotions to base catalog products so /store, /store/:slug, and CartDrawer
 * reflect real-time discounts, struck-through original prices, and promo badges.
 * Product-specific promotions take precedence over global flash offers; if multiple match,
 * the highest discount wins.
 */
export function applyPromotionsToProducts(
  products: StoreProduct[],
  promotions: StorePromotion[],
  nowMs: number = Date.now()
): EffectiveStoreProduct[] {
  const activePromos = promotions.filter((p) =>
    isPromotionCurrentlyActive(p, nowMs)
  );
  const globalPromos = activePromos.filter((p) => p.targetType === 'global');

  return products.map((product) => {
    const basePriceFCFA = product.priceFCFA;
    const productPromos = activePromos.filter(
      (p) => p.targetType === 'product' && p.productId === product.id
    );

    const candidateList =
      productPromos.length > 0 ? productPromos : globalPromos;

    if (candidateList.length === 0) {
      return {
        ...product,
        basePriceFCFA,
        priceFCFA: basePriceFCFA,
        originalPriceFCFA: undefined,
        tag: product.tag === 'PROMO' ? undefined : product.tag,
        isFastDeal: false,
      };
    }

    const bestPromo = candidateList.reduce((best, curr) =>
      curr.discountPercent > best.discountPercent ? curr : best
    );

    const discountedPrice = calculatePromoPriceFCFA(
      basePriceFCFA,
      bestPromo.discountPercent
    );

    return {
      ...product,
      basePriceFCFA,
      priceFCFA: discountedPrice,
      originalPriceFCFA: basePriceFCFA,
      tag: 'PROMO',
      promoDiscountPct: bestPromo.discountPercent,
      activePromoId: bestPromo.id,
      promoTitle: bestPromo.title,
      promoStockLimit: bestPromo.promoStockLimit,
      promoStockRemaining: bestPromo.promoStockRemaining,
      promoExpiresAtISO: bestPromo.expiresAtISO,
      isFastDeal: true,
    };
  });
}

/**
 * Resolves the primary Fast Deal to feature in the /store banner.
 * Picks the newest active promotion (list order, newest first) paired with its target product
 * (or the first product in stock for a Global Flash Offer).
 */
export function getActiveFastDeal(
  effectiveProducts: EffectiveStoreProduct[],
  promotions: StorePromotion[],
  nowMs: number = Date.now()
): ActiveFastDeal | null {
  const activePromos = promotions.filter((p) =>
    isPromotionCurrentlyActive(p, nowMs)
  );

  for (const promo of activePromos) {
    if (promo.targetType === 'product' && promo.productId) {
      const target = effectiveProducts.find((p) => p.id === promo.productId);
      if (target) {
        return { promotion: promo, product: target };
      }
    } else if (promo.targetType === 'global') {
      const featured =
        effectiveProducts.find((p) => p.stock > 0) ?? effectiveProducts[0];
      if (featured) {
        return { promotion: promo, product: featured };
      }
    }
  }

  return null;
}

/**
 * Computes remaining whole seconds until an ISO expiration timestamp.
 */
export function getRemainingSecondsFromISO(
  expiresAtISO: string,
  nowMs: number = Date.now()
): number {
  const targetMs = Date.parse(expiresAtISO);
  if (!Number.isFinite(targetMs)) return 0;
  return Math.max(0, Math.floor((targetMs - nowMs) / 1000));
}

/**
 * Generates a unique URL-friendly slug for newly created store products.
 */
export function slugifyProductName(
  name: string,
  existingIds: string[]
): string {
  const base =
    name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'studio-product';

  if (!existingIds.includes(base)) return base;
  let suffix = 2;
  while (existingIds.includes(`${base}-${suffix}`)) {
    suffix += 1;
  }
  return `${base}-${suffix}`;
}
