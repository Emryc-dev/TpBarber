import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ChevronDown,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import {
  findProductBySlug,
  formatFCFA,
  getRecommendedProducts,
} from '../utils/logic';
import { ProductVisual } from './ProductVisual';
import { MinimalProductCard } from './MinimalProductCard';

interface ProductDetailPageProps {
  slug: string;
  onBackToStore: () => void;
  onSelectProduct: (slug: string) => void;
}

export function ProductDetailPage({
  slug,
  onBackToStore,
  onSelectProduct,
}: ProductDetailPageProps) {
  const { wishlist, toggleWishlist, addToCart, effectiveProducts } = useStore();
  const { t, localizeProduct, localizeCategory } = useLanguage();
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [openSection, setOpenSection] = useState<'ingredients' | 'tip' | null>(
    'ingredients'
  );
  const feedbackTimerRef = useRef<number | null>(null);

  const rawProduct = useMemo(
    () =>
      effectiveProducts.find((p) => p.id === slug) ??
      (findProductBySlug(effectiveProducts, slug) as
        | (typeof effectiveProducts)[number]
        | null),
    [effectiveProducts, slug]
  );

  const product = useMemo(
    () => (rawProduct ? localizeProduct(rawProduct) : null),
    [rawProduct, localizeProduct]
  );

  const recommendedProducts = useMemo(
    () =>
      getRecommendedProducts(effectiveProducts, slug, 3).map((item) =>
        localizeProduct(item)
      ),
    [effectiveProducts, slug, localizeProduct]
  );

  useEffect(() => {
    setQuantity(1);
    setAddedFeedback(false);
    setOpenSection('ingredients');
    return () => {
      if (feedbackTimerRef.current) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, [slug]);

  if (!product) {
    return (
      <main className="min-h-[75vh] bg-[#F8F6F2] pt-32 pb-24">
        <div className="max-w-[960px] mx-auto px-6 lg:px-10 text-center">
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#68635C]">
            {t.pdp.shopLabel}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-[#23211E]">
            {t.pdp.notFoundTitle}
          </h1>
          <p className="mt-2 text-sm text-[#68635C]">{t.pdp.notFoundDesc}</p>
          <button
            type="button"
            onClick={onBackToStore}
            className="mt-7 h-11 px-6 rounded-xl bg-[#14452F] hover:bg-[#0D3322] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.pdp.backToStore}</span>
          </button>
        </div>
      </main>
    );
  }

  const isWishlisted = wishlist.includes(product.id);
  const promoPct = product.originalPriceFCFA
    ? Math.round(
        ((product.originalPriceFCFA - product.priceFCFA) /
          product.originalPriceFCFA) *
          100
      )
    : null;

  const handleAddToCart = () => {
    addToCart(product.id, quantity);
    setAddedFeedback(true);
    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setAddedFeedback(false);
    }, 1200);
  };

  return (
    <main className="min-h-screen bg-[#F8F6F2] pt-24 sm:pt-28 pb-24">
      <div className="max-w-[1360px] mx-auto px-6 lg:px-10">
        {/* Top Breadcrumb */}
        <nav
          aria-label={t.pdp.breadcrumbAria}
          className="flex flex-wrap items-center gap-3 text-xs font-mono tracking-[0.1em] uppercase text-[#68635C] pb-7 border-b border-[#23211E]/10"
        >
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-2 font-semibold text-[#23211E] hover:text-[#14452F] transition-colors focus-visible:outline-2 focus-visible:outline-[#14452F] rounded-md"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.pdp.backToStore}</span>
          </button>
          <span aria-hidden="true" className="text-[#23211E]/25">
            /
          </span>
          <span className="text-[#68635C]">
            {localizeCategory(product.category)}
          </span>
          <span aria-hidden="true" className="text-[#23211E]/25 hidden sm:inline">
            /
          </span>
          <span className="text-[#23211E]/85 hidden sm:inline truncate max-w-xs">
            {product.name}
          </span>
        </nav>

        {/* Balanced 2-Column Product Showcase */}
        <div className="mt-8 sm:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Column: Large HD Product Presentation on #EFECE6 */}
          <div className="lg:col-span-6 lg:sticky lg:top-28">
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="relative aspect-[4/5] w-full max-h-[680px] rounded-2xl overflow-hidden bg-[#EFECE6] border border-[#23211E]/10"
            >
              <ProductVisual
                product={product}
                disableHoverZoom
                priority
                className="w-full h-full"
              />

              {/* Optional Promo Tag */}
              {(promoPct || product.tag === 'PROMO') && (
                <span className="absolute top-4 left-4 z-10 px-3 py-1 rounded-lg bg-[#14452F] text-white text-xs font-mono tabular-nums font-semibold tracking-[0.06em] uppercase shadow-xs">
                  {promoPct ? `Promo · -${promoPct}%` : 'Promo'}
                </span>
              )}

              {/* Favorites Heart Button (#16A34A emerald green) */}
              <motion.button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                whileTap={{ scale: 0.88 }}
                aria-pressed={isWishlisted}
                aria-label={
                  isWishlisted
                    ? t.pdp.removeWishlist(product.name)
                    : t.pdp.addWishlist(product.name)
                }
                className={`absolute top-4 right-4 z-10 h-11 w-11 rounded-full flex items-center justify-center backdrop-blur-md border transition-colors focus-visible:outline-2 focus-visible:outline-[#14452F] ${
                  isWishlisted
                    ? 'bg-white/95 border-[#16A34A]/35 shadow-[0_6px_18px_rgba(22,163,74,0.2)]'
                    : 'bg-white/90 hover:bg-white border-[#23211E]/12 shadow-[0_4px_14px_rgba(35,33,30,0.08)]'
                }`}
              >
                <motion.span
                  key={isWishlisted ? 'pdp-liked' : 'pdp-unliked'}
                  initial={isWishlisted ? { scale: 0.65 } : false}
                  animate={{ scale: isWishlisted ? [0.7, 1.35, 0.94, 1] : 1 }}
                  transition={{
                    type: 'tween',
                    duration: 0.36,
                    times: [0, 0.45, 0.78, 1],
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="flex items-center justify-center"
                >
                  <Heart
                    className={`w-5 h-5 transition-colors duration-200 ${
                      isWishlisted
                        ? 'fill-[#16A34A] text-[#16A34A]'
                        : 'text-[#23211E]/75'
                    }`}
                    strokeWidth={1.9}
                  />
                </motion.span>
              </motion.button>
            </motion.div>
          </div>

          {/* Right Column: Detailed Information, Accordions & Contiguous Purchase Module */}
          <motion.div
            key={`${product.id}-details`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-7"
          >
            <div>
              {/* Quiet unboxed metadata line */}
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#68635C]">
                <span className="uppercase tracking-[0.12em] font-medium">
                  {localizeCategory(product.category)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[#23211E]">
                  {product.volume}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {t.pdp.inStock(product.stock)}
                </span>
              </div>

              <h1 className="mt-3 text-[clamp(1.9rem,3.3vw,2.75rem)] font-semibold tracking-[-0.03em] leading-[1.08] text-[#23211E] [text-wrap:balance]">
                {product.name}
              </h1>

              {/* Price Row */}
              <div className="mt-5 flex flex-wrap items-center gap-3.5">
                <span className="text-2xl sm:text-[28px] font-semibold font-mono tabular-nums text-[#23211E]">
                  {formatFCFA(product.priceFCFA)}
                </span>
                {product.originalPriceFCFA && (
                  <span className="text-base font-mono tabular-nums text-[#68635C] line-through">
                    {formatFCFA(product.originalPriceFCFA)}
                  </span>
                )}
              </div>

              {/* Formula & Benefits Description */}
              <p className="mt-5 text-[15.5px] leading-[1.7] text-[#4E4A44]">
                {product.shortDesc} {t.pdp.formulaTail}
              </p>
            </div>

            {/* Contiguous Purchase Module: Quantity Selector + Primary CTA */}
            <div className="pt-6 border-t border-[#23211E]/10 space-y-4">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                {/* Quantity Selector */}
                <div className="inline-flex items-center justify-between sm:justify-start rounded-xl bg-white border border-[#23211E]/12 h-12 px-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    aria-label={t.pdp.decreaseQty}
                    className="h-9 w-9 rounded-lg flex items-center justify-center text-[#23211E] hover:bg-[#EFECE6] disabled:opacity-35 transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span
                    aria-live="polite"
                    className="w-11 text-center text-sm font-mono tabular-nums font-semibold text-[#23211E]"
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(product.stock, q + 1))
                    }
                    disabled={quantity >= product.stock}
                    aria-label={t.pdp.increaseQty}
                    className="h-9 w-9 rounded-lg flex items-center justify-center text-[#23211E] hover:bg-[#EFECE6] disabled:opacity-35 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Primary Add to Cart CTA in Soft Slate Blue (#14452F) */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  onClick={handleAddToCart}
                  className={`flex-1 h-12 px-6 rounded-xl text-[14.5px] font-semibold inline-flex items-center justify-center gap-2.5 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14452F] ${
                    addedFeedback
                      ? 'bg-[#16A34A] text-white'
                      : 'bg-[#14452F] hover:bg-[#0D3322] text-white'
                  }`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {addedFeedback ? (
                      <motion.span
                        key="added"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.16 }}
                        className="inline-flex items-center gap-1.5"
                      >
                        <span>{t.pdp.added}</span>
                      </motion.span>
                    ) : (
                      <motion.span
                        key="default"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.16 }}
                        className="inline-flex items-center gap-2"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>
                          {t.pdp.addToCart} ·{' '}
                          {formatFCFA(product.priceFCFA * quantity)}
                        </span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              </div>

              {/* Clean unboxed fulfillment & points summary */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#68635C]">
                <span>{t.pdp.pickupFree}</span>
                <span aria-hidden="true">·</span>
                <span>{t.pdp.deliveryDouala}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[#0D3322]">
                  10 PTS = 100 FCFA
                </span>
              </div>
            </div>

            {/* Structured Collapsible Sections */}
            <div className="pt-2 border-t border-[#23211E]/10 divide-y divide-[#23211E]/10">
              {/* Section 1: Ingredients */}
              <div>
                <button
                  type="button"
                  aria-expanded={openSection === 'ingredients'}
                  onClick={() =>
                    setOpenSection((curr) =>
                      curr === 'ingredients' ? null : 'ingredients'
                    )
                  }
                  className="w-full py-4 flex items-center justify-between gap-4 text-left focus-visible:outline-2 focus-visible:outline-[#14452F] rounded-lg"
                >
                  <span className="text-[14.5px] font-semibold text-[#23211E]">
                    {t.pdp.ingredientsTitle}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#68635C] transition-transform duration-200 ${
                      openSection === 'ingredients' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {openSection === 'ingredients' && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <ul className="pb-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {product.ingredients.map((item) => (
                          <li
                            key={item}
                            className="px-3.5 py-2.5 rounded-xl bg-[#EFECE6]/75 border border-[#23211E]/8 text-[13.5px] text-[#23211E]"
                          >
                            {item}
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Section 2: Barber Application Tip */}
              <div>
                <button
                  type="button"
                  aria-expanded={openSection === 'tip'}
                  onClick={() =>
                    setOpenSection((curr) => (curr === 'tip' ? null : 'tip'))
                  }
                  className="w-full py-4 flex items-center justify-between gap-4 text-left focus-visible:outline-2 focus-visible:outline-[#14452F] rounded-lg"
                >
                  <span className="text-[14.5px] font-semibold text-[#23211E]">
                    {t.pdp.barberTipTitle}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#68635C] transition-transform duration-200 ${
                      openSection === 'tip' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {openSection === 'tip' && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="pb-5">
                        <p className="p-4 rounded-xl bg-[#EFECE6]/75 border border-[#23211E]/8 text-[14px] leading-[1.65] text-[#4E4A44]">
                          {product.barberTip}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Bottom Section: Recommended products */}
        <section
          aria-labelledby="ritual-recommendations-heading"
          className="mt-20 sm:mt-24 pt-14 border-t border-[#23211E]/10"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#68635C]">
                {t.pdp.studioSelection}
              </p>
              <h2
                id="ritual-recommendations-heading"
                className="mt-2 text-[clamp(1.6rem,2.6vw,2.25rem)] font-semibold tracking-[-0.025em] text-[#23211E]"
              >
                {t.pdp.completeRitual}
              </h2>
            </div>

            <button
              type="button"
              onClick={onBackToStore}
              className="text-xs font-semibold uppercase tracking-[0.1em] text-[#14452F] hover:text-[#0D3322] transition-colors self-start sm:self-auto"
            >
              {t.pdp.viewAllCatalog}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 lg:gap-8">
            {recommendedProducts.map((item) => (
              <MinimalProductCard
                key={item.id}
                product={item}
                onSelectProduct={onSelectProduct}
              />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
