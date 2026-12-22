import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { ArrowLeft, Search, Timer } from 'lucide-react';
import { STORE_HERO_IMAGE } from '../data/catalog';
import { ProductCategory, ProductSortOption } from '../types';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import {
  filterAndSortProducts,
  formatCountdown,
  formatFCFA,
  getRemainingSecondsFromISO,
} from '../utils/logic';
import { ProductVisual } from './ProductVisual';
import { MinimalProductCard } from './MinimalProductCard';

interface StorePageProps {
  onBackToServices: () => void;
  onScrollToCatalog: () => void;
  onSelectProduct: (slug: string) => void;
}

const STORE_CATEGORIES: ProductCategory[] = [
  'All',
  'Beard Care',
  'Hair Styling',
  'Shampoos & Wash',
  'Tools & Kits',
];

export function StorePage({
  onBackToServices,
  onScrollToCatalog,
  onSelectProduct,
}: StorePageProps) {
  const { addToCart, effectiveProducts, activeFastDeal } = useStore();
  const { t, localizeProduct, localizeCategory } = useLanguage();
  const heroRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  // Matching PowerPoint-style geometry morph into the Fast Deals & Product Catalog below
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, 0.945]);
  const heroRadius = useTransform(scrollYProgress, [0, 1], [0, 28]);
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '10%']);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.01, 1.07]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -44]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.18]);

  const [activeCategory, setActiveCategory] = useState<ProductCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<ProductSortOption>('featured');
  const [fastDealAdded, setFastDealAdded] = useState(false);

  const activeExpiresISO = activeFastDeal?.promotion.expiresAtISO ?? null;
  const [secondsLeft, setSecondsLeft] = useState(() =>
    activeExpiresISO ? getRemainingSecondsFromISO(activeExpiresISO) : 0
  );

  useEffect(() => {
    if (!activeExpiresISO) {
      setSecondsLeft(0);
      return;
    }
    const updateRemaining = () => {
      setSecondsLeft(getRemainingSecondsFromISO(activeExpiresISO));
    };
    updateRemaining();
    const interval = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(interval);
  }, [activeExpiresISO]);

  const localizedProducts = useMemo(
    () => effectiveProducts.map((p) => localizeProduct(p)),
    [effectiveProducts, localizeProduct]
  );

  const localizedFastDealProduct = useMemo(
    () => (activeFastDeal ? localizeProduct(activeFastDeal.product) : null),
    [activeFastDeal, localizeProduct]
  );

  const visibleProducts = useMemo(
    () =>
      filterAndSortProducts(
        localizedProducts,
        activeCategory,
        searchQuery,
        sortBy
      ),
    [localizedProducts, activeCategory, searchQuery, sortBy]
  );

  const handleFastDealAdd = (productId: string) => {
    addToCart(productId, 1);
    setFastDealAdded(true);
    window.setTimeout(() => {
      setFastDealAdded(false);
    }, 1200);
  };

  return (
    <main className="min-h-screen bg-[#F8F6F2] pb-24">
      {/* Full-Bleed Split-Composition Store Hero (90vh) */}
      <section
        ref={heroRef}
        aria-label={t.store.heroAria}
        className="relative w-full h-[90vh] min-h-[600px] bg-[#F8F6F2]"
      >
        <motion.div
          style={{
            scale: heroScale,
            borderRadius: heroRadius,
          }}
          className="relative w-full h-full overflow-hidden bg-[#DDD5C9] origin-center will-change-transform"
        >
          {/* Full-bleed studio photograph: products cleanly arranged on right, open warm stone space on left */}
          <motion.div
            style={{ y: bgY, scale: bgScale }}
            className="absolute inset-0 w-full h-full will-change-transform"
          >
            <img
              src={STORE_HERO_IMAGE}
              alt={t.store.heroAlt}
              referrerPolicy="no-referrer"
              fetchPriority="high"
              decoding="async"
              className="w-full h-full object-cover object-[78%_52%] md:object-right"
            />
            {/* Delicate left-side warm stone veil preserving readability on narrow screens while keeping right-side products crisp */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#EFECE6]/92 via-[#EFECE6]/68 to-transparent lg:from-[#EFECE6]/58 lg:via-[#EFECE6]/22 lg:to-transparent"
            />
          </motion.div>

          {/* Subtle Architectural Grid Guides + Corner Asterisk matching Landing Hero */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 max-w-[1360px] mx-auto px-6 lg:px-10"
          >
            <div className="w-full h-full grid grid-cols-4 border-x border-[#23211E]/[0.07]">
              <div className="border-r border-[#23211E]/[0.06]" />
              <div className="border-r border-[#23211E]/[0.06]" />
              <div className="border-r border-[#23211E]/[0.06]" />
              <div />
            </div>
            <span className="absolute top-24 right-8 lg:right-12 text-[#23211E]/45 text-lg font-light select-none">
              *
            </span>
          </div>

          {/* Left-Side Printed Typography & HUD Anchors */}
          <motion.div
            style={{ y: contentY, opacity: contentOpacity }}
            className="relative z-10 h-full max-w-[1360px] mx-auto px-6 lg:px-10 pt-24 pb-10 sm:pb-14 flex flex-col justify-between will-change-transform"
          >
            {/* Top Breadcrumb & Micro-Label */}
            <div className="flex flex-wrap items-center gap-3 text-[11px] sm:text-xs font-mono tracking-[0.12em] uppercase text-[#68635C]">
              <button
                type="button"
                onClick={onBackToServices}
                className="inline-flex items-center gap-1.5 font-semibold text-[#23211E] hover:text-[#14452F] transition-colors focus-visible:outline-2 focus-visible:outline-[#14452F] rounded-md"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t.store.backToSalon}</span>
              </button>
              <span aria-hidden="true" className="text-[#23211E]/25">
                |
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#23211E]/80">
                <span aria-hidden="true" className="text-[#14452F]">
                  •
                </span>
                {t.store.storeEyebrow}
              </span>
            </div>

            {/* Center-Left Editorial Headline & CTA Row */}
            <div className="max-w-[540px] my-auto py-8">
              <h1 className="text-[#23211E] font-semibold tracking-[-0.036em] leading-[0.98] text-[clamp(2.75rem,5.5vw,4.85rem)] [text-wrap:balance]">
                {t.store.headlineLine1}
                <br />
                {t.store.headlineLine2}
              </h1>

              <p className="mt-5 text-[15.5px] sm:text-[16.5px] leading-[1.6] text-[#4E4A44] max-w-[460px]">
                {t.store.heroDesc}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={onScrollToCatalog}
                  className="h-12 px-6 rounded-xl bg-[#23211E] hover:bg-[#14452F] active:scale-[0.99] text-white text-[14px] font-semibold tracking-tight inline-flex items-center gap-3 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14452F]"
                >
                  <span>{t.store.shopCta}</span>
                  <span aria-hidden="true" className="text-base leading-none">
                    ↓
                  </span>
                </button>

                <span className="h-12 px-4 rounded-xl bg-[#EAF3EE] border border-[#C5DDD0] text-[#0D3322] text-xs sm:text-[12.5px] font-mono tabular-nums font-semibold inline-flex items-center whitespace-nowrap">
                  {t.store.rateBadge}
                </span>
              </div>
            </div>

            {/* Bottom-Left Subtle Fulfillment Micro-Line */}
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-[#68635C]">
              <span>{t.store.pickupNote}</span>
              <span aria-hidden="true">·</span>
              <span>{t.store.deliveryNote}</span>
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* Prolonged Light Canvas: Fast Deals Banner + Store Catalog */}
      <div className="max-w-[1360px] mx-auto px-6 lg:px-10 pt-14 sm:pt-20">
        {/* Fast Deals Banner (dynamically synced with Admin Promotions) */}
        {activeFastDeal && localizedFastDealProduct && (
          <section
            aria-label={t.store.fastDealAria}
            data-testid="store-fast-deal-banner"
            className="rounded-2xl bg-[#EFECE6] border border-[#23211E]/10 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center gap-5 flex-1 min-w-0">
              <a
                href={`/store/${localizedFastDealProduct.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectProduct(localizedFastDealProduct.id);
                }}
                className="group w-full sm:w-28 h-24 rounded-xl overflow-hidden border border-[#23211E]/10 shrink-0 block"
              >
                <ProductVisual
                  product={localizedFastDealProduct}
                  className="w-full h-full"
                />
              </a>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#14452F] text-white font-semibold tracking-[0.08em] uppercase text-[11px] font-mono tabular-nums">
                    {activeFastDeal.promotion.targetType === 'global'
                      ? t.store.globalFlash(
                          activeFastDeal.promotion.discountPercent
                        )
                      : t.store.fastDealTag(
                          activeFastDeal.promotion.discountPercent
                        )}
                  </span>
                  <span aria-hidden="true" className="text-[#68635C]">
                    /
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums font-medium text-[#23211E]">
                    <Timer className="w-3.5 h-3.5 text-[#14452F]" />
                    {t.store.expiresIn} {formatCountdown(secondsLeft)}
                  </span>
                  <span aria-hidden="true" className="text-[#68635C]">
                    /
                  </span>
                  <span className="font-mono tabular-nums text-[#68635C]">
                    {activeFastDeal.promotion.promoStockRemaining} /{' '}
                    {activeFastDeal.promotion.promoStockLimit}{' '}
                    {t.store.remainingPieces}
                  </span>
                </div>

                <h2 className="mt-2 text-lg sm:text-xl font-semibold tracking-[-0.02em] text-[#23211E]">
                  <a
                    href={`/store/${localizedFastDealProduct.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectProduct(localizedFastDealProduct.id);
                    }}
                    className="hover:text-[#14452F] transition-colors"
                  >
                    {activeFastDeal.promotion.title} —{' '}
                    {localizedFastDealProduct.name}
                  </a>
                </h2>
                <p className="mt-1 text-[13.5px] text-[#68635C] max-w-xl line-clamp-2">
                  {localizedFastDealProduct.shortDesc}
                </p>

                {/* Promo Stock Progress Bar */}
                <div className="mt-3 max-w-sm">
                  <div className="h-1.5 w-full rounded-full bg-[#23211E]/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#14452F] transition-all duration-300"
                      style={{
                        width: `${Math.max(
                          6,
                          Math.min(
                            100,
                            Math.round(
                              (activeFastDeal.promotion.promoStockRemaining /
                                Math.max(
                                  1,
                                  activeFastDeal.promotion.promoStockLimit
                                )) *
                                100
                            )
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex sm:flex-row items-center justify-between lg:justify-end gap-5 shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 border-[#23211E]/10">
              <div className="text-left lg:text-right">
                <div className="flex items-baseline gap-2.5 lg:justify-end">
                  <span className="text-xl font-semibold font-mono tabular-nums text-[#23211E]">
                    {formatFCFA(localizedFastDealProduct.priceFCFA)}
                  </span>
                  {localizedFastDealProduct.originalPriceFCFA && (
                    <span className="text-xs font-mono tabular-nums text-[#68635C] line-through">
                      {formatFCFA(localizedFastDealProduct.originalPriceFCFA)}
                    </span>
                  )}
                </div>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => handleFastDealAdd(localizedFastDealProduct.id)}
                className={`h-11 min-w-[138px] px-5 rounded-xl text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14452F] ${
                  fastDealAdded
                    ? 'bg-[#16A34A]'
                    : 'bg-[#14452F] hover:bg-[#0D3322]'
                }`}
              >
                {fastDealAdded ? (
                  <span>{t.store.added}</span>
                ) : (
                  <span>{t.store.quickAdd}</span>
                )}
              </motion.button>
            </div>
          </section>
        )}

        {/* Catalog Controls: Morphing Category Tabs + Search + Sort */}
        <div
          id="store-catalog"
          className="mt-10 scroll-mt-24 flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-6 border-b border-[#23211E]/10"
        >
          {/* Morphing Category Tabs */}
          <div
            role="tablist"
            aria-label={t.store.filterAria}
            className="inline-flex items-center gap-1 p-1.5 rounded-xl bg-[#EFECE6] border border-[#23211E]/8 overflow-x-auto max-w-full"
          >
            {STORE_CATEGORIES.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(category)}
                  className={`relative px-4 py-2 text-[13px] font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#14452F] ${
                    isActive
                      ? 'text-white'
                      : 'text-[#68635C] hover:text-[#23211E]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="store-filter-pill"
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 34,
                      }}
                      className="absolute inset-0 rounded-lg bg-[#14452F]"
                    />
                  )}
                  <span className="relative z-10">
                    {localizeCategory(category)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search Input & Sort Select */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <label htmlFor="store-search" className="sr-only">
                {t.store.searchLabel}
              </label>
              <Search className="w-4 h-4 text-[#68635C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="store-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.store.searchPlaceholder}
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-[#23211E]/12 text-[13.5px] text-[#23211E] placeholder:text-[#68635C]/70 focus:outline-none focus:border-[#14452F]"
              />
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="store-sort"
                className="text-xs font-medium text-[#68635C] whitespace-nowrap"
              >
                {t.store.sortBy}
              </label>
              <select
                id="store-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ProductSortOption)}
                className="h-11 px-3.5 rounded-xl bg-white border border-[#23211E]/12 text-[13.5px] font-medium text-[#23211E] focus:outline-none focus:border-[#14452F]"
              >
                <option value="featured">{t.store.sortFeatured}</option>
                <option value="price-asc">{t.store.sortAsc}</option>
                <option value="price-desc">{t.store.sortDesc}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        {visibleProducts.length === 0 ? (
          <div className="mt-14 py-16 px-6 rounded-2xl bg-white border border-[#23211E]/10 text-center">
            <p className="text-lg font-semibold text-[#23211E]">
              {t.store.emptyTitle}
            </p>
            <p className="mt-2 text-sm text-[#68635C]">{t.store.emptyDesc}</p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('All');
                setSearchQuery('');
              }}
              className="mt-5 h-10 px-5 rounded-xl bg-[#23211E] text-white text-xs font-semibold hover:bg-[#35322D] transition-colors"
            >
              {t.store.resetFilters}
            </button>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
            <AnimatePresence mode="popLayout">
              {visibleProducts.map((product) => (
                <motion.div
                  key={product.id}
                  layout
                  initial={{ opacity: 0, y: 12, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                >
                  <MinimalProductCard
                    product={product}
                    onSelectProduct={onSelectProduct}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </main>
  );
}
