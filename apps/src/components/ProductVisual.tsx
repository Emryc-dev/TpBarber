import { useState } from 'react';
import { StoreProduct, StudioArtworkVariant } from '../types';

function StudioApothecaryArtwork({
  variant,
  title,
  volume,
}: {
  variant: StudioArtworkVariant;
  title: string;
  volume: string;
}) {
  return (
    <div className="relative w-full h-full bg-gradient-to-br from-[#F2EFE9] via-[#EAE5DC] to-[#DFD8CC] flex items-center justify-center overflow-hidden select-none">
      {/* Subtle architectural travertine pedestal & studio light beam */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_28%_22%,rgba(255,255,255,0.65),transparent_58%)]"
      />
      <svg
        viewBox="0 0 400 300"
        className="w-full h-full relative z-10"
        role="img"
        aria-label={`${title} studio showcase`}
      >
        <defs>
          <linearGradient id={`stone-${variant}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E4DBCE" />
            <stop offset="100%" stopColor="#C9BCAA" />
          </linearGradient>
          <linearGradient id={`shadow-${variant}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#23211E" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#23211E" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Studio floor horizon */}
        <rect x="0" y="212" width="400" height="88" fill="#E6E0D6" />
        <line
          x1="0"
          y1="212"
          x2="400"
          y2="212"
          stroke="#23211E"
          strokeOpacity="0.06"
        />

        {/* Travertine plinth */}
        <rect
          x="74"
          y="210"
          width="252"
          height="32"
          rx="3"
          fill={`url(#stone-${variant})`}
        />
        <rect
          x="74"
          y="238"
          width="252"
          height="6"
          fill="#B6A896"
          opacity="0.7"
        />
        {/* Ground shadow */}
        <ellipse
          cx="222"
          cy="210"
          rx="68"
          ry="8"
          fill={`url(#shadow-${variant})`}
        />

        {variant === 'balm' && (
          <g>
            {/* Amber heavy glass apothecary balm jar */}
            <rect
              x="132"
              y="116"
              width="136"
              height="94"
              rx="14"
              fill="#6C4324"
            />
            <rect
              x="132"
              y="116"
              width="42"
              height="94"
              rx="12"
              fill="#8B5A32"
              opacity="0.45"
            />
            {/* Brushed matte stone cap */}
            <rect
              x="128"
              y="88"
              width="144"
              height="32"
              rx="6"
              fill="#23211E"
            />
            <rect
              x="134"
              y="91"
              width="48"
              height="26"
              rx="3"
              fill="#FFFFFF"
              opacity="0.08"
            />
            {/* Clean cream label */}
            <rect
              x="150"
              y="134"
              width="100"
              height="60"
              rx="3"
              fill="#F8F6F2"
            />
            <text
              x="200"
              y="154"
              textAnchor="middle"
              fill="#23211E"
              fontSize="9"
              fontWeight="700"
              letterSpacing="1.8"
            >
              TP BARBER
            </text>
            <text
              x="200"
              y="170"
              textAnchor="middle"
              fill="#68635C"
              fontSize="7.5"
              letterSpacing="0.8"
            >
              SHEA &amp; BAOBAB BALM
            </text>
            <text
              x="200"
              y="184"
              textAnchor="middle"
              fill="#14452F"
              fontSize="7"
              fontWeight="600"
            >
              {volume}
            </text>
          </g>
        )}

        {variant === 'detox' && (
          <g>
            {/* Tall matte charcoal architectural shampoo cylinder */}
            <rect
              x="154"
              y="74"
              width="92"
              height="136"
              rx="16"
              fill="#262421"
            />
            <rect
              x="160"
              y="78"
              width="22"
              height="128"
              rx="10"
              fill="#FFFFFF"
              opacity="0.07"
            />
            {/* Silver collar + minimalist flip cap */}
            <rect
              x="176"
              y="52"
              width="48"
              height="22"
              rx="4"
              fill="#D4CFC7"
            />
            <rect
              x="182"
              y="40"
              width="36"
              height="14"
              rx="3"
              fill="#23211E"
            />
            {/* Editorial front label */}
            <rect
              x="164"
              y="108"
              width="72"
              height="74"
              rx="2"
              fill="#F8F6F2"
            />
            <rect x="164" y="108" width="72" height="4" fill="#14452F" />
            <text
              x="200"
              y="130"
              textAnchor="middle"
              fill="#23211E"
              fontSize="8.5"
              fontWeight="700"
              letterSpacing="1.5"
            >
              TP BARBER
            </text>
            <text
              x="200"
              y="148"
              textAnchor="middle"
              fill="#68635C"
              fontSize="7"
            >
              CHARCOAL DETOX
            </text>
            <text
              x="200"
              y="159"
              textAnchor="middle"
              fill="#68635C"
              fontSize="6.5"
            >
              SCALP SHAMPOO
            </text>
            <text
              x="200"
              y="174"
              textAnchor="middle"
              fill="#23211E"
              fontSize="6.5"
              fontWeight="600"
            >
              {volume}
            </text>
          </g>
        )}

        {variant === 'brush' && (
          <g>
            {/* Ergonomic cedarwood boar-bristle wave brush */}
            {/* Bristle bed */}
            <path
              d="M116 178 C116 196, 152 208, 200 208 C248 208, 284 196, 284 178 L280 162 L120 162 Z"
              fill="#2B2622"
            />
            {/* Bristle texture strokes */}
            {Array.from({ length: 19 }).map((_, idx) => {
              const x = 128 + idx * 8;
              return (
                <line
                  key={idx}
                  x1={x}
                  y1={164}
                  x2={x}
                  y2={203}
                  stroke="#23211E"
                  strokeWidth="1.5"
                  opacity="0.65"
                />
              );
            })}
            {/* Sculpted cedarwood dome */}
            <path
              d="M108 158 C108 122, 148 104, 200 104 C252 104, 292 122, 292 158 C292 168, 282 172, 272 172 L128 172 C118 172, 108 168, 108 158 Z"
              fill="#7A5236"
            />
            <path
              d="M124 140 C142 118, 172 112, 210 112 C240 112, 268 122, 278 138"
              fill="none"
              stroke="#A37756"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.55"
            />
            {/* Engraved brand plate */}
            <rect
              x="166"
              y="132"
              width="68"
              height="20"
              rx="3"
              fill="#23211E"
              opacity="0.22"
            />
            <text
              x="200"
              y="145"
              textAnchor="middle"
              fill="#F8F6F2"
              fontSize="7.5"
              fontWeight="600"
              letterSpacing="1.4"
            >
              TP BARBER
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

interface ProductVisualProps {
  product: StoreProduct;
  className?: string;
  disableHoverZoom?: boolean;
  priority?: boolean;
}

export function ProductVisual({
  product,
  className = '',
  disableHoverZoom = false,
  priority = false,
}: ProductVisualProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = Boolean(product.image && failedUrl === product.image);
  const zoomClass = disableHoverZoom
    ? ''
    : 'transition-transform duration-500 ease-out group-hover:scale-105';

  if (product.image && !failed) {
    return (
      <div className={`relative overflow-hidden bg-[#EFECE6] ${className}`}>
        <img
          src={product.image}
          alt={`${product.name} — TP Barber ${product.category}`}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          onError={() => setFailedUrl(product.image ?? null)}
          className={`w-full h-full object-cover object-center ${zoomClass}`}
        />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#EFECE6] ${className}`}>
      <div className={`w-full h-full ${zoomClass}`}>
        <StudioApothecaryArtwork
          variant={product.artworkVariant ?? 'balm'}
          title={product.name}
          volume={product.volume}
        />
      </div>
    </div>
  );
}
