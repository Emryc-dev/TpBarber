import React, { useEffect, useRef, useState } from 'react';
import { ImageIcon, Link2Icon, UploadIcon, XIcon } from 'lucide-react';
import type { StoreProduct } from '@/src/types';
import type { ProductFormInput } from '@/src/context/StoreContext';
import { useLanguage } from '@/src/context/LanguageContext';
import { ProductThumbnail } from './ProductThumbnail';

interface ProductModalProps {
  open: boolean;
  editingProduct: StoreProduct | null;
  onClose: () => void;
  onSubmit: (input: ProductFormInput, editingId?: string) => void;
}

const PRODUCT_CATEGORIES: StoreProduct['category'][] = [
  'Beard Care',
  'Hair Styling',
  'Shampoos & Wash',
  'Tools & Kits',
];

export function ProductModal({
  open,
  editingProduct,
  onClose,
  onSubmit,
}: ProductModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { localizeCategory } = useLanguage();

  const [photoMode, setPhotoMode] = useState<'url' | 'file'>('url');
  const [name, setName] = useState('');
  const [category, setCategory] =
    useState<StoreProduct['category']>('Beard Care');
  const [priceFCFA, setPriceFCFA] = useState('6000');
  const [stock, setStock] = useState('12');
  const [volume, setVolume] = useState('100 ml');
  const [shortDesc, setShortDesc] = useState('');
  const [ingredientsText, setIngredientsText] = useState('');
  const [barberTip, setBarberTip] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setUploadedFileName(null);

    if (editingProduct) {
      const isDataUrl = Boolean(editingProduct.image?.startsWith('data:'));
      setPhotoMode(isDataUrl ? 'file' : 'url');
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setPriceFCFA(String(editingProduct.priceFCFA));
      setStock(String(editingProduct.stock));
      setVolume(editingProduct.volume);
      setShortDesc(editingProduct.shortDesc);
      setIngredientsText(editingProduct.ingredients.join(', '));
      setBarberTip(editingProduct.barberTip);
      setImageUrl(editingProduct.image ?? '');
    } else {
      setPhotoMode('url');
      setName('');
      setCategory('Beard Care');
      setPriceFCFA('6000');
      setStock('12');
      setVolume('50 ml');
      setShortDesc('');
      setIngredientsText('');
      setBarberTip('');
      setImageUrl('');
    }
  }, [open, editingProduct]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Veuillez sélectionner un fichier image valide (JPG, PNG, WebP).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('La taille maximale de l’image est de 4 Mo.');
      return;
    }
    setError(null);
    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const numericPrice = Number(priceFCFA);
    const numericStock = Number(stock);

    if (trimmedName.length < 2) {
      setError('Le nom du produit doit contenir au moins 2 caractères.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice < 500) {
      setError('Le prix en FCFA doit être supérieur ou égal à 500 FCFA.');
      return;
    }
    if (!Number.isFinite(numericStock) || numericStock < 0) {
      setError('Le stock disponible ne peut pas être négatif.');
      return;
    }

    const parsedIngredients = ingredientsText
      .split(/[,\n]+/)
      .map((item) => item.trim())
      .filter(Boolean);

    onSubmit(
      {
        name: trimmedName,
        category,
        volume: volume.trim() || '100 ml',
        priceFCFA: Math.round(numericPrice),
        points: 0,
        stock: Math.round(numericStock),
        shortDesc: shortDesc.trim(),
        ingredients: parsedIngredients,
        barberTip: barberTip.trim(),
        image: imageUrl.trim() || undefined,
      },
      editingProduct?.id
    );
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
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
              id="product-modal-title"
              className="text-lg font-semibold tracking-tight text-[#23211E]"
            >
              {editingProduct ? 'Modifier le produit' : 'Ajouter un produit'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Synchronisé instantanément avec le catalogue du Store TP Barber.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre produit"
            className="size-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-[#23211E] hover:bg-slate-100 transition-colors"
          >
            <XIcon className="size-4" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="mt-5 space-y-4" noValidate>
          {/* Dual Image Picker + Live Preview */}
          <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-700">
                Photo du produit
              </span>
              <div
                role="tablist"
                aria-label="Mode d'ajout de photo"
                className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/70"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={photoMode === 'url'}
                  onClick={() => setPhotoMode('url')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    photoMode === 'url'
                      ? 'bg-white text-[#23211E] shadow-xs'
                      : 'text-slate-600 hover:text-[#23211E]'
                  }`}
                >
                  <Link2Icon className="size-3.5" />
                  <span>Lien URL</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={photoMode === 'file'}
                  onClick={() => setPhotoMode('file')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    photoMode === 'file'
                      ? 'bg-white text-[#23211E] shadow-xs'
                      : 'text-slate-600 hover:text-[#23211E]'
                  }`}
                >
                  <UploadIcon className="size-3.5" />
                  <span>Fichier local</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <ProductThumbnail
                product={editingProduct ?? undefined}
                imageUrl={imageUrl.trim() || undefined}
                alt={name || 'Aperçu photo produit'}
                sizeClass="w-16 h-16"
              />

              <div className="flex-1 min-w-0">
                {photoMode === 'url' ? (
                  <div className="space-y-1">
                    <label htmlFor="modal-prod-image-url" className="sr-only">
                      Lien URL de la photo
                    </label>
                    <input
                      id="modal-prod-image-url"
                      type="url"
                      value={imageUrl.startsWith('data:') ? '' : imageUrl}
                      onChange={(e) => {
                        setUploadedFileName(null);
                        setImageUrl(e.target.value);
                      }}
                      placeholder="https://... ou /src/assets/images/..."
                      className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-[#23211E] placeholder:text-slate-400 focus:outline-none focus:border-[#14452F]"
                    />
                    <p className="text-[11px] text-slate-500">
                      L’aperçu se met à jour dès que l’URL est saisie.
                    </p>
                  </div>
                ) : (
                  <div>
                    <input
                      ref={fileInputRef}
                      id="modal-prod-image-file"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full rounded-lg border border-slate-200 bg-white hover:border-[#14452F] hover:bg-[#EAF3EE]/30 px-3 py-2.5 text-left transition-colors flex items-center gap-2.5"
                    >
                      <span className="size-8 rounded-md bg-[#EAF3EE] text-[#0D3322] flex items-center justify-center shrink-0">
                        <ImageIcon className="size-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-medium text-[#23211E] truncate">
                          {uploadedFileName
                            ? uploadedFileName
                            : 'Choisir une image sur cet appareil'}
                        </span>
                        <span className="block text-[11px] text-slate-500">
                          JPG, PNG ou WebP · max 4 Mo
                        </span>
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Core Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2 space-y-1">
              <label
                htmlFor="modal-prod-name"
                className="block text-xs font-medium text-slate-700"
              >
                Nom du produit
              </label>
              <input
                id="modal-prod-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex. Pommade Mate Bois de Santal"
                required
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#23211E] focus:outline-none focus:border-[#14452F]"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="modal-prod-category"
                className="block text-xs font-medium text-slate-700"
              >
                Catégorie
              </label>
              <select
                id="modal-prod-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as StoreProduct['category'])
                }
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-[#23211E] focus:outline-none focus:border-[#14452F]"
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {localizeCategory(cat)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="modal-prod-volume"
                className="block text-xs font-medium text-slate-700"
              >
                Contenance
              </label>
              <input
                id="modal-prod-volume"
                type="text"
                value={volume}
                onChange={(e) => setVolume(e.target.value)}
                placeholder="50 ml, 100 ml, 3-Piece Set..."
                required
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#23211E] focus:outline-none focus:border-[#14452F]"
              />
            </div>
          </div>

          {/* Pricing & Stock */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="modal-prod-price"
                className="block text-xs font-medium text-slate-700"
              >
                Prix (FCFA)
              </label>
              <input
                id="modal-prod-price"
                type="number"
                min={500}
                step={100}
                value={priceFCFA}
                onChange={(e) => setPriceFCFA(e.target.value)}
                required
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-mono tabular-nums text-[#23211E] focus:outline-none focus:border-[#14452F]"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="modal-prod-stock"
                className="block text-xs font-medium text-slate-700"
              >
                Stock
              </label>
              <input
                id="modal-prod-stock"
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                required
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-mono tabular-nums text-[#23211E] focus:outline-none focus:border-[#14452F]"
              />
            </div>
          </div>

          {/* Editorial Copy */}
          <div className="space-y-1">
            <label
              htmlFor="modal-prod-desc"
              className="block text-xs font-medium text-slate-700"
            >
              Description
            </label>
            <textarea
              id="modal-prod-desc"
              rows={2}
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              placeholder="Décrivez la texture, le fini et les bénéfices pour le climat de Douala..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#23211E] focus:outline-none focus:border-[#14452F]"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="modal-prod-ingredients"
              className="block text-xs font-medium text-slate-700"
            >
              Ingrédients clés (séparés par des virgules)
            </label>
            <input
              id="modal-prod-ingredients"
              type="text"
              value={ingredientsText}
              onChange={(e) => setIngredientsText(e.target.value)}
              placeholder="Huile d'argan bio, Argile blanche, Bois de cèdre..."
              className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#23211E] focus:outline-none focus:border-[#14452F]"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="modal-prod-tip"
              className="block text-xs font-medium text-slate-700"
            >
              Conseils du barbier
            </label>
            <textarea
              id="modal-prod-tip"
              rows={2}
              value={barberTip}
              onChange={(e) => setBarberTip(e.target.value)}
              placeholder="Astuce d'application recommandée par l'équipe TP Barber..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#23211E] focus:outline-none focus:border-[#14452F]"
            />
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
              {editingProduct
                ? 'Enregistrer les modifications'
                : 'Publier dans le Store'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
