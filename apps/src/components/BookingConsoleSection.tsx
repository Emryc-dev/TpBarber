import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { STUDIO_TIME_SLOTS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import {
  getAvailableStudioDates,
  getNextAvailableStudioSlot,
} from '../utils/logic';

interface BookingConsoleSectionProps {
  onOpenBookingModal: () => void;
}

export function BookingConsoleSection({
  onOpenBookingModal,
}: BookingConsoleSectionProps) {
  const { appointments } = useStore();
  const { t, formatNextDay } = useLanguage();

  const nextAvailable = useMemo(() => {
    const now = new Date();
    const dates = getAvailableStudioDates(now, 6);
    const todayISO = `${now.getFullYear()}-${String(
      now.getMonth() + 1
    ).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    return getNextAvailableStudioSlot(
      dates,
      STUDIO_TIME_SLOTS,
      appointments,
      todayISO
    );
  }, [appointments]);

  return (
    <section
      id="book"
      aria-labelledby="booking-cta-heading"
      className="relative bg-[#EFECE6]/70 border-y border-[#23211E]/10 py-20 scroll-mt-24"
    >
      <div className="max-w-[1360px] mx-auto px-6 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-mono font-medium tracking-[0.16em] uppercase text-[#68635C] inline-flex items-center gap-2">
              <span aria-hidden="true" className="text-[#14452F]">
                •
              </span>
              {t.bookingBand.eyebrow}
            </p>
            <h2
              id="booking-cta-heading"
              className="mt-3 text-[clamp(1.9rem,3.2vw,2.75rem)] font-semibold tracking-[-0.03em] leading-[1.08] text-[#23211E] [text-wrap:balance]"
            >
              {t.bookingBand.heading}
            </h2>
            <p className="mt-3 text-[15.5px] leading-[1.6] text-[#68635C] max-w-xl">
              {t.bookingBand.subtitle}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3.5 shrink-0">
            <button
              type="button"
              onClick={onOpenBookingModal}
              className="group h-12 px-7 rounded-xl bg-[#14452F] hover:bg-[#0D3322] active:scale-[0.99] text-white text-[14.5px] font-semibold tracking-tight inline-flex items-center gap-2.5 transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14452F]"
            >
              <span>{t.bookingBand.cta}</span>
              <span
                aria-hidden="true"
                className="inline-block transition-transform duration-200 group-hover:translate-x-1"
              >
                →
              </span>
            </button>

            {nextAvailable && (
              <p className="px-3 py-1.5 rounded-lg bg-[#F8F6F2] border border-[#23211E]/10 text-xs text-[#68635C] whitespace-nowrap">
                {t.bookingBand.nextAvailable}{' '}
                <span className="font-mono tabular-nums font-semibold text-[#23211E]">
                  {formatNextDay(nextAvailable.dayLabel)},{' '}
                  {nextAvailable.timeSlot}
                </span>
              </p>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
