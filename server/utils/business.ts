import type { Product, Promotion } from '@prisma/client';

export const POINTS_STEP = 10;
export const FCFA_PER_POINT = 10; // 10 PTS = 100 FCFA
export const LOYALTY_FCFA_PER_EARNED_POINT = 100; // 1 PT earned per 100 FCFA

export function calculateLoyaltyPointsFromAmount(amountFCFA: number): number {
  if (!Number.isFinite(amountFCFA) || amountFCFA <= 0) return 0;
  return Math.floor(Math.round(amountFCFA) / LOYALTY_FCFA_PER_EARNED_POINT);
}

export function calculatePromoPriceFCFA(
  basePriceFCFA: number,
  discountPercent: number
): number {
  const safeBase = Math.max(0, Math.round(basePriceFCFA));
  const safePct = Math.max(0, Math.min(90, Math.round(discountPercent)));
  if (safePct === 0) return safeBase;
  return Math.max(0, Math.round((safeBase * (100 - safePct)) / 100));
}

export function isPromotionCurrentlyActive(
  promo: Pick<Promotion, 'active' | 'promoStockRemaining' | 'expiresAtISO' | 'discountPercent'>,
  nowMs: number = Date.now()
): boolean {
  if (!promo.active) return false;
  if (promo.promoStockRemaining <= 0) return false;
  const expiresMs = Date.parse(promo.expiresAtISO);
  if (Number.isFinite(expiresMs) && expiresMs <= nowMs) return false;
  return promo.discountPercent > 0;
}

export interface ComputedProduct {
  id: string;
  name: string;
  category: string;
  volume: string;
  basePriceFCFA: number;
  priceFCFA: number;
  originalPriceFCFA?: number;
  points: number;
  stock: number;
  tag?: 'PROMO' | 'BESTSELLER';
  bestseller: boolean;
  shortDesc: string;
  ingredients: string[];
  barberTip: string;
  image?: string;
  artworkVariant?: string;
  isFastDeal: boolean;
  promoDiscountPct?: number;
  activePromoId?: string;
  promoTitle?: string;
  promoStockLimit?: number;
  promoStockRemaining?: number;
  promoExpiresAtISO?: string;
}

export function applyPromotionsToProducts(
  products: Product[],
  promotions: Promotion[],
  nowMs: number = Date.now()
): ComputedProduct[] {
  const activePromos = promotions.filter((p) =>
    isPromotionCurrentlyActive(p, nowMs)
  );
  const globalPromos = activePromos.filter((p) => p.targetType === 'global');

  return products.map((product) => {
    const basePriceFCFA = product.priceFCFA;
    const productPromos = activePromos.filter(
      (p) => p.targetType === 'product' && p.productId === product.id
    );
    const candidates = productPromos.length > 0 ? productPromos : globalPromos;

    const baseShape: ComputedProduct = {
      id: product.id,
      name: product.name,
      category: product.category,
      volume: product.volume,
      basePriceFCFA,
      priceFCFA: basePriceFCFA,
      points: product.points,
      stock: product.stock,
      tag: product.bestseller ? 'BESTSELLER' : undefined,
      bestseller: product.bestseller,
      shortDesc: product.shortDesc,
      ingredients: product.ingredients,
      barberTip: product.barberTip,
      image: product.image ?? undefined,
      artworkVariant: product.artworkVariant ?? undefined,
      isFastDeal: false,
    };

    if (candidates.length === 0) {
      return baseShape;
    }

    const best = candidates.reduce((acc, curr) =>
      curr.discountPercent > acc.discountPercent ? curr : acc
    );
    const discountedPrice = calculatePromoPriceFCFA(
      basePriceFCFA,
      best.discountPercent
    );

    return {
      ...baseShape,
      priceFCFA: discountedPrice,
      originalPriceFCFA: basePriceFCFA,
      tag: 'PROMO',
      promoDiscountPct: best.discountPercent,
      activePromoId: best.id,
      promoTitle: best.title,
      promoStockLimit: best.promoStockLimit,
      promoStockRemaining: best.promoStockRemaining,
      promoExpiresAtISO: best.expiresAtISO,
      isFastDeal: true,
    };
  });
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

/**
 * Formats integer FCFA amount as a decimal string required by SasPay ("2500.00").
 */
export function toSasPayDecimalAmount(amountFCFA: number): string {
  const safe = Math.max(0, Math.round(amountFCFA));
  return `${safe}.00`;
}

export function computeInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'TP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatMemberSince(date: Date = new Date()): string {
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  return `${months[date.getMonth()]} ${date.getFullYear()}`;
}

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
