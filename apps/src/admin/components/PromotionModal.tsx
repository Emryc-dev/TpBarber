import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDownIcon, SparklesIcon, TagIcon, XIcon } from 'lucide-react';
import type {
  PromotionDurationHours,
  PromotionTargetType,
  StoreProduct,
} from '@/src/types';
import type { PromotionFormInput } from '@/src/context/StoreContext';
import { calculatePromoPriceFCFA, formatFCFA } from '@/src/utils/logic';
import { ProductThumbnail } from './ProductThumbnail';

interface PromotionModalProps {
  open: boolean;
  products: StoreProduct[];
  onClose: () => void;
  onSubmit: (input: PromotionFormInput) => void;
}

const DISCOUNT_PRESETS = [10, 15, 20, 25, 30];

const DURATION_OPTIONS: { value: PromotionDurationHours; label: string }[] = [
  { value: 24, label: '24 heures' },
  { value: 48, label: '48 heures' },
  { value: 168, label: '7 jours' },
];

export function PromotionModal({
  open,
  products,
  onClose,
  onSubmit,
}: PromotionModalProps) {
  const [targetType, setTargetType] = useState<PromotionTargetType>('product');
  const [selectedProductId, setSelectedProductId] = useState<string>(
    products[0]?.id ?? ''
  );
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [discountPercent, setDiscountPercent] = useState('20');
  const [promoStockLimit, setPromoStockLimit] = useState('10');
  const [durationHours, setDurationHours] =
    useState<PromotionDurationHours>(24);
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setTargetType('product');
    setSelectedProductId(products[0]?.id ?? '');
    setDropdownOpen(false);
    setTitle('');
    setDiscountPercent('20');
    setPromoStockLimit('10');
    setDurationHours(24);
    setActive(true);
  }, [open, products]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? products[0] ?? null,
    [products, selectedProductId]
  );

  const numericDiscount = Number(discountPercent) || 0;
  const previewBasePrice = selectedProduct?.priceFCFA ?? 6500;
  const previewPromoPrice = calculatePromoPriceFCFA(
    previewBasePrice,
    numericDiscount
  );

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    const pct = Number(discountPercent);
    const limit = Number(promoStockLimit);

    if (trimmedTitle.length < 3) {
      setError('Veuillez saisir un titre de promotion (au moins 3 caractères).');
      return;
    }
    if (targetType === 'product' && !selectedProduct) {
      setError('Veuillez sélectionner un produit cible.');
      return;
    }
    if (!Number.isFinite(pct) || pct < 5 || pct > 80) {
      setError('La remise doit être comprise entre 5% et 80%.');
      return;
    }
    if (!Number.isFinite(limit) || limit < 1) {
      setError('La quantité promo doit être d’au moins 1 pièce.');
      return;
    }

    onSubmit({
      title: trimmedTitle,
      targetType,
      productId: targetType === 'product' ? selectedProduct?.id : undefined,
      discountPercent: Math.round(pct),
      promoStockLimit: Math.round(limit),
      durationHours,
      active,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="promotion-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#23211E]/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="max-w-lg w-full max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-slate-200/90 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200/80">
          <div>
            <h2
              id="promotion-modal-title"
              className="text-lg font-semibold tracking-tight text-[#23211E]"
            >
              Créer une promotion
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Met à jour automatiquement le bandeau Fast Deals et les prix du Store.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre promotion"
            className="size-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-[#23211E] hover:bg-slate-100 transition-colors"
          >
            <XIcon className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {/* Target Type Switcher */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700">
              Cible de la promotion
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={targetType === 'product'}
                onClick={() => setTargetType('product')}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  targetType === 'product'
                    ? 'border-[#14452F] bg-[#EAF3EE]/60 text-[#23211E]'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <TagIcon className="size-3.5 text-[#14452F]" />
                  <span>Produit spécifique</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Cibler un soin ou coffret précis
                </p>
              </button>

              <button
                type="button"
                aria-pressed={targetType === 'global'}
                onClick={() => {
                  setTargetType('global');
                  setDropdownOpen(false);
                }}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  targetType === 'global'
                    ? 'border-[#14452F] bg-[#EAF3EE]/60 text-[#23211E]'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <SparklesIcon className="size-3.5 text-[#14452F]" />
                  <span>Offre Flash Globale</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Remise sur tout le catalogue Store
                </p>
              </button>
            </div>
          </div>

          {/* Product Picker with Thumbnail & Current Price */}
          {targetType === 'product' && selectedProduct && (
            <div className="space-y-1.5 relative">
              <label
                htmlFor="promo-product-trigger"
                className="block text-xs font-medium text-slate-700"
              >
                Produit concerné
              </label>
              <button
                id="promo-product-trigger"
                type="button"
                aria-expanded={dropdownOpen}
                onClick={() => setDropdownOpen((prev) => !prev)}
                className="w-full rounded-xl border border-slate-200 bg-white hover:border-[#14452F] p-2.5 flex items-center justify-between gap-3 text-left transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ProductThumbnail
                    product={selectedProduct}
                    sizeClass="w-10 h-10"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#23211E] truncate">
                      {selectedProduct.name}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-slate-500">
                      {selectedProduct.category} · {formatFCFA(selectedProduct.priceFCFA)}
                    </p>
                  </div>
                </div>
                <ChevronDownIcon
                  className={`size-4 text-slate-500 shrink-0 transition-transform ${
                    dropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {dropdownOpen && (
                <div
                  role="listbox"
                  aria-label="Choisir un produit"
                  className="absolute z-20 mt-1 w-full max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl divide-y divide-slate-100"
                >
                  {products.map((prod) => {
                    const isSelected = prod.id === selectedProduct.id;
                    return (
                      <button
                        key={prod.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setSelectedProductId(prod.id);
                          setDropdownOpen(false);
                        }}
                        className={`w-full p-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                          isSelected
                            ? 'bg-[#EAF3EE]/70'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ProductThumbnail
                            product={prod}
                            sizeClass="w-9 h-9"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#23211E] truncate">
                              {prod.name}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {prod.category} · Stock {prod.stock}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-mono tabular-nums font-medium text-[#0D3322] shrink-0">
                          {formatFCFA(prod.priceFCFA)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Promotion Title */}
          <div className="space-y-1">
            <label
              htmlFor="promo-title"
              className="block text-xs font-medium text-slate-700"
            >
              Titre de la promotion
            </label>
            <input
              id="promo-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. Fast Deal Week-end, Pack Barbe -25%..."
              required
              className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#23211E] focus:outline-none focus:border-[#14452F]"
            />
          </div>

          {/* Discount % + Live Calculation Box */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="promo-discount"
                className="text-xs font-medium text-slate-700"
              >
                Pourcentage de remise (%)
              </label>
              <div className="flex items-center gap-1">
                {DISCOUNT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDiscountPercent(String(preset))}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-mono tabular-nums font-medium border transition-colors ${
                      Number(discountPercent) === preset
                        ? 'bg-[#14452F] text-white border-[#14452F]'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    -{preset}%
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="sm:col-span-4 relative">
                <input
                  id="promo-discount"
                  type="number"
                  min={5}
                  max={80}
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  required
                  className="w-full h-10 rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-sm font-mono tabular-nums font-semibold text-[#23211E] focus:outline-none focus:border-[#14452F]"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500">
                  %
                </span>
              </div>

              {/* Live Calculated Promo Price Preview */}
              <div className="sm:col-span-8 rounded-xl bg-[#EAF3EE]/75 border border-[#C5DDD0] px-3.5 py-2 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-medium text-[#0D3322]">
                    {targetType === 'global'
                      ? 'Aperçu remise boutique'
                      : 'Nouveau prix calculé'}
                  </p>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-sm font-mono tabular-nums font-semibold text-[#23211E]">
                      {formatFCFA(previewPromoPrice)}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-500 line-through">
                      {formatFCFA(previewBasePrice)}
                    </span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-[#14452F] text-white text-xs font-mono tabular-nums font-semibold">
                  -{Math.max(0, Math.min(80, Math.round(numericDiscount)))}%
                </span>
              </div>
            </div>
          </div>

          {/* Quantity Limit & Validity Duration */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="promo-quantity"
                className="block text-xs font-medium text-slate-700"
              >
                Quantité promo limitée
              </label>
              <input
                id="promo-quantity"
                type="number"
                min={1}
                max={500}
                value={promoStockLimit}
                onChange={(e) => setPromoStockLimit(e.target.value)}
                required
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-mono tabular-nums text-[#23211E] focus:outline-none focus:border-[#14452F]"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="promo-duration"
                className="block text-xs font-medium text-slate-700"
              >
                Durée de validité
              </label>
              <select
                id="promo-duration"
                value={durationHours}
                onChange={(e) =>
                  setDurationHours(Number(e.target.value) as PromotionDurationHours)
                }
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-[#23211E] focus:outline-none focus:border-[#14452F]"
              >
                {DURATION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Activate Immediately Toggle */}
          <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 px-3.5 py-3 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#23211E]">
                Activer immédiatement dans le Store
              </p>
              <p className="text-[11px] text-slate-500">
                Affiche le bandeau Fast Deals et les prix barrés dès la création.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={active}
              aria-label="Activer immédiatement dans le Store"
              onClick={() => setActive((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14452F] ${
                active ? 'bg-[#14452F]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block size-4 rounded-full bg-white shadow-xs transition-transform ${
                  active ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200/80">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[#14452F] hover:bg-[#0D3322] text-white text-xs font-semibold transition-colors"
            >
              Enregistrer la promotion
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
