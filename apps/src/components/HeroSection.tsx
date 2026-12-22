import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { HERO_STUDIO_IMAGE } from '../data/catalog';
import { useLanguage } from '../context/LanguageContext';

interface HeroSectionProps {
  onBookNow: () => void;
}

function StarburstMark({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 2v5.5M12 16.5V22M2 12h5.5M16.5 12H22M4.93 4.93l3.89 3.89M15.18 15.18l3.89 3.89M19.07 4.93l-3.89 3.89M8.82 15.18l-3.89 3.89"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CornerTriangle() {
  return (
    <svg
      viewBox="0 0 10 10"
      aria-hidden="true"
      className="w-2.5 h-2.5 text-white/45 shrink-0"
      fill="currentColor"
    >
      <path d="M0 0h10v10L0 0z" />
    </svg>
  );
}

export function HeroSection({ onBookNow }: HeroSectionProps) {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const frameScale = useTransform(scrollYProgress, [0, 1], [1, 0.945]);
  const frameRadius = useTransform(scrollYProgress, [0, 1], [0, 28]);
  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);
  const imageScale = useTransform(scrollYProgress, [0, 1], [1.01, 1.08]);

  const headlineY = useTransform(scrollYProgress, [0, 1], [0, -72]);
  const headlineScale = useTransform(scrollYProgress, [0, 1], [1, 0.9]);
  const headlineOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.12]);

  const bottomAnchorsY = useTransform(scrollYProgress, [0, 1], [0, -48]);
  const bottomAnchorsOpacity = useTransform(
    scrollYProgress,
    [0, 0.78],
    [1, 0.15]
  );

  return (
    <section
      ref={containerRef}
      id="top"
      aria-label={t.hero.sectionAria}
      className="relative w-full h-screen min-h-[680px] bg-[#F8F6F2]"
    >
      <motion.div
        style={{
          scale: frameScale,
          borderRadius: frameRadius,
        }}
        className="relative w-full h-full overflow-hidden bg-[#B5A594] origin-center will-change-transform"
      >
        <motion.div
          style={{ y: imageY, scale: imageScale }}
          className="absolute inset-0 w-full h-full will-change-transform"
        >
          <img
            src={HERO_STUDIO_IMAGE}
            alt={t.hero.imageAlt}
            fetchPriority="high"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[50%_58%]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#3E352B]/28 via-[#3E352B]/14 to-[#2E2720]/56"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(22,21,19,0.2),transparent_68%)]"
          />
        </motion.div>

        <div className="relative z-10 h-full w-full flex flex-col justify-between pt-[52px]">
          <div className="flex-1 flex flex-col items-center justify-end pb-8 sm:pb-12 px-5 sm:px-8 lg:px-12">
            <motion.div
              style={{
                y: headlineY,
                scale: headlineScale,
                opacity: headlineOpacity,
              }}
              className="w-full text-center flex flex-col items-center will-change-transform"
            >
              <h1 className="text-white/95 font-normal tracking-[-0.036em] leading-[0.94] text-[clamp(3.1rem,8.4vw,7.4rem)] [text-wrap:balance] drop-shadow-[0_4px_26px_rgba(35,33,30,0.24)]">
                {t.hero.headline}
              </h1>
            </motion.div>
          </div>

          <motion.div
            style={{
              y: bottomAnchorsY,
              opacity: bottomAnchorsOpacity,
            }}
            className="w-full border-t border-white/18 bg-gradient-to-t from-[#322B24]/38 via-[#5D5347]/16 to-transparent will-change-transform"
          >
            <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-white/14">
              <div className="relative px-5 sm:px-8 lg:px-10 pt-5 pb-8 sm:pb-12 lg:min-h-[240px] flex flex-col justify-start">
                <div className="flex items-start justify-between">
                  <StarburstMark className="w-4 h-4 text-[#E86A17]" />
                  <span className="hidden lg:block -mt-5 -mr-10">
                    <CornerTriangle />
                  </span>
                </div>

                <div className="mt-4 text-white max-w-[230px]">
                  <p className="text-[19px] sm:text-[21px] font-normal leading-[1.24] tracking-[-0.015em]">
                    {t.hero.taglineLines[0]}
                    <br />
                    {t.hero.taglineLines[1]}
                    <br />
                    {t.hero.taglineLines[2]}
                  </p>
                  <p className="mt-3 text-[11px] text-white/70 tracking-[0.06em] uppercase font-mono whitespace-nowrap">
                    Denver Plaza · Bonamoussadi · {t.studio.hours}
                  </p>
                </div>
              </div>

              <div className="hidden lg:flex relative px-6 pt-3.5 pb-12 min-h-[240px] flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[10.5px] font-medium tracking-[0.14em] uppercase text-white/85">
                    <span aria-hidden="true" className="text-white/75">
                      •
                    </span>
                    {t.hero.pillarLeft}
                  </span>
                  <span className="-mt-3.5 -mr-6">
                    <CornerTriangle />
                  </span>
                </div>
              </div>

              <div className="hidden lg:flex relative px-6 pt-3.5 pb-12 min-h-[240px] flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[10.5px] font-medium tracking-[0.14em] uppercase text-white/85">
                    <span aria-hidden="true" className="text-white/75">
                      •
                    </span>
                    {t.hero.pillarRight}
                  </span>
                  <span className="-mt-3.5 -mr-6">
                    <CornerTriangle />
                  </span>
                </div>
              </div>

              <div className="relative px-5 sm:px-8 lg:px-10 pt-5 pb-8 sm:pb-12 lg:min-h-[240px] flex flex-col items-start sm:items-end justify-start text-left sm:text-right">
                <StarburstMark className="w-4 h-4 text-[#E86A17]" />

                <p className="mt-4 text-[13px] sm:text-[13.5px] leading-[1.58] text-white/90 max-w-[275px]">
                  {t.hero.description}
                </p>

                <button
                  type="button"
                  onClick={onBookNow}
                  className="mt-5 h-11 px-5 rounded-[6px] bg-[#E86A17] hover:bg-[#C9550E] active:scale-[0.99] border border-white/15 text-white text-[13px] font-semibold tracking-[0.01em] inline-flex items-center justify-center gap-3 shadow-[0_10px_28px_rgba(232,106,23,0.34)] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span>{t.hero.cta}</span>
                  <StarburstMark className="w-3.5 h-3.5 text-white" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
