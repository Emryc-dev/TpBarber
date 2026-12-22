import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { MinimalProductCard } from './MinimalProductCard';

interface StoreTeaserSectionProps {
  onExploreStore: () => void;
  onSelectProduct: (slug: string) => void;
}

const PREVIEW_IDS = [
  'atlas-cedar-beard-elixir',
  'architectural-matte-clay',
  'signature-barber-kit',
];

export function StoreTeaserSection({
  onExploreStore,
  onSelectProduct,
}: StoreTeaserSectionProps) {
  const { effectiveProducts } = useStore();
  const { t, localizeProduct } = useLanguage();
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const yCard0 = useTransform(scrollYProgress, [0, 1], [22, -16]);
  const yCard1 = useTransform(scrollYProgress, [0, 1], [34, -26]);
  const yCard2 = useTransform(scrollYProgress, [0, 1], [18, -14]);
  const cardParallax = [yCard0, yCard1, yCard2];

  const previewProducts = PREVIEW_IDS.map((id) =>
    effectiveProducts.find((p) => p.id === id)
  )
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map(localizeProduct);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="store-teaser-heading"
      className="bg-[#EFECE6] border-y border-[#23211E]/10 py-18 sm:py-24 overflow-hidden"
    >
      <div className="max-w-[1360px] mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#68635C]">
              {t.storeTeaser.eyebrow}
            </p>
            <h2
              id="store-teaser-heading"
              className="mt-3 text-[clamp(1.75rem,3vw,2.6rem)] font-semibold tracking-[-0.03em] leading-[1.1] text-[#23211E] [text-wrap:balance]"
            >
              {t.storeTeaser.heading}
            </h2>
            <p className="mt-3.5 text-[15.5px] leading-[1.6] text-[#68635C] max-w-md">
              {t.storeTeaser.body}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onExploreStore}
                className="h-12 px-6 rounded-xl bg-[#23211E] hover:bg-[#35322D] text-white text-[14px] font-semibold inline-flex items-center gap-2.5 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14452F]"
              >
                <span>{t.storeTeaser.cta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-xs text-[#68635C] font-mono tabular-nums">
                {t.storeTeaser.rateBadge}
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6">
            {previewProducts.map((product, index) => (
              <motion.div
                key={product.id}
                style={{ y: cardParallax[index] }}
                initial={{ opacity: 0, scale: 0.96 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  duration: 0.45,
                  delay: index * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <MinimalProductCard
                  product={product}
                  onSelectProduct={onSelectProduct}
                />
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
