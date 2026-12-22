import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ABOUT_STUDIO_IMAGE } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { calculateAverageRating } from '../utils/logic';

interface AboutSectionProps {
  onExploreServices: () => void;
}

export function AboutSection({ onExploreServices }: AboutSectionProps) {
  const { reviews } = useStore();
  const { t } = useLanguage();
  const { average } = calculateAverageRating(reviews);

  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const photoY = useTransform(scrollYProgress, [0, 1], [24, -24]);
  const photoScale = useTransform(scrollYProgress, [0, 1], [1.05, 1]);

  const metrics = [
    {
      value: t.about.metrics[0].value,
      label: t.about.metrics[0].label,
    },
    {
      value: `★ ${average.toFixed(1)} ${t.about.metrics[1].valueSuffix}`,
      label: t.about.metrics[1].label,
    },
    {
      value: t.about.metrics[2].value,
      label: t.about.metrics[2].label,
    },
  ];

  return (
    <section
      ref={sectionRef}
      id="about"
      aria-labelledby="about-heading"
      className="relative bg-[#F8F6F2] py-20 sm:py-28 scroll-mt-24 overflow-hidden"
    >
      <div className="max-w-[1360px] mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
            <div className="relative rounded-2xl overflow-hidden bg-[#EFECE6] border border-[#23211E]/10 aspect-[4/5]">
              <motion.img
                style={{ y: photoY, scale: photoScale }}
                src={ABOUT_STUDIO_IMAGE}
                alt={t.about.imageAlt}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center will-change-transform"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#23211E]/45 to-transparent"
              />

              <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between gap-3 px-4 py-3 rounded-xl backdrop-blur-md bg-white/20 border border-white/30 text-white">
                <span className="text-xs font-mono tabular-nums font-semibold tracking-[0.14em] uppercase">
                  {t.about.estBadge}
                </span>
                <span className="text-xs text-white/85 whitespace-nowrap">
                  {t.about.flagship}
                </span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 flex flex-col justify-between"
          >
            <div>
              <p className="text-xs font-mono font-medium tracking-[0.16em] uppercase text-[#68635C] inline-flex items-center gap-2">
                <span aria-hidden="true" className="text-[#14452F]">
                  •
                </span>
                {t.about.eyebrow}
              </p>

              <h2
                id="about-heading"
                className="mt-4 text-[clamp(2rem,3.6vw,3.2rem)] font-semibold tracking-[-0.03em] leading-[1.08] text-[#23211E] [text-wrap:balance]"
              >
                {t.about.heading}
              </h2>

              <div className="mt-5 space-y-4 text-[15.5px] leading-[1.7] text-[#68635C] max-w-2xl">
                <p>{t.about.p1}</p>
                <p>
                  {t.about.p2Prefix}{' '}
                  <span className="text-[#23211E] font-medium">
                    {t.about.p2Highlight}
                  </span>
                </p>
              </div>
            </div>

            <div className="mt-10 pt-8 border-t border-[#23211E]/10 grid grid-cols-1 sm:grid-cols-3 gap-5">
              {metrics.map((pillar, idx) => (
                <motion.div
                  key={pillar.value}
                  initial={{ opacity: 0, y: 14, scale: 0.97 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{
                    duration: 0.4,
                    delay: 0.1 + idx * 0.08,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="p-5 rounded-2xl bg-white border border-[#23211E]/10"
                >
                  <p className="text-[17px] font-semibold font-mono tabular-nums tracking-[-0.02em] text-[#23211E]">
                    {pillar.value}
                  </p>
                  <p className="mt-2 text-[13px] leading-[1.55] text-[#68635C]">
                    {pillar.label}
                  </p>
                </motion.div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs font-mono tabular-nums text-[#68635C]">
                {t.studio.district} · {t.studio.hours}
              </p>
              <button
                type="button"
                onClick={onExploreServices}
                className="h-11 px-5 rounded-xl bg-white hover:bg-[#EFECE6] border border-[#23211E]/12 text-[#23211E] text-[13.5px] font-semibold inline-flex items-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-[#14452F]"
              >
                <span>{t.about.cta}</span>
                <span aria-hidden="true">↓</span>
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
