import { motion } from 'framer-motion';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { ClientDashboardSection } from '../types';
import { calculateAverageRating } from '../utils/logic';
import { TestimonialsSection } from './TestimonialsSection';

interface LoyaltyReviewsSectionProps {
  onExploreStore: () => void;
  onBookNow: () => void;
  onOpenProfile: (section?: ClientDashboardSection) => void;
}

export function LoyaltyReviewsSection({
  onExploreStore,
  onBookNow,
  onOpenProfile,
}: LoyaltyReviewsSectionProps) {
  const { reviews, user, openAuthModal } = useStore();
  const { t, localizeReview } = useLanguage();
  const { average, count } = calculateAverageRating(reviews);
  const localizedReviews = reviews.map(localizeReview);

  return (
    <section
      id="loyalty"
      aria-labelledby="loyalty-heading"
      className="relative z-0 bg-[#F8F6F2] pt-20 sm:pt-28 pb-12 md:pb-16"
    >
      <div className="max-w-[1360px] mx-auto px-6 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-[#23211E]/10">
          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#68635C]">
              {t.loyalty.eyebrow}
            </p>
            <h2
              id="loyalty-heading"
              className="mt-3 text-[clamp(1.9rem,3.3vw,2.9rem)] font-semibold tracking-[-0.03em] leading-[1.08] text-[#23211E] [text-wrap:balance]"
            >
              {t.loyalty.heading}
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onBookNow}
              className="h-10 px-4 rounded-xl bg-white border border-[#23211E]/12 hover:bg-[#EFECE6] text-[#23211E] text-[13px] font-semibold transition-colors whitespace-nowrap"
            >
              {t.loyalty.bookBtn}
            </button>
            <button
              type="button"
              onClick={onExploreStore}
              className="h-10 px-4 rounded-xl bg-[#14452F] hover:bg-[#0D3322] text-white text-[13px] font-semibold transition-colors whitespace-nowrap"
            >
              {t.loyalty.redeemBtn}
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {t.loyalty.steps.map((step, index) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{
                duration: 0.45,
                delay: index * 0.09,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="p-7 rounded-2xl bg-white border border-[#23211E]/10 flex flex-col justify-between min-h-[210px]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-mono tabular-nums font-semibold text-[#14452F]">
                    {step.number}
                  </span>
                  <span className="text-xs text-[#68635C]">{step.meta}</span>
                </div>
                <h3 className="mt-4 text-xl font-semibold tracking-[-0.02em] text-[#23211E]">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[#68635C]">
                  {step.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <TestimonialsSection
        reviews={localizedReviews}
        averageRating={average}
        reviewCount={count}
        isSignedIn={Boolean(user)}
        onActionClick={() =>
          user ? onOpenProfile('appointments') : openAuthModal('general')
        }
      />
    </section>
  );
}
