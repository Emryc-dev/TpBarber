import { useMemo, useState } from 'react';
import {
  PlusIcon,
  SearchIcon,
  SparklesIcon,
  Trash2Icon,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/admin/components/ui/card';
import { Input } from '@/src/admin/components/ui/input';
import { useAdmin } from '@/src/admin/context/AdminContext';
import { useStore } from '@/src/context/StoreContext';
import { calculatePromoPriceFCFA, formatFCFA } from '@/src/utils/logic';
import { ProductThumbnail } from '@/src/admin/components/ProductThumbnail';
import { PromotionModal } from '@/src/admin/components/PromotionModal';

function formatDurationLabel(hours: number): string {
  if (hours === 168) return '7 jours';
  return `${hours}h`;
}

export function PromotionsView() {
  const {
    catalogProducts: baseProducts,
    promotions,
    createPromotion,
    togglePromotionActive,
    deletePromotion,
  } = useAdmin();
  const { refreshCatalog } = useStore();

  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const productMap = useMemo(
    () => new Map(baseProducts.map((p) => [p.id, p])),
    [baseProducts]
  );

  const filteredPromotions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return promotions.filter((promo) => {
      const matchesStatus =
        filter === 'all'
          ? true
          : filter === 'active'
          ? promo.active
          : !promo.active;
      const targetProd = promo.productId
        ? productMap.get(promo.productId)
        : undefined;
      const matchesQuery =
        q.length === 0 ||
        promo.title.toLowerCase().includes(q) ||
        (targetProd?.name.toLowerCase().includes(q) ?? false) ||
        (promo.targetType === 'global' && 'globale'.includes(q));
      return matchesStatus && matchesQuery;
    });
  }, [promotions, filter, query, productMap]);

  const activeCount = useMemo(
    () => promotions.filter((p) => p.active).length,
    [promotions]
  );

  return (
    <div className="space-y-4">
      <Card className="border-slate-200/80 shadow-xs">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5">
          <div>
            <CardTitle className="text-lg font-semibold text-[#23211E]">
              Promotions &amp; Fast Deals
            </CardTitle>
            <CardDescription className="text-slate-500">
              {activeCount}{' '}
              {activeCount > 1 ? 'offres actives' : 'offre active'} synchronisée
              {activeCount > 1 ? 's' : ''} en temps réel avec le Store TP Barber.
            </CardDescription>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="h-9 px-4 rounded-lg bg-[#14452F] hover:bg-[#0D3322] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <PlusIcon className="size-3.5" aria-hidden="true" />
            <span>Créer une promotion</span>
          </button>
        </CardHeader>

        <CardContent className="pt-5 space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 w-fit">
              {(
                [
                  { id: 'all', label: 'Toutes' },
                  { id: 'active', label: 'Actives' },
                  { id: 'inactive', label: 'Inactives' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    filter === tab.id
                      ? 'bg-white text-[#23211E] shadow-xs'
                      : 'text-slate-600 hover:text-[#23211E]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <SearchIcon className="size-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                aria-label="Rechercher une promotion"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher un titre ou un produit..."
                className="pl-8 h-9 border-slate-200 bg-white"
              />
            </div>
          </div>

          <div className="w-full max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200/80 bg-white">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-3 font-medium">Produit / Offre</th>
                  <th className="py-3 px-3 font-medium">Remise</th>
                  <th className="py-3 px-3 font-medium">Prix initial → Promo</th>
                  <th className="py-3 px-3 font-medium">Stock promo</th>
                  <th className="py-3 px-3 font-medium">Statut</th>
                  <th className="py-3 px-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {filteredPromotions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 text-center text-xs text-slate-500"
                    >
                      Aucune promotion ne correspond à ce filtre.
                    </td>
                  </tr>
                ) : (
                  filteredPromotions.map((promo) => {
                    const targetProduct = promo.productId
                      ? productMap.get(promo.productId)
                      : undefined;
                    const promoPrice = targetProduct
                      ? calculatePromoPriceFCFA(
                          targetProduct.priceFCFA,
                          promo.discountPercent
                        )
                      : null;
                    const stockRatio = Math.max(
                      0,
                      Math.min(
                        100,
                        Math.round(
                          (promo.promoStockRemaining /
                            Math.max(1, promo.promoStockLimit)) *
                            100
                        )
                      )
                    );

                    return (
                      <tr
                        key={promo.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3.5">
                            {targetProduct ? (
                              <ProductThumbnail
                                product={targetProduct}
                                sizeClass="w-12 h-12"
                              />
                            ) : (
                              <div className="w-12 h-12 shrink-0 rounded-lg bg-[#EAF3EE] border border-[#C5DDD0] flex items-center justify-center text-[#0D3322]">
                                <SparklesIcon className="size-5" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-medium text-[#23211E] truncate">
                                {promo.title}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5 truncate">
                                {targetProduct
                                  ? `${targetProduct.name} · ${formatDurationLabel(promo.durationHours)}`
                                  : `Offre Flash Globale · Tout le Store · ${formatDurationLabel(promo.durationHours)}`}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#EAF3EE] text-[#0D3322] text-xs font-mono tabular-nums font-semibold">
                            -{promo.discountPercent}%
                          </span>
                        </td>

                        <td className="py-3.5 px-4 font-mono tabular-nums">
                          {targetProduct && promoPrice !== null ? (
                            <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2">
                              <span className="text-xs text-slate-400 line-through">
                                {formatFCFA(targetProduct.priceFCFA)}
                              </span>
                              <span className="text-sm font-semibold text-[#23211E]">
                                {formatFCFA(promoPrice)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-600 font-sans">
                              Tous les articles (−{promo.discountPercent}%)
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="w-32 space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                              <span className="font-medium text-[#23211E]">
                                {promo.promoStockRemaining} / {promo.promoStockLimit}
                              </span>
                              <span className="text-[11px] text-slate-500">
                                restants
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#14452F]"
                                style={{ width: `${stockRatio}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={promo.active}
                              aria-label={`${promo.active ? 'Désactiver' : 'Activer'} la promotion ${promo.title}`}
                              onClick={() =>
                                void togglePromotionActive(promo.id).then(() =>
                                  refreshCatalog()
                                )
                              }
                              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14452F] ${
                                promo.active ? 'bg-[#14452F]' : 'bg-slate-300'
                              }`}
                            >
                              <span
                                className={`inline-block size-3.5 rounded-full bg-white shadow-xs transition-transform ${
                                  promo.active ? 'translate-x-4.5' : 'translate-x-0.5'
                                }`}
                              />
                            </button>
                            <span
                              className={`text-xs font-medium ${
                                promo.active ? 'text-[#0D3322]' : 'text-slate-400'
                              }`}
                            >
                              {promo.active ? 'Actif' : 'Inactif'}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              void deletePromotion(promo.id).then(() =>
                                refreshCatalog()
                              )
                            }
                            aria-label={`Supprimer la promotion ${promo.title}`}
                            className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2Icon className="size-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <PromotionModal
        open={modalOpen}
        products={baseProducts}
        onClose={() => setModalOpen(false)}
        onSubmit={(input) =>
          void createPromotion(input).then(() => refreshCatalog())
        }
      />
    </div>
  );
}
