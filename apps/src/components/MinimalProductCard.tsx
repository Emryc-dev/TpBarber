import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Heart, Plus, Star } from 'lucide-react';
import { EffectiveStoreProduct, StoreProduct } from '../types';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { formatFCFA } from '../utils/logic';
import { ProductVisual } from './ProductVisual';

interface MinimalProductCardProps {
  product: StoreProduct | EffectiveStoreProduct;
  onSelectProduct: (slug: string) => void;
}

function getProductRating(product: StoreProduct | EffectiveStoreProduct): string {
  // Deterministic studio rating (4.6 - 5.0) per product; bestsellers score higher
  if (product.tag === 'BESTSELLER') return '4.9';
  let hash = 0;
  for (let i = 0; i < product.id.length; i++) {
    hash = (hash * 31 + product.id.charCodeAt(i)) % 5;
  }
  const ratings = ['4.6', '4.7', '4.8', '4.8', '4.9'];
  return ratings[hash] ?? '4.8';
}

export function MinimalProductCard({
  product,
  onSelectProduct,
}: MinimalProductCardProps) {
  const { wishlist, toggleWishlist, addToCart } = useStore();
  const { lang, t } = useLanguage();
  const isWishlisted = wishlist.includes(product.id);
  const [justAdded, setJustAdded] = useState(false);

  const explicitPct =
    'promoDiscountPct' in product ? product.promoDiscountPct : undefined;
  const computedPct =
    explicitPct ??
    (product.originalPriceFCFA && product.originalPriceFCFA > product.priceFCFA
      ? Math.round(
          ((product.originalPriceFCFA - product.priceFCFA) /
            product.originalPriceFCFA) *
            100
        )
      : undefined);

  const isOutOfStock = product.stock <= 0;
  const rating = getProductRating(product);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    addToCart(product.id, 1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1100);
  };

  return (
    <div className="group relative flex flex-col">
      {/* Discreet circular Favorites Heart button in top-right corner of the visual */}
      <motion.button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          toggleWishlist(product.id);
        }}
        whileTap={{ scale: 0.88 }}
        aria-pressed={isWishlisted}
        aria-label={
          isWishlisted
            ? t.pdp.removeWishlist(product.name)
            : t.pdp.addWishlist(product.name)
        }
        className={`absolute top-3 right-3 z-20 size-8 rounded-full flex items-center justify-center backdrop-blur-md border transition-colors focus-visible:outline-2 focus-visible:outline-[#14452F] ${
          isWishlisted
            ? 'bg-white/95 border-[#DC2626]/35 shadow-[0_4px_14px_rgba(220,38,38,0.2)]'
            : 'bg-white/90 hover:bg-white border-[#23211E]/10 shadow-[0_2px_10px_rgba(35,33,30,0.08)]'
        }`}
      >
        <motion.span
          key={isWishlisted ? 'liked' : 'unliked'}
          initial={isWishlisted ? { scale: 0.65 } : false}
          animate={{ scale: isWishlisted ? [0.7, 1.32, 0.94, 1] : 1 }}
          transition={{
            type: 'tween',
            duration: 0.36,
            times: [0, 0.45, 0.78, 1],
            ease: [0.22, 1, 0.36, 1],
          }}
          className="flex items-center justify-center"
        >
          <Heart
            className={`size-4 transition-colors duration-200 ${
              isWishlisted
                ? 'fill-[#DC2626] text-[#DC2626]'
                : 'text-[#23211E]/75 group-hover:text-[#DC2626]'
            }`}
            strokeWidth={1.9}
          />
        </motion.span>
      </motion.button>

      {/* Main clickable link navigating to dedicated Product Detail Page (/store/:slug) */}
      <a
        href={`/store/${product.id}`}
        onClick={(e) => {
          e.preventDefault();
          onSelectProduct(product.id);
        }}
        className="block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14452F] rounded-2xl"
      >
        {/* Dominant aspect-[3/4] Image Frame on warm stone #EFECE6 */}
        <div className="relative aspect-[3/4] w-full rounded-2xl overflow-hidden bg-[#EFECE6] border border-[#23211E]/8">
          <ProductVisual product={product} className="w-full h-full" />
          {computedPct && computedPct > 0 && (
            <span className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-md bg-[#E86A17] text-white text-[11px] font-mono tabular-nums font-semibold tracking-[0.04em] shadow-xs">
              -{computedPct}%
            </span>
          )}

          {/* Compact White Quick-Add "+" button in bottom-right corner */}
          <motion.button
            type="button"
            disabled={isOutOfStock}
            onClick={handleQuickAdd}
            whileTap={{ scale: 0.9 }}
            aria-label={
              lang === 'fr'
                ? `Ajouter ${product.name} au panier`
                : `Add ${product.name} to cart`
            }
            title={
              isOutOfStock
                ? lang === 'fr'
                  ? 'Rupture de stock'
                  : 'Out of stock'
                : lang === 'fr'
                ? 'Ajouter au panier'
                : 'Add to cart'
            }
            className={`absolute bottom-3 right-3 z-20 size-7 rounded-full flex items-center justify-center backdrop-blur-md border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14452F] ${
              isOutOfStock
                ? 'bg-white/60 border-[#23211E]/10 text-[#23211E]/35 cursor-not-allowed'
                : justAdded
                ? 'bg-[#14452F] border-[#14452F] text-white shadow-[0_3px_10px_rgba(20,69,47,0.25)]'
                : 'bg-white/95 hover:bg-white border-[#23211E]/12 text-[#23211E] hover:text-[#14452F] shadow-[0_2px_10px_rgba(35,33,30,0.12)]'
            }`}
          >
            {justAdded ? (
              <Check className="size-3.5" strokeWidth={2.5} />
            ) : (
              <Plus className="size-3.5" strokeWidth={2.2} />
            )}
          </motion.button>
        </div>

        {/* Minimalist Unboxed Info Outside / Below the Image Card */}
        <div className="pt-3.5 px-0.5 flex flex-col gap-1">
          {/* Line 1: Product Name + Rating */}
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[15px] font-semibold tracking-[-0.015em] text-[#23211E] leading-snug group-hover:text-[#14452F] transition-colors line-clamp-1">
              {product.name}
            </h3>
            <span
              aria-label={`Note ${rating} sur 5`}
              className="inline-flex items-center gap-1 shrink-0 text-xs font-mono tabular-nums font-medium text-[#23211E]"
            >
              <Star
                className="size-3.5 fill-[#E86A17] text-[#E86A17]"
                aria-hidden="true"
              />
              {rating}
            </span>
          </div>

          {/* Line 2: Price in FCFA (+ crossed-out original price if promo) */}
          <div className="flex items-baseline gap-2.5">
            <span
              className={`text-[14.5px] font-semibold font-mono tabular-nums ${
                computedPct ? 'text-[#E86A17]' : 'text-[#23211E]'
              }`}
            >
              {formatFCFA(product.priceFCFA)}
            </span>
            {product.originalPriceFCFA &&
              product.originalPriceFCFA > product.priceFCFA && (
                <span className="text-xs font-mono tabular-nums text-[#68635C] line-through">
                  {formatFCFA(product.originalPriceFCFA)}
                </span>
              )}
          </div>
        </div>
      </a>
    </div>
  );
}
