import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { DeliveryMethod } from '../types';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import {
  calculateCartTotals,
  calculateMaxRedeemablePoints,
  formatFCFA,
  POINTS_STEP,
} from '../utils/logic';
import { ProductVisual } from './ProductVisual';
import { ScrollArea } from '@/src/admin/components/ui/scroll-area';
import { Button } from '@/src/admin/components/ui/button';
import { Badge } from '@/src/admin/components/ui/badge';
import { Separator } from '@/src/admin/components/ui/separator';

interface CartDrawerProps {
  onGoToStore: () => void;
}

export function CartDrawer({ onGoToStore }: CartDrawerProps) {
  const {
    user,
    cart,
    effectiveProducts,
    cartDrawerOpen,
    authModalOpen,
    checkoutUnlockedNotice,
    checkoutLoading,
    checkoutError,
    clearCheckoutUnlockedNotice,
    openAuthModal,
    closeCartDrawer,
    updateCartQuantity,
    removeFromCart,
    checkoutCart,
  } = useStore();
  const { lang, t, localizeProduct } = useLanguage();
  const isFr = lang === 'fr';

  const [step, setStep] = useState<'cart' | 'checkout'>('cart');
  const [deliveryMethod, setDeliveryMethod] =
    useState<DeliveryMethod>('pickup');
  const [redeemPoints, setRedeemPoints] = useState(0);

  const productMap = useMemo(
    () => new Map(effectiveProducts.map((p) => [p.id, localizeProduct(p)])),
    [effectiveProducts, localizeProduct]
  );

  const availablePoints = user?.points ?? 0;

  const totals = useMemo(
    () =>
      calculateCartTotals(
        cart,
        effectiveProducts,
        deliveryMethod,
        redeemPoints,
        availablePoints
      ),
    [cart, effectiveProducts, deliveryMethod, redeemPoints, availablePoints]
  );

  const maxRedeemable = useMemo(
    () => calculateMaxRedeemablePoints(totals.subtotalFCFA, availablePoints),
    [totals.subtotalFCFA, availablePoints]
  );

  useEffect(() => {
    if (redeemPoints > maxRedeemable) {
      setRedeemPoints(maxRedeemable);
    }
  }, [maxRedeemable, redeemPoints]);

  // If user just signed in for checkout, land straight on the Checkout step
  useEffect(() => {
    if (cartDrawerOpen && checkoutUnlockedNotice && user && cart.length > 0) {
      setStep('checkout');
    }
  }, [cartDrawerOpen, checkoutUnlockedNotice, user, cart.length]);

  // Reset to cart step when drawer closes or cart empties
  useEffect(() => {
    if (!cartDrawerOpen) {
      clearCheckoutUnlockedNotice();
      setStep('cart');
      return;
    }
    if (cart.length === 0) {
      setStep('cart');
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !authModalOpen) {
        closeCartDrawer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    cartDrawerOpen,
    cart.length,
    authModalOpen,
    closeCartDrawer,
    clearCheckoutUnlockedNotice,
  ]);

  const handleProceedToCheckout = () => {
    if (!user) {
      openAuthModal('checkout');
      return;
    }
    setStep('checkout');
  };

  const handleConfirmPayment = async () => {
    const result = await checkoutCart(deliveryMethod, totals.clampedRedeemedPoints);
    if (result.status === 'completed') {
      setRedeemPoints(0);
      setStep('cart');
    }
  };

  return (
    <AnimatePresence>
      {cartDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.cart.drawerAria}
          className="fixed inset-0 z-40 flex justify-end"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCartDrawer}
            className="absolute inset-0 bg-[#23211E]/40 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            data-lenis-prevent
            className="relative z-10 w-full max-w-[460px] h-full bg-background border-l border-border shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 bg-card border-b border-border flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                {step === 'checkout' ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon-sm"
                    onClick={() => setStep('cart')}
                    aria-label={isFr ? 'Retour au panier' : 'Back to cart'}
                    className="rounded-lg shrink-0"
                  >
                    <ArrowLeft />
                  </Button>
                ) : (
                  <ShoppingBag className="size-5 text-foreground shrink-0" />
                )}
                <h2 className="text-lg font-semibold tracking-[-0.02em] text-foreground truncate">
                  {step === 'checkout'
                    ? isFr
                      ? 'Paiement & Livraison'
                      : 'Checkout & Delivery'
                    : t.cart.title}
                </h2>
                <Badge variant="secondary" className="font-mono tabular-nums text-xs">
                  {totals.itemCount}
                </Badge>
              </div>

              <Button
                type="button"
                variant="secondary"
                size="icon-lg"
                onClick={closeCartDrawer}
                aria-label={t.cart.closeAria}
                className="rounded-xl shrink-0"
              >
                <X />
              </Button>
            </div>

            {/* Body with clean inset shadcn ScrollArea */}
            <ScrollArea className="flex-1 min-h-0">
              <div className="p-6">
                {cart.length === 0 ? (
                  <div className="py-16 text-center flex flex-col items-center gap-4">
                    <div className="size-14 rounded-2xl bg-card border border-border flex items-center justify-center text-muted-foreground">
                      <ShoppingBag className="size-6" />
                    </div>
                    <div>
                      <p className="text-base font-semibold text-foreground">
                        {t.cart.emptyTitle}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {t.cart.emptyDesc}
                      </p>
                    </div>
                    <Button
                      type="button"
                      onClick={() => {
                        closeCartDrawer();
                        onGoToStore();
                      }}
                      className="h-10 px-5 rounded-xl text-xs font-semibold"
                    >
                      {t.cart.exploreStore}
                    </Button>
                  </div>
                ) : step === 'cart' ? (
                  /* ── STEP 1: FULL-SPACE PRODUCT LIST ONLY ───────────────────── */
                  <div className="flex flex-col gap-3">
                    <ul className="flex flex-col gap-3">
                      {cart.map((item) => {
                        const product = productMap.get(item.productId);
                        if (!product) return null;
                        return (
                          <li
                            key={item.productId}
                            className="p-3.5 rounded-2xl bg-card border border-border flex items-center gap-3.5"
                          >
                            <div className="w-20 h-16 rounded-xl overflow-hidden border border-border/70 shrink-0">
                              <ProductVisual
                                product={product}
                                className="w-full h-full"
                              />
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-[13.5px] font-semibold text-foreground leading-snug truncate">
                                  {product.name}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => removeFromCart(product.id)}
                                  aria-label={t.cart.removeAria(product.name)}
                                  className="text-muted-foreground hover:text-destructive transition-colors shrink-0"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              </div>

                              <p className="text-xs font-mono tabular-nums text-muted-foreground mt-0.5">
                                {formatFCFA(product.priceFCFA)}
                              </p>

                              <div className="mt-2.5 flex items-center justify-between">
                                <div className="inline-flex items-center rounded-lg bg-background border border-border">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateCartQuantity(
                                        product.id,
                                        item.quantity - 1
                                      )
                                    }
                                    aria-label={t.cart.decAria(product.name)}
                                    className="size-7 flex items-center justify-center text-foreground hover:bg-card rounded-l-lg"
                                  >
                                    <Minus className="size-3" />
                                  </button>
                                  <span className="w-7 text-center text-xs font-mono tabular-nums font-semibold text-foreground">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateCartQuantity(
                                        product.id,
                                        item.quantity + 1
                                      )
                                    }
                                    aria-label={t.cart.incAria(product.name)}
                                    className="size-7 flex items-center justify-center text-foreground hover:bg-card rounded-r-lg"
                                  >
                                    <Plus className="size-3" />
                                  </button>
                                </div>

                                <span className="text-xs font-semibold font-mono tabular-nums text-foreground">
                                  {formatFCFA(product.priceFCFA * item.quantity)}
                                </span>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : (
                  /* ── STEP 2: CHECKOUT (DELIVERY CHOICE + LOYALTY + SUMMARY) ── */
                  <div className="flex flex-col gap-5">
                    {checkoutUnlockedNotice && user && (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-3.5 rounded-xl bg-accent border border-[#C5DDD0] flex items-center gap-2.5 text-xs text-accent-foreground"
                      >
                        <CheckCircle2 className="size-4 text-[#16A34A] shrink-0" />
                        <span>
                          {t.cart.unlockedPrefix}{' '}
                          <strong className="text-foreground">{user.name}</strong> ·{' '}
                          {t.cart.unlockedSuffix(user.points)}
                        </span>
                      </motion.div>
                    )}

                    {/* Delivery vs Pickup Selector */}
                    <div className="p-4 rounded-2xl bg-card border border-border flex flex-col gap-3">
                      <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                        {t.cart.fulfillmentLabel}
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setDeliveryMethod('pickup')}
                          aria-pressed={deliveryMethod === 'pickup'}
                          className={`p-3.5 rounded-xl text-left border transition-all flex flex-col gap-1.5 ${
                            deliveryMethod === 'pickup'
                              ? 'bg-accent border-[#C5DDD0] text-foreground'
                              : 'bg-background border-transparent text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          <Store className="size-4 text-primary" />
                          <p className="text-xs font-semibold">
                            {t.cart.pickupTitle}
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-accent-foreground">
                            {t.cart.pickupSub}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeliveryMethod('delivery')}
                          aria-pressed={deliveryMethod === 'delivery'}
                          className={`p-3.5 rounded-xl text-left border transition-all flex flex-col gap-1.5 ${
                            deliveryMethod === 'delivery'
                              ? 'bg-accent border-[#C5DDD0] text-foreground'
                              : 'bg-background border-transparent text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          <Truck className="size-4 text-primary" />
                          <p className="text-xs font-semibold">
                            {t.cart.deliveryTitle}
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-muted-foreground">
                            +1 500 FCFA
                          </p>
                        </button>
                      </div>
                    </div>

                    {/* Loyalty Points Redemption */}
                    <div className="p-4 rounded-2xl bg-card border border-border flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                          <Sparkles className="size-3.5 text-primary" />
                          {t.cart.redeemTitle}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                          10 PTS = 100 FCFA
                        </span>
                      </div>

                      {!user ? (
                        <p className="text-xs text-muted-foreground">
                          {t.cart.redeemGuest}
                        </p>
                      ) : maxRedeemable === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          {t.cart.redeemLow(user.points)}
                        </p>
                      ) : (
                        <>
                          <div className="flex items-baseline justify-between text-xs">
                            <label
                              htmlFor="loyalty-redeem-slider"
                              className="text-muted-foreground"
                            >
                              {t.cart.applying}{' '}
                              <strong className="font-mono tabular-nums text-foreground">
                                {totals.clampedRedeemedPoints} PTS
                              </strong>{' '}
                              {t.cart.of} {user.points} PTS
                            </label>
                            <span className="font-mono tabular-nums font-semibold text-accent-foreground">
                              −{formatFCFA(totals.discountFCFA)}
                            </span>
                          </div>
                          <input
                            id="loyalty-redeem-slider"
                            type="range"
                            min={0}
                            max={maxRedeemable}
                            step={POINTS_STEP}
                            value={totals.clampedRedeemedPoints}
                            onChange={(e) =>
                              setRedeemPoints(Number(e.target.value))
                            }
                            className="w-full tp-slider"
                          />
                          <div className="flex justify-between text-[11px] font-mono tabular-nums text-muted-foreground">
                            <span>0 PTS</span>
                            <span>{t.cart.maxLabel(maxRedeemable)}</span>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Compact Items Recap */}
                    <div className="p-4 rounded-2xl bg-card border border-border flex flex-col gap-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                        {isFr ? 'Récapitulatif articles' : 'Items summary'}
                      </p>
                      <ul className="flex flex-col gap-1.5 text-xs">
                        {cart.map((item) => {
                          const p = productMap.get(item.productId);
                          if (!p) return null;
                          return (
                            <li
                              key={item.productId}
                              className="flex items-center justify-between gap-2"
                            >
                              <span className="text-foreground truncate">
                                {p.name}{' '}
                                <span className="text-muted-foreground font-mono">
                                  ×{item.quantity}
                                </span>
                              </span>
                              <span className="font-mono tabular-nums text-foreground shrink-0">
                                {formatFCFA(p.priceFCFA * item.quantity)}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Sticky Footer */}
            {cart.length > 0 && (
              <div className="p-6 bg-card border-t border-border flex flex-col gap-3 shrink-0">
                {step === 'cart' ? (
                  <>
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm font-medium text-muted-foreground">
                        {t.cart.subtotal}
                      </span>
                      <span className="text-xl font-semibold font-mono tabular-nums text-foreground">
                        {formatFCFA(totals.subtotalFCFA)}
                      </span>
                    </div>
                    <Button
                      type="button"
                      onClick={handleProceedToCheckout}
                      className="w-full h-12 rounded-xl text-sm font-semibold"
                    >
                      <span>
                        {user
                          ? isFr
                            ? 'Passer au paiement'
                            : 'Proceed to checkout'
                          : t.cart.signInCheckout}
                      </span>
                      <ArrowRight data-icon="inline-end" />
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="flex flex-col gap-1.5 text-[13px]">
                      <div className="flex justify-between text-muted-foreground">
                        <span>{t.cart.subtotal}</span>
                        <span className="font-mono tabular-nums text-foreground">
                          {formatFCFA(totals.subtotalFCFA)}
                        </span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>
                          {deliveryMethod === 'pickup'
                            ? t.cart.pickupTitle
                            : t.cart.deliveryTitle}
                        </span>
                        <span className="font-mono tabular-nums text-foreground">
                          {totals.deliveryFeeFCFA === 0
                            ? t.cart.free
                            : formatFCFA(totals.deliveryFeeFCFA)}
                        </span>
                      </div>
                      {totals.discountFCFA > 0 && (
                        <div className="flex justify-between text-accent-foreground font-medium">
                          <span>
                            {t.cart.loyaltyDiscount(totals.clampedRedeemedPoints)}
                          </span>
                          <span className="font-mono tabular-nums">
                            −{formatFCFA(totals.discountFCFA)}
                          </span>
                        </div>
                      )}
                      <Separator className="my-1" />
                      <div className="flex justify-between items-baseline">
                        <span className="text-sm font-semibold text-foreground">
                          {t.cart.total}
                        </span>
                        <span className="text-xl font-semibold font-mono tabular-nums text-foreground">
                          {formatFCFA(totals.finalFCFA)}
                        </span>
                      </div>
                    </div>

                    {checkoutError && (
                      <p
                        role="alert"
                        className="text-xs font-medium text-destructive bg-destructive/10 border border-destructive/20 rounded-xl px-3.5 py-2.5"
                      >
                        {checkoutError}
                      </p>
                    )}

                    <Button
                      type="button"
                      disabled={checkoutLoading}
                      onClick={() => void handleConfirmPayment()}
                      className="w-full h-12 rounded-xl text-sm font-semibold"
                    >
                      {checkoutLoading
                        ? isFr
                          ? 'Redirection vers SasPay...'
                          : 'Redirecting to SasPay...'
                        : t.cart.completeOrder(formatFCFA(totals.finalFCFA))}
                    </Button>
                  </>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
