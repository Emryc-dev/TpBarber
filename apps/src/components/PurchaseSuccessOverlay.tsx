import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, FileText, Image as ImageIcon, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { ClientDashboardSection } from '../types';
import { formatFCFA } from '../utils/logic';
import {
  downloadReceiptPdf,
  downloadReceiptPng,
} from '../utils/receiptExport';
import {
  ReceiptPrinter,
  type ReceiptPrinterStage,
} from './ReceiptPrinter';
import { ScrollArea } from '@/src/admin/components/ui/scroll-area';

interface PurchaseSuccessOverlayProps {
  onOpenProfile: (section?: ClientDashboardSection) => void;
}

export function PurchaseSuccessOverlay({
  onOpenProfile,
}: PurchaseSuccessOverlayProps) {
  const { user, lastCompletedOrder, clearLastCompletedOrder } = useStore();
  const { lang, t, localizeOrderStatus } = useLanguage();
  const isFr = lang === 'fr';

  const [stage, setStage] = useState<ReceiptPrinterStage>('processing');

  // Choreograph: processing (0.65s) -> horizontal stepped printing (1.85s) -> 3D turn to vertical complete
  useEffect(() => {
    if (!lastCompletedOrder) {
      setStage('processing');
      return;
    }
    setStage('processing');
    const t1 = window.setTimeout(() => setStage('printing'), 650);
    const t2 = window.setTimeout(() => setStage('complete'), 2500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [lastCompletedOrder]);

  useEffect(() => {
    if (!lastCompletedOrder) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') clearLastCompletedOrder();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lastCompletedOrder, clearLastCompletedOrder]);

  const clientName = user?.name || 'Client TP Barber';

  return (
    <AnimatePresence>
      {lastCompletedOrder && (
        <>
          {/* Soft Frosted Backdrop */}
          <motion.div
            key="purchase-success-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={clearLastCompletedOrder}
            className="fixed inset-0 z-[79] bg-[#23211E]/50 backdrop-blur-md"
          />

          {/* Centered 3D Receipt Printer Modal */}
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="purchase-success-heading"
            className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-6 pointer-events-none"
          >
            <motion.div
              key="purchase-success-card"
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 14 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              data-lenis-prevent
              className="pointer-events-auto relative w-full max-w-[460px] overflow-hidden rounded-3xl bg-[#F8F6F2] border border-[#23211E]/12 shadow-[0_32px_90px_rgba(35,33,30,0.28)]"
            >
              <button
                type="button"
                onClick={clearLastCompletedOrder}
                aria-label={t.purchaseSuccess.closeAria}
                className="absolute top-4 right-4 z-30 size-9 rounded-xl bg-white/90 hover:bg-[#EFECE6] border border-[#23211E]/10 flex items-center justify-center text-[#23211E] transition-colors"
              >
                <X className="size-4" />
              </button>

              <ScrollArea className="max-h-[90vh] w-full">
                <div className="p-6 sm:p-7 flex flex-col items-center gap-4">
                  <div className="text-center">
                    <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#14452F] font-semibold">
                      {t.purchaseSuccess.paidBadge}
                    </p>
                    <h2
                      id="purchase-success-heading"
                      className="mt-1 text-xl font-semibold tracking-[-0.025em] text-[#23211E]"
                    >
                      {t.purchaseSuccess.confirmedTitle(lastCompletedOrder.id)}
                    </h2>
                  </div>

                  {/* 3D Horizontal-to-Vertical Thermal Receipt Printer */}
                  <ReceiptPrinter.Root
                    stage={stage}
                    feedMotion="stepped"
                    aria-label={isFr ? 'Imprimante de reçu' : 'Receipt printer'}
                  >
                    <ReceiptPrinter.Machine>
                      <ReceiptPrinter.Header>
                        <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-white/75">
                          {isFr ? 'TP BARBER · CAISSE' : 'TP BARBER · POS'}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono text-[#E86A17]">
                          <span className="size-1.5 rounded-full bg-[#E86A17] animate-pulse" />
                          {stage === 'complete'
                            ? isFr
                              ? 'PRÊT'
                              : 'READY'
                            : stage === 'printing'
                            ? isFr
                              ? 'IMPRESSION'
                              : 'FEEDING'
                            : 'SYNC'}
                        </span>
                      </ReceiptPrinter.Header>

                      <ReceiptPrinter.Screen>
                        <div className="flex flex-col gap-2.5">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-[11px] font-mono text-white/70">
                              #{lastCompletedOrder.id}
                            </span>
                            <strong className="font-mono tabular-nums text-sm text-white">
                              {formatFCFA(lastCompletedOrder.finalFCFA)}
                            </strong>
                          </div>
                          <ReceiptPrinter.Status>
                            {stage === 'processing'
                              ? isFr
                                ? 'Validation du paiement...'
                                : 'Processing payment...'
                              : stage === 'printing'
                              ? isFr
                                ? 'Impression horizontale...'
                                : 'Printing receipt horizontally...'
                              : isFr
                              ? 'Reçu imprimé · Prêt à télécharger'
                              : 'Receipt ready to download'}
                          </ReceiptPrinter.Status>
                        </div>
                      </ReceiptPrinter.Screen>
                    </ReceiptPrinter.Machine>

                    <ReceiptPrinter.Output>
                      <ReceiptPrinter.Paper>
                        <div className="text-center pb-3 border-b border-dashed border-[#23211E]/20">
                          <p className="text-sm font-bold tracking-[0.06em] text-[#14452F]">
                            TP BARBER · DOUALA
                          </p>
                          <p className="text-[10.5px] text-[#68635C] mt-0.5">
                            Hôtel Denver Plaza, Bonamoussadi
                          </p>
                          <p className="text-[10px] font-semibold text-[#E86A17] mt-1 uppercase tracking-[0.1em]">
                            {localizeOrderStatus(lastCompletedOrder.status)}
                          </p>
                        </div>

                        <div className="py-3 border-b border-dashed border-[#23211E]/20 flex flex-col gap-1 text-[11px]">
                          <div className="flex justify-between">
                            <span className="text-[#68635C]">CMD</span>
                            <span className="font-semibold">
                              #{lastCompletedOrder.id}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#68635C]">DATE</span>
                            <span>{lastCompletedOrder.createdAtISO}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#68635C]">CLIENT</span>
                            <span className="truncate max-w-[160px]">
                              {clientName}
                            </span>
                          </div>
                        </div>

                        <ul className="py-3 border-b border-dashed border-[#23211E]/20 flex flex-col gap-1.5 text-[11px]">
                          {lastCompletedOrder.items.map((item) => (
                            <li
                              key={item.productId}
                              className="flex justify-between gap-2"
                            >
                              <span className="truncate">
                                {item.quantity}× {item.name}
                              </span>
                              <span className="shrink-0 tabular-nums font-medium">
                                {formatFCFA(item.unitPriceFCFA * item.quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>

                        <div className="pt-3 flex flex-col gap-1.5 text-[11.5px]">
                          <div className="flex justify-between text-[#68635C]">
                            <span>{t.cart.subtotal}</span>
                            <span className="tabular-nums">
                              {formatFCFA(lastCompletedOrder.subtotalFCFA)}
                            </span>
                          </div>
                          <div className="flex justify-between text-[#68635C]">
                            <span>
                              {lastCompletedOrder.deliveryMethod === 'pickup'
                                ? t.cart.pickupTitle
                                : t.cart.deliveryTitle}
                            </span>
                            <span className="tabular-nums">
                              {lastCompletedOrder.deliveryFeeFCFA === 0
                                ? t.cart.free
                                : formatFCFA(lastCompletedOrder.deliveryFeeFCFA)}
                            </span>
                          </div>
                          {lastCompletedOrder.redeemedPoints > 0 && (
                            <div className="flex justify-between text-[#14452F]">
                              <span>−{lastCompletedOrder.redeemedPoints} PTS</span>
                              <span className="tabular-nums">
                                −{formatFCFA(lastCompletedOrder.discountFCFA)}
                              </span>
                            </div>
                          )}
                          <div className="flex justify-between items-baseline pt-2 mt-1 border-t border-[#23211E]/15 text-sm font-bold text-[#14452F]">
                            <span>TOTAL</span>
                            <span className="tabular-nums">
                              {formatFCFA(lastCompletedOrder.finalFCFA)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center text-[11px] pt-1">
                            <span className="text-[#68635C]">
                              {t.purchaseSuccess.pointsEarned}
                            </span>
                            <span className="font-bold text-[#E86A17]">
                              +{lastCompletedOrder.earnedPoints} PTS
                            </span>
                          </div>
                          {user && (
                            <div className="flex justify-between items-center text-[11px]">
                              <span className="text-[#68635C]">
                                {t.purchaseSuccess.newBalance}
                              </span>
                              <span className="font-semibold text-[#14452F]">
                                {user.points} PTS
                              </span>
                            </div>
                          )}
                        </div>
                      </ReceiptPrinter.Paper>
                    </ReceiptPrinter.Output>
                  </ReceiptPrinter.Root>

                  {/* Download Photo (PNG) & PDF Actions (appear cleanly once receipt is upright) */}
                  <motion.div
                    initial={false}
                    animate={{
                      opacity: stage === 'complete' ? 1 : 0.45,
                      y: stage === 'complete' ? 0 : 6,
                    }}
                    transition={{ duration: 0.28 }}
                    className="w-full max-w-[340px] flex flex-col gap-2.5 pt-2"
                  >
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={stage !== 'complete'}
                        onClick={() =>
                          downloadReceiptPng(
                            lastCompletedOrder,
                            clientName,
                            user?.points
                          )
                        }
                        className="h-10 px-3 rounded-xl bg-white hover:bg-[#EAF3EE] disabled:opacity-50 border border-[#14452F]/20 text-[#14452F] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <ImageIcon className="size-3.5" />
                        <span>{isFr ? 'Photo (PNG)' : 'Photo (PNG)'}</span>
                        <Download className="size-3 opacity-70" />
                      </button>

                      <button
                        type="button"
                        disabled={stage !== 'complete'}
                        onClick={() =>
                          downloadReceiptPdf(
                            lastCompletedOrder,
                            clientName,
                            user?.points
                          )
                        }
                        className="h-10 px-3 rounded-xl bg-[#14452F] hover:bg-[#0D3322] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <FileText className="size-3.5" />
                        <span>{isFr ? 'Reçu PDF' : 'Receipt PDF'}</span>
                        <Download className="size-3 opacity-85" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        clearLastCompletedOrder();
                        onOpenProfile('orders');
                      }}
                      className="w-full h-11 rounded-xl bg-[#23211E] hover:bg-[#35322D] text-white text-xs font-semibold transition-colors"
                    >
                      {t.purchaseSuccess.viewOrderCta}
                    </button>

                    <button
                      type="button"
                      onClick={clearLastCompletedOrder}
                      className="w-full h-9 rounded-xl text-xs font-medium text-[#68635C] hover:text-[#23211E] hover:bg-[#EFECE6]/70 transition-colors"
                    >
                      {t.purchaseSuccess.continueShopping}
                    </button>
                  </motion.div>
                </div>
              </ScrollArea>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
