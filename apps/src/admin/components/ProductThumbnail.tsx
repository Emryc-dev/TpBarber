import { useState } from 'react';
import { PackageIcon } from 'lucide-react';
import type { StoreProduct } from '@/src/types';
import { ProductVisual } from '@/src/components/ProductVisual';

interface ProductThumbnailProps {
  product?: Pick<
    StoreProduct,
    'id' | 'name' | 'category' | 'volume' | 'image' | 'artworkVariant'
  >;
  imageUrl?: string;
  alt?: string;
  sizeClass?: string;
}

export function ProductThumbnail({
  product,
  imageUrl,
  alt,
  sizeClass = 'w-14 h-14',
}: ProductThumbnailProps) {
  const resolvedSrc = imageUrl ?? product?.image;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const hasFailed = Boolean(resolvedSrc && failedSrc === resolvedSrc);

  if (resolvedSrc && !hasFailed) {
    return (
      <div
        className={`${sizeClass} shrink-0 rounded-lg overflow-hidden bg-[#EFECE6] border border-slate-200`}
      >
        <img
          src={resolvedSrc}
          alt={alt ?? product?.name ?? 'Aperçu produit'}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(resolvedSrc)}
          className="w-full h-full object-cover object-center"
        />
      </div>
    );
  }

  if (product?.artworkVariant && !imageUrl) {
    return (
      <div
        className={`${sizeClass} shrink-0 rounded-lg overflow-hidden bg-[#EFECE6] border border-slate-200`}
      >
        <ProductVisual
          product={product as StoreProduct}
          disableHoverZoom
          className="w-full h-full"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} shrink-0 rounded-lg overflow-hidden bg-[#EFECE6] border border-slate-200 flex items-center justify-center text-[#68635C]`}
      aria-label={alt ?? product?.name ?? 'Image produit indisponible'}
    >
      <PackageIcon className="size-5 opacity-70" />
    </div>
  );
}
