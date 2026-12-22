import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { formatFCFA } from '../utils/logic';
import { ProductVisual } from './ProductVisual';

const TOAST_DURATION_MS = 3800;

export function CartAdded3DToast() {
  const {
    cart,
    effectiveProducts,
    cartPulseTrigger,
    lastAddedQty,
    lastAddedProductId,
    openCartDrawer,
  } = useStore();
  const { lang, localizeProduct } = useLanguage();
  const isFr = lang === 'fr';

  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (cartPulseTrigger === 0 || !lastAddedProductId) return;
    setVisible(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, TOAST_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [cartPulseTrigger, lastAddedProductId]);

  const product = useMemo(() => {
    if (!lastAddedProductId) return null;
    const found = effectiveProducts.find((p) => p.id === lastAddedProductId);
    return found ? localizeProduct(found) : null;
  }, [effectiveProducts, lastAddedProductId, localizeProduct]);

  const itemQtyInCart = useMemo(() => {
    if (!lastAddedProductId) return 0;
    return cart.find((c) => c.productId === lastAddedProductId)?.quantity ?? 0;
  }, [cart, lastAddedProductId]);

  const totalCartItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-4 sm:right-6 z-[65] w-[calc(100%-2rem)] max-w-[360px]"
      style={{ perspective: '1100px' }}
    >
      <AnimatePresence mode="wait">
        {visible && product && (
          <motion.div
            key={`cart-3d-toast-${cartPulseTrigger}`}
            initial={{
              opacity: 0,
              rotateX: -48,
              rotateY: 16,
              y: 28,
              scale: 0.86,
            }}
            animate={{
              opacity: 1,
              rotateX: 0,
              rotateY: 0,
              y: 0,
              scale: 1,
            }}
            exit={{
              opacity: 0,
              rotateX: 28,
              rotateY: -10,
              y: 16,
              scale: 0.92,
            }}
            transition={{
              type: 'spring',
              stiffness: 320,
              damping: 24,
              mass: 0.85,
            }}
            style={{ transformStyle: 'preserve-3d' }}
            className="pointer-events-auto relative overflow-hidden rounded-2xl bg-[#FFFFFF]/96 backdrop-blur-xl border border-[#14452F]/18 shadow-[0_24px_60px_-12px_rgba(20,69,47,0.32),0_4px_16px_rgba(35,33,30,0.08)]"
          >
            {/* Subtle 3D specular gloss sweep */}
            <motion.div
              aria-hidden="true"
              initial={{ x: '-120%' }}
              animate={{ x: '220%' }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/55 to-transparent z-20"
            />

            <div className="p-3.5 flex items-center gap-3.5">
              {/* 3D elevated product thumbnail */}
              <motion.div
                initial={{ rotateY: -28, scale: 0.85 }}
                animate={{ rotateY: 0, scale: 1 }}
                transition={{
                  type: 'spring',
                  stiffness: 280,
                  damping: 20,
                  delay: 0.05,
                }}
                className="relative size-14 rounded-xl overflow-hidden bg-[#EFECE6] border border-[#23211E]/10 shadow-sm shrink-0"
              >
                <ProductVisual product={product} className="size-full" />
                <span className="absolute -bottom-0.5 -right-0.5 size-5 rounded-tl-lg bg-[#14452F] text-white flex items-center justify-center">
                  <Check className="size-3" strokeWidth={2.8} />
                </span>
              </motion.div>

              {/* Details */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#14452F]">
                    <span className="inline-block size-1.5 rounded-full bg-[#E86A17]" />
                    {isFr ? 'Ajouté au panier' : 'Added to cart'} (+{lastAddedQty})
                  </span>
                  <button
                    type="button"
                    onClick={() => setVisible(false)}
                    aria-label={isFr ? 'Fermer' : 'Dismiss'}
                    className="size-6 rounded-lg text-[#68635C] hover:text-[#23211E] hover:bg-[#EFECE6] flex items-center justify-center transition-colors shrink-0"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>

                <p className="mt-0.5 text-[13.5px] font-semibold text-[#23211E] truncate">
                  {product.name}
                </p>

                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-mono tabular-nums text-[#68635C]">
                    {formatFCFA(product.priceFCFA)} ·{' '}
                    <strong className="text-[#23211E]">
                      {itemQtyInCart} {isFr ? 'dans le panier' : 'in bag'}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setVisible(false);
                      openCartDrawer();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#14452F] hover:bg-[#E86A17] text-white text-[11px] font-semibold transition-colors shrink-0"
                  >
                    <ShoppingBag className="size-3" />
                    <span>
                      {isFr ? `Panier (${totalCartItems})` : `Bag (${totalCartItems})`}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Auto-dismiss countdown hairline */}
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: TOAST_DURATION_MS / 1000, ease: 'linear' }}
              style={{ transformOrigin: 'left' }}
              className="h-[3px] w-full bg-gradient-to-r from-[#14452F] via-[#E86A17] to-[#E86A17]"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
