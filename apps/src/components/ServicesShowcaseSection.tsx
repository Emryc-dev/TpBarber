import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MotionValue,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { Check } from 'lucide-react';
import { SERVICES } from '../data/catalog';
import { ServiceItem } from '../types';
import { useLanguage } from '../context/LanguageContext';
import {
  ServiceStackWindow,
  getActiveServiceStackIndex,
  getServiceCardOffset,
  getServiceStackWindows,
} from '../utils/logic';

interface ServicesShowcaseSectionProps {
  selectedServiceIds: string[];
  onBookService: (serviceId: string) => void;
}

interface StackedServiceCardProps {
  service: ServiceItem;
  spineLabel: string;
  index: number;
  windowRange: ServiceStackWindow;
  scrollYProgress: MotionValue<number>;
  isDesktop: boolean;
  viewportHeight: number;
  isActive: boolean;
  isQueued: boolean;
  onJumpToCard: (index: number) => void;
  onBookService: (serviceId: string) => void;
}

const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

function StackedServiceCard({
  service,
  spineLabel,
  index,
  windowRange,
  scrollYProgress,
  isDesktop,
  viewportHeight,
  isActive,
  isQueued,
  onJumpToCard,
  onBookService,
}: StackedServiceCardProps) {
  const { t } = useLanguage();
  const indexLabel = String(index + 1).padStart(2, '0');
  const { x: xOffset, y: yOffset } = getServiceCardOffset(index, isDesktop);
  const offscreenY = Math.max(viewportHeight + 80, 760);
  const enterSpan = Math.max(
    0.001,
    windowRange.enterEnd - windowRange.enterStart
  );

  const y = useTransform(
    scrollYProgress,
    [windowRange.enterStart, windowRange.enterEnd],
    [offscreenY, yOffset],
    { ease: easeOutCubic }
  );

  const opacity = useTransform(
    scrollYProgress,
    [windowRange.enterStart, windowRange.enterStart + enterSpan * 0.35],
    [0, 1]
  );

  const scale = useTransform(
    scrollYProgress,
    windowRange.coverStart < 1
      ? [windowRange.coverStart, windowRange.coverEnd]
      : [0, 1],
    windowRange.coverStart < 1 ? [1, 0.978] : [1, 1],
    { ease: easeOutCubic }
  );

  return (
    <motion.article
      data-testid={`service-stack-card-${index}`}
      style={{
        y,
        opacity,
        scale,
        x: xOffset,
        zIndex: index + 1,
      }}
      aria-label={`${indexLabel} ${service.name}`}
      className="absolute top-0 left-0 w-[calc(100%-60px)] md:w-[min(780px,calc(100%-280px))] h-[min(450px,64vh)] sm:h-[min(420px,62vh)] rounded-2xl bg-[#FFFFFF] border border-[#23211E]/14 shadow-[0_18px_46px_rgba(35,33,30,0.09)] flex overflow-hidden origin-top-left will-change-transform"
    >
      <button
        type="button"
        onClick={() => onJumpToCard(index)}
        aria-label={t.services.focusAria(indexLabel, service.name)}
        className="relative w-11 sm:w-12 md:w-14 shrink-0 bg-[#F8F6F2] hover:bg-[#EFECE6]/90 border-r border-[#23211E]/10 flex flex-col items-center pt-4 md:pt-5 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#14452F]"
      >
        <span
          className={`text-[19px] sm:text-[22px] md:text-[24px] font-semibold font-mono tabular-nums tracking-[-0.04em] leading-none transition-colors duration-300 ${
            isActive ? 'text-[#14452F]' : 'text-[#23211E]/75'
          }`}
        >
          {indexLabel}
        </span>

        <span
          aria-hidden="true"
          data-testid={`service-spine-label-${index}`}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 text-[10px] font-mono uppercase tracking-[0.2em] whitespace-nowrap text-[#68635C] [writing-mode:vertical-rl] rotate-180"
        >
          {spineLabel}
        </span>
      </button>

      <div className="flex-1 min-w-0 bg-[#FFFFFF] p-3.5 sm:p-5 md:p-6 flex flex-col sm:flex-row gap-3 sm:gap-5 overflow-hidden">
        <div className="relative h-[112px] sm:h-full sm:w-[41%] shrink-0 rounded-xl overflow-hidden bg-[#EFECE6]">
          <img
            src={service.image}
            alt={`${service.name} — TP Barber Douala`}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover ${
              service.imagePosition ?? 'object-center'
            }`}
          />
        </div>

        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2.5">
              <h3 className="text-[16.5px] sm:text-[18.5px] md:text-[20.5px] font-semibold tracking-[-0.025em] leading-[1.18] text-[#23211E]">
                {service.name}
              </h3>
              <span className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md bg-[#EFECE6] border border-[#23211E]/10 text-[10.5px] font-mono tabular-nums font-semibold tracking-[0.08em] uppercase text-[#23211E] whitespace-nowrap shrink-0">
                {service.durationMin} MIN
              </span>
            </div>

            <p className="mt-2 text-[12px] sm:text-[12.5px] md:text-[13.5px] leading-[1.48] text-[#68635C]">
              {service.description}
            </p>

            <ol
              aria-label={t.services.protocolAria(service.name)}
              className="mt-2.5 pt-2.5 border-t border-[#23211E]/8 space-y-1 text-[11.5px] sm:text-[12.5px] md:text-[13px] leading-[1.38] text-[#23211E]/85"
            >
              {service.protocol.map((step, stepIdx) => (
                <li key={step} className="flex items-baseline gap-2">
                  <span className="font-mono tabular-nums text-[10.5px] font-semibold tracking-[0.04em] text-[#14452F] shrink-0">
                    {String(stepIdx + 1).padStart(2, '0')}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-2.5 pt-2.5 border-t border-[#23211E]/10 flex items-center justify-between gap-3 shrink-0">
            <div>
              {isQueued && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0D3322] whitespace-nowrap">
                  <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                  <span>{t.services.selected}</span>
                </span>
              )}
            </div>

            <button
              type="button"
              data-testid={`service-select-cta-${index}`}
              onClick={() => onBookService(service.id)}
              className="group/cta ml-auto inline-flex items-center gap-1.5 text-[13px] sm:text-[13.5px] font-semibold text-[#14452F] hover:text-[#0D3322] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14452F] rounded-sm whitespace-nowrap"
            >
              <span>{t.services.selectRitual}</span>
              <span
                aria-hidden="true"
                className="inline-block transition-transform duration-200 group-hover/cta:translate-x-1"
              >
                →
              </span>
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export function ServicesShowcaseSection({
  selectedServiceIds,
  onBookService,
}: ServicesShowcaseSectionProps) {
  const { t, localizeService, localizeServiceCategory } = useLanguage();
  const containerRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [viewport, setViewport] = useState(() => ({
    isDesktop: typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
    height: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  const localizedServices = useMemo(
    () => SERVICES.map(localizeService),
    [localizeService]
  );

  useEffect(() => {
    const syncViewport = () => {
      setViewport({
        isDesktop: window.innerWidth >= 768,
        height: window.innerHeight,
      });
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, []);

  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  const springProgress = useSpring(scrollYProgress, {
    stiffness: 72,
    damping: 24,
    mass: 0.55,
    restDelta: 0.0005,
  });

  const smoothProgress = prefersReducedMotion ? scrollYProgress : springProgress;

  const stackWindows = useMemo(
    () => getServiceStackWindows(SERVICES.length),
    []
  );

  useMotionValueEvent(smoothProgress, 'change', (latest) => {
    const nextIdx = getActiveServiceStackIndex(latest, SERVICES.length);
    setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
  });

  const handleJumpToCard = useCallback(
    (cardIndex: number) => {
      const sectionEl = containerRef.current;
      if (!sectionEl) return;
      const win = stackWindows[cardIndex];
      if (!win) return;
      const targetProgress =
        cardIndex === stackWindows.length - 1
          ? 0.95
          : Math.min(0.95, win.enterEnd + 0.02);
      const top = sectionEl.getBoundingClientRect().top + window.scrollY;
      const scrollable = Math.max(
        1,
        sectionEl.offsetHeight - window.innerHeight
      );
      window.scrollTo({
        top: top + scrollable * targetProgress,
        behavior: 'smooth',
      });
    },
    [stackWindows]
  );

  const progressScaleX = useTransform(
    smoothProgress,
    [0, 1],
    [1 / SERVICES.length, 1]
  );
  const entryCueOpacity = useTransform(smoothProgress, [0, 0.05], [1, 0]);
  const entryCueY = useTransform(smoothProgress, [0, 0.05], [0, -14]);

  const activeCountLabel = String(activeIndex + 1).padStart(2, '0');
  const totalCountLabel = String(SERVICES.length).padStart(2, '0');

  return (
    <section
      id="services"
      ref={containerRef}
      aria-labelledby="services-showcase-heading"
      className="relative min-h-[760vh] bg-[#F8F6F2] border-t border-[#23211E]/10"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between pt-[64px] md:pt-[72px] pb-6 md:pb-8 px-4 sm:px-6 md:px-14">
        <div className="w-full max-w-[1360px] mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-4 pb-3 border-b border-[#23211E]/10 shrink-0">
          <div>
            <p className="text-[10.5px] sm:text-xs font-mono font-medium tracking-[0.16em] uppercase text-[#68635C] inline-flex items-center gap-2">
              <span aria-hidden="true" className="text-[#14452F]">
                •
              </span>
              {t.services.eyebrow}
            </p>
            <h2
              id="services-showcase-heading"
              className="mt-1 text-[clamp(1.35rem,2.3vw,2.1rem)] font-semibold tracking-[-0.03em] leading-[1.08] text-[#23211E] [text-wrap:balance]"
            >
              {t.services.heading}
            </h2>
          </div>

          <div className="flex items-center sm:flex-col sm:items-end justify-between gap-1 shrink-0">
            <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
              <span
                aria-live="polite"
                className="text-lg md:text-xl font-semibold text-[#14452F]"
              >
                {activeCountLabel}
              </span>
              <span className="text-xs text-[#68635C]">/</span>
              <span className="text-xs font-medium text-[#68635C]">
                {totalCountLabel}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-[10.5px] font-mono uppercase tracking-[0.12em] text-[#68635C]">
                {t.services.scrollHint}
              </span>
              <div
                aria-hidden="true"
                className="w-20 h-[2px] rounded-full bg-[#23211E]/12 overflow-hidden"
              >
                <motion.div
                  style={{ scaleX: progressScaleX }}
                  className="h-full w-full bg-[#14452F] origin-left"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 w-full max-w-[1360px] mx-auto flex items-center justify-center min-h-0">
          <div className="relative w-full max-w-[1060px] mx-auto h-[calc(min(450px,64vh)+30px)] sm:h-[calc(min(420px,62vh)+40px)]">
            <motion.div
              aria-hidden="true"
              style={{ opacity: entryCueOpacity, y: entryCueY }}
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6"
            >
              <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#14452F]">
                {t.services.entryEyebrow}
              </span>
              <p className="mt-2 text-sm text-[#68635C]">
                {t.services.entryHint}
              </p>
            </motion.div>

            {localizedServices.map((service, index) => (
              <StackedServiceCard
                key={service.id}
                service={service}
                spineLabel={localizeServiceCategory(service.category)}
                index={index}
                windowRange={stackWindows[index]}
                scrollYProgress={smoothProgress}
                isDesktop={viewport.isDesktop}
                viewportHeight={viewport.height}
                isActive={activeIndex === index}
                isQueued={selectedServiceIds.includes(service.id)}
                onJumpToCard={handleJumpToCard}
                onBookService={onBookService}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
