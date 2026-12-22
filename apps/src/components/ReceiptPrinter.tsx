import { CheckCircle2, Loader2 } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  type ComponentPropsWithoutRef,
  createContext,
  type ReactNode,
  useContext,
} from 'react';
import { cn } from '@/src/admin/lib/utils';

export type ReceiptPrinterStage = 'processing' | 'printing' | 'complete';
export type ReceiptFeedMotion = 'smooth' | 'stepped';

export type ReceiptPrinterRootProps = Omit<
  ComponentPropsWithoutRef<'section'>,
  'children'
> & {
  animate?: boolean;
  children: ReactNode;
  feedMotion?: ReceiptFeedMotion;
  stage: ReceiptPrinterStage;
};

export type ReceiptPrinterMachineProps = ComponentPropsWithoutRef<'div'>;
export type ReceiptPrinterHeaderProps = ComponentPropsWithoutRef<'div'>;
export type ReceiptPrinterScreenProps = ComponentPropsWithoutRef<'div'>;
export type ReceiptPrinterOutputProps = ComponentPropsWithoutRef<'div'>;
export type ReceiptPrinterPaperProps = ComponentPropsWithoutRef<'article'>;

export type ReceiptPrinterStatusProps = Omit<
  ComponentPropsWithoutRef<'div'>,
  'children'
> & {
  children?: ReactNode;
};

type ReceiptPrinterContextValue = {
  animate: boolean;
  feedMotion: ReceiptFeedMotion;
  shouldMove: boolean;
  stage: ReceiptPrinterStage;
};

const ReceiptPrinterContext = createContext<ReceiptPrinterContextValue | null>(
  null
);

const easeOut = [0.23, 1, 0.32, 1] as const;

// Serrated thermal paper bottom edge (36 crisp teeth)
const receiptToothCount = 34;
const receiptToothDepth = 5;
const receiptToothPoints = Array.from(
  { length: receiptToothCount * 2 },
  (_, index) => {
    const x = 100 - ((index + 1) * 100) / (receiptToothCount * 2);
    const y = index % 2 === 0 ? '100%' : `calc(100% - ${receiptToothDepth}px)`;
    return `${x}% ${y}`;
  }
).join(', ');
const receiptClipPath = `polygon(0 0, 100% 0, 100% calc(100% - ${receiptToothDepth}px), ${receiptToothPoints})`;

// Mechanical stepped HORIZONTAL feed keyframes (slides out to the right from printer slot)
const horizontalPrintingXKeyframes = [
  '-95%',
  '-84%',
  '-84%',
  '-72%',
  '-72%',
  '-58%',
  '-58%',
  '-42%',
  '-42%',
  '-26%',
  '-26%',
  '-12%',
  '-12%',
  '0%',
];

const horizontalPrintingTimes = [
  0, 0.1, 0.14, 0.24, 0.28, 0.4, 0.44, 0.56, 0.6, 0.72, 0.76, 0.88, 0.92, 1,
];

const statusLabels: Record<ReceiptPrinterStage, ReactNode> = {
  processing: 'Traitement de la commande...',
  printing: 'Impression du reçu...',
  complete: 'Reçu prêt',
};

function useReceiptPrinter(component: string) {
  const context = useContext(ReceiptPrinterContext);
  if (!context) {
    throw new Error(`${component} must be used inside ReceiptPrinter.Root.`);
  }
  return context;
}

function ReceiptPrinterRoot({
  'aria-label': ariaLabel = 'Receipt printer',
  animate = true,
  children,
  className,
  feedMotion = 'stepped',
  stage,
  ...props
}: ReceiptPrinterRootProps) {
  const shouldReduceMotion = useReducedMotion();
  const context: ReceiptPrinterContextValue = {
    animate,
    feedMotion,
    shouldMove: animate && !shouldReduceMotion,
    stage,
  };

  return (
    <ReceiptPrinterContext.Provider value={context}>
      <section
        aria-label={ariaLabel}
        style={{ perspective: '1200px' }}
        className={cn(
          'relative isolate flex w-full flex-col items-center',
          className
        )}
        data-stage={stage}
        {...props}
      >
        {children}
      </section>
    </ReceiptPrinterContext.Provider>
  );
}

/**
 * 3D Tactile Thermal Printer Machine — sits with subtle 3D depth during
 * processing/printing, then gracefully docks away when the receipt rotates upright.
 */
function ReceiptPrinterMachine({
  children,
  className,
  ...props
}: ReceiptPrinterMachineProps) {
  const { stage, shouldMove } = useReceiptPrinter('ReceiptPrinter.Machine');
  const isComplete = stage === 'complete';

  return (
    <motion.div
      animate={{
        opacity: isComplete ? 0.94 : 1,
        rotateY: shouldMove ? (isComplete ? 0 : -8) : 0,
        rotateX: shouldMove ? (isComplete ? 0 : 6) : 0,
        scale: isComplete ? 0.94 : 1,
      }}
      transition={{ duration: shouldMove ? 0.55 : 0, ease: easeOut }}
      style={{ transformStyle: 'preserve-3d' }}
      className={cn(
        'relative isolate w-full max-w-[340px] overflow-hidden rounded-2xl border border-[#23211E] bg-gradient-to-b from-[#2E2C28] to-[#1D1B18] p-3.5 shadow-[0_24px_48px_-16px_rgba(20,20,18,0.55),inset_0_1px_0_rgba(255,255,255,0.14)]',
        className
      )}
    >
      <div {...props}>{children}</div>
      {/* Right-side horizontal paper exit slot glow during printing */}
      <div
        aria-hidden="true"
        className={cn(
          'absolute inset-y-4 right-1.5 z-40 w-1.5 rounded-full border border-black/80 bg-black shadow-inner transition-shadow duration-300',
          stage === 'printing' && 'shadow-[0_0_12px_rgba(232,106,23,0.65)]'
        )}
      />
    </motion.div>
  );
}

function ReceiptPrinterHeader({
  children,
  className,
  ...props
}: ReceiptPrinterHeaderProps) {
  return (
    <div
      className={cn(
        'relative z-10 flex h-9 items-center justify-between pr-3',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

function ReceiptPrinterScreen({
  children,
  className,
  ...props
}: ReceiptPrinterScreenProps) {
  return (
    <div
      className={cn(
        'relative z-10 isolate overflow-hidden rounded-xl border border-black/60 bg-[#0D1A13] p-3.5 text-[#F8F6F2] shadow-[inset_0_2px_18px_rgba(0,0,0,0.7)] mr-2',
        className
      )}
      {...props}
    >
      <div className="relative z-10">{children}</div>
    </div>
  );
}

function ReceiptPrinterStatus({
  children,
  className,
  ...props
}: ReceiptPrinterStatusProps) {
  const { animate, shouldMove, stage } = useReceiptPrinter(
    'ReceiptPrinter.Status'
  );
  const isComplete = stage === 'complete';

  return (
    <div
      className={cn('flex min-w-0 items-center gap-2', className)}
      {...props}
    >
      <span
        aria-hidden="true"
        className="relative grid size-5 shrink-0 place-items-center"
      >
        <AnimatePresence initial={false} mode="sync">
          {isComplete ? (
            <motion.span
              key="complete"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: animate ? 0.18 : 0, ease: easeOut }}
              className="col-start-1 row-start-1 text-[#22C55E]"
            >
              <CheckCircle2 className="size-4.5" />
            </motion.span>
          ) : (
            <motion.span
              key="working"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: animate ? 0.18 : 0, ease: easeOut }}
              className="col-start-1 row-start-1 text-[#E86A17]"
            >
              <Loader2 className={cn('size-4', animate && 'animate-spin')} />
            </motion.span>
          )}
        </AnimatePresence>
      </span>

      <div
        aria-live="polite"
        className="grid min-w-0 flex-1 items-center"
        role="status"
      >
        <AnimatePresence initial={false} mode="sync">
          <motion.div
            key={stage}
            initial={{
              opacity: animate ? 0 : 1,
              y: shouldMove ? 4 : 0,
            }}
            animate={{ opacity: 1, y: 0 }}
            exit={{
              opacity: animate ? 0 : 1,
              y: shouldMove ? -4 : 0,
            }}
            transition={{ duration: animate ? 0.18 : 0, ease: easeOut }}
            className="col-start-1 row-start-1 truncate font-mono text-[11.5px] font-medium text-[#EAF3EE]"
          >
            {children ?? statusLabels[stage]}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function ReceiptPrinterPaper({
  children,
  className,
  style,
  ...props
}: ReceiptPrinterPaperProps) {
  return (
    <article
      className={cn(
        'relative z-10 w-full bg-[#FFFFFF] px-5 pt-5 pb-7 font-mono text-[#23211E] border-t-4 border-[#14452F] shadow-[0_18px_40px_-10px_rgba(20,69,47,0.24),0_2px_10px_rgba(35,33,30,0.08)]',
        className
      )}
      style={{ clipPath: receiptClipPath, ...style }}
      {...props}
    >
      {children}
    </article>
  );
}

/**
 * 3D Horizontal-to-Vertical Output Stage:
 * - During `printing`: feeds horizontally (rotated -90deg sideways, sliding out along X in mechanical steps).
 * - On `complete`: smoothly performs a 3D turn (`rotateZ: -90deg -> 0deg`, `rotateY: 18deg -> 0deg`,
 *   `rotateX: 12deg -> 0deg`) into an upright, full-clarity vertical receipt!
 */
function ReceiptPrinterOutput({
  children,
  className,
  ...props
}: ReceiptPrinterOutputProps) {
  const { animate, feedMotion, shouldMove, stage } = useReceiptPrinter(
    'ReceiptPrinter.Output'
  );
  const isVisible = stage !== 'processing';
  const isPrinting = stage === 'printing';
  const isComplete = stage === 'complete';
  const useStepped = feedMotion === 'stepped' && isPrinting && shouldMove;

  return (
    <div
      style={{ perspective: '1200px' }}
      className={cn(
        'relative z-30 mt-3 w-full max-w-[340px] flex justify-center overflow-visible',
        className
      )}
      {...props}
    >
      <motion.div
        style={{ transformStyle: 'preserve-3d' }}
        initial={false}
        animate={
          !isVisible
            ? {
                opacity: 0,
                x: '-95%',
                rotateZ: -90,
                rotateY: 22,
                rotateX: 12,
                scale: 0.72,
              }
            : isPrinting && shouldMove
            ? {
                opacity: 1,
                x: useStepped ? horizontalPrintingXKeyframes : '0%',
                rotateZ: -90,
                rotateY: 18,
                rotateX: 10,
                scale: 0.8,
              }
            : {
                opacity: 1,
                x: '0%',
                rotateZ: 0,
                rotateY: 0,
                rotateX: 0,
                scale: 1,
              }
        }
        transition={
          isPrinting && shouldMove
            ? {
                opacity: { duration: 0.2, ease: easeOut },
                x: {
                  duration: 1.7,
                  ease: useStepped ? 'linear' : easeOut,
                  times: useStepped ? horizontalPrintingTimes : undefined,
                },
                rotateZ: { duration: 0.25 },
                scale: { duration: 0.25 },
              }
            : {
                type: 'spring',
                stiffness: 170,
                damping: 20,
                mass: 0.95,
              }
        }
        className="w-full will-change-transform"
      >
        {children}
      </motion.div>

      {/* Subtle status cue while feeding horizontally */}
      {isPrinting && animate && (
        <span className="sr-only">Impression horizontale du reçu en cours</span>
      )}
      {isComplete && <span className="sr-only">Reçu imprimé et prêt</span>}
    </div>
  );
}

export const ReceiptPrinter = {
  Header: ReceiptPrinterHeader,
  Machine: ReceiptPrinterMachine,
  Output: ReceiptPrinterOutput,
  Paper: ReceiptPrinterPaper,
  Root: ReceiptPrinterRoot,
  Screen: ReceiptPrinterScreen,
  Status: ReceiptPrinterStatus,
};
