import { useState } from 'react';
import { BRAND_LOGO_IMAGE } from '../data/catalog';

interface BrandMarkProps {
  inverted?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export function BrandMark({
  inverted = false,
  size = 'md',
  showWordmark = true,
}: BrandMarkProps) {
  const [imgError, setImgError] = useState(false);

  const boxClass =
    size === 'lg'
      ? 'h-16 w-16 rounded-xl'
      : size === 'xs'
      ? 'h-6 w-6 rounded-[5px]'
      : size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : 'h-11 w-11 rounded-lg';

  const textClass =
    size === 'lg'
      ? 'text-lg font-semibold tracking-tight'
      : size === 'xs'
      ? 'text-[13.5px] sm:text-[14px] font-medium tracking-[-0.015em]'
      : 'text-[15px] font-semibold tracking-tight';

  const gapClass = size === 'xs' ? 'gap-2' : 'gap-2.5';

  return (
    <span className={`inline-flex items-center ${gapClass} whitespace-nowrap shrink-0`}>
      <span
        className={`relative overflow-hidden ${boxClass} shrink-0 flex items-center justify-center ${
          inverted
            ? 'bg-[#F8F6F2]/92 border border-white/35 shadow-[0_1px_4px_rgba(35,33,30,0.1)] p-0.5'
            : 'bg-transparent'
        }`}
      >
        {!imgError ? (
          <img
            src={BRAND_LOGO_IMAGE}
            alt="TP Barber"
            referrerPolicy="no-referrer"
            decoding="async"
            onError={() => setImgError(true)}
            className="w-full h-full object-contain mix-blend-multiply"
          />
        ) : (
          <span className="text-xs font-bold tracking-tighter text-[#23211E]">
            TP
          </span>
        )}
      </span>
      {showWordmark && (
        <span
          className={`${textClass} ${
            inverted ? 'text-white' : 'text-[#23211E]'
          } transition-colors duration-200`}
        >
          TP Barber
        </span>
      )}
    </span>
  );
}
