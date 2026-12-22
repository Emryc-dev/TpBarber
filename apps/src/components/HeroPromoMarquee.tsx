import { useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { isPromotionCurrentlyActive } from '../utils/logic';

interface HeroPromoMarqueeProps {
  onExploreStore: () => void;
}

interface MarqueeSegment {
  id: string;
  badge?: string;
  label: string;
  clickable?: boolean;
}

export function HeroPromoMarquee({ onExploreStore }: HeroPromoMarqueeProps) {
  const { promotions } = useStore();
  const { lang } = useLanguage();
  const isFr = lang === 'fr';

  const activePromos = useMemo(
    () => promotions.filter((p) => isPromotionCurrentlyActive(p)),
    [promotions]
  );

  const segments = useMemo<MarqueeSegment[]>(() => {
    const baseItems: MarqueeSegment[] = isFr
      ? [
          { id: 'barber', label: 'BARBIER · COIFFURE & SOIN BARBE DOUALA' },
          { id: 'store', label: 'BOUTIQUE · SOINS ARTISANAUX & LIVRAISON', clickable: true },
          { id: 'loyalty', label: 'FIDÉLITÉ · 10 PTS = 100 FCFA DE CRÉDIT' },
        ]
      : [
          { id: 'barber', label: 'BARBER · PRECISION CUTS & BEARD RITUALS' },
          { id: 'store', label: 'STORE · GROOMING ESSENTIALS & DELIVERY', clickable: true },
          { id: 'loyalty', label: 'LOYALTY · 10 PTS = 100 FCFA STORE CREDIT' },
        ];

    if (activePromos.length === 0) {
      return [
        ...baseItems,
        {
          id: 'promo-fallback',
          badge: 'PROMO',
          label: isFr
            ? 'OFFRES FLASH STUDIO SUR LA BOUTIQUE'
            : 'LIVE STUDIO FLASH DEALS IN STORE',
          clickable: true,
        },
      ];
    }

    // Interleave live Admin promotions with Barber + Store highlights
    const combined: MarqueeSegment[] = [];
    activePromos.forEach((promo, idx) => {
      combined.push({
        id: `promo-${promo.id}`,
        badge: `PROMO -${promo.discountPercent}%`,
        label: promo.title.toUpperCase(),
        clickable: true,
      });
      const base = baseItems[idx % baseItems.length];
      if (base) {
        combined.push({ ...base, id: `${base.id}-${idx}` });
      }
    });

    if (activePromos.length === 1) {
      combined.push(baseItems[1], baseItems[2]);
    }

    return combined;
  }, [activePromos, isFr]);

  // Duplicate twice for seamless 0% -> -50% infinite loop
  const renderPass = (passKey: string, ariaHidden?: boolean) => (
    <div
      key={passKey}
      aria-hidden={ariaHidden}
      className="flex items-center shrink-0"
    >
      {segments.map((seg) => (
        <div
          key={`${passKey}-${seg.id}`}
          className="inline-flex items-center gap-4 px-5"
        >
          {seg.clickable ? (
            <button
              type="button"
              onClick={onExploreStore}
              className="inline-flex items-center gap-2.5 text-white hover:text-[#FFD6B8] transition-colors whitespace-nowrap"
            >
              {seg.badge && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E86A17] text-white text-[10.5px] font-mono font-bold tracking-[0.08em] uppercase shadow-xs">
                  <Sparkles className="size-3" />
                  {seg.badge}
                </span>
              )}
              <span className="text-[12px] sm:text-[12.5px] font-mono font-semibold tracking-[0.14em] uppercase">
                {seg.label}
              </span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-2.5 text-white/92 whitespace-nowrap">
              <span className="text-[12px] sm:text-[12.5px] font-mono font-medium tracking-[0.14em] uppercase">
                {seg.label}
              </span>
            </span>
          )}
          <span
            aria-hidden="true"
            className="text-[#E86A17] text-sm select-none leading-none"
          >
            ✦
          </span>
        </div>
      ))}
    </div>
  );

  return (
    <section
      aria-label={isFr ? 'Bandeau promotions et services' : 'Promotions and studio highlights'}
      className="tp-marquee-wrapper relative w-full overflow-hidden bg-[#14452F] border-y border-[#E86A17]/40 py-3.5 select-none"
    >
      <div className="tp-marquee-track">
        {renderPass('pass-a', false)}
        {renderPass('pass-b', true)}
      </div>
    </section>
  );
}
