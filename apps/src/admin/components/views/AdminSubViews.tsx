import React, { useMemo, useState } from 'react';
import {
  CheckIcon,
  DownloadIcon,
  MinusIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react';
import { Button } from '@/src/admin/components/ui/button';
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
import { useLanguage } from '@/src/context/LanguageContext';
import {
  filterAdminAppointments,
  filterAdminOrders,
  formatAdminDateFR,
  formatAdminFCFA,
  getClientInitials,
  type AdminOrder,
} from '@/src/admin/utils/adminLogic';
import type { ProductCategory, StoreProduct } from '@/src/types';
import { ProductThumbnail } from '@/src/admin/components/ProductThumbnail';
import { ProductModal } from '@/src/admin/components/ProductModal';
import { BarberScheduleCard } from '@/src/admin/components/BarberScheduleCard';

const STATUS_BADGE_MAP = {
  upcoming: {
    label: 'À venir',
    className:
      'bg-[#EAF3EE] text-[#0D3322] border border-[#C5DDD0]',
  },
  completed: {
    label: 'Validé',
    className:
      'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
  },
  cancelled: {
    label: 'Annulé',
    className:
      'bg-rose-50 text-rose-700 border border-rose-200/80',
  },
} as const;

export function AppointmentsView() {
  const { appointments, createAppointment, updateAppointmentStatus } = useAdmin();
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'upcoming' | 'completed' | 'cancelled'
  >('all');
  const [query, setQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('+237 6 ');
  const [barber, setBarber] = useState('Thierry P.');
  const [serviceName, setServiceName] = useState('Skin Fade & Taper');
  const [dateISO, setDateISO] = useState('2026-12-01');
  const [timeSlot, setTimeSlot] = useState('16:00');
  const [totalFCFA, setTotalFCFA] = useState('4500');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(
    () => filterAdminAppointments(appointments, statusFilter, query),
    [appointments, statusFilter, query]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const res = await createAppointment({
        clientName,
        clientPhone,
        barber,
        serviceName,
        dateISO,
        timeSlot,
        totalFCFA: Number(totalFCFA),
        durationMin: 45,
      });
      if (!res.ok) {
        setFormError(res.error ?? 'Impossible de créer la réservation.');
        return;
      }
      setClientName('');
      setShowAddForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <BarberScheduleCard />
      <Card className="border-slate-200/80 shadow-xs">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5">
          <div>
            <CardTitle className="text-lg font-semibold text-[#23211E]">
              Réservations &amp; Planning Salon
            </CardTitle>
            <CardDescription className="text-slate-500">
              Suivi des rendez-vous Bonamoussadi, validation des prestations et crédit de points fidélité.
            </CardDescription>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="h-9 px-4 rounded-lg bg-[#14452F] hover:bg-[#0D3322] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            {showAddForm ? (
              <XIcon className="size-3.5" aria-hidden="true" />
            ) : (
              <PlusIcon className="size-3.5" aria-hidden="true" />
            )}
            <span>{showAddForm ? 'Fermer' : 'Nouvelle réservation'}</span>
          </button>
        </CardHeader>

        {showAddForm && (
          <CardContent className="border-b border-slate-200/80 bg-slate-50/70 py-5">
            <form
              onSubmit={handleCreate}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
            >
              <div className="space-y-1">
                <label htmlFor="walkin-name" className="text-xs font-medium text-slate-700">
                  Nom du client
                </label>
                <Input
                  id="walkin-name"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Samuel Eto'o"
                  className="bg-white border-slate-200 h-9"
                  required
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="walkin-service" className="text-xs font-medium text-slate-700">
                  Prestation
                </label>
                <Input
                  id="walkin-service"
                  value={serviceName}
                  onChange={(e) => setServiceName(e.target.value)}
                  className="bg-white border-slate-200 h-9"
                  required
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="walkin-barber" className="text-xs font-medium text-slate-700">
                  Barbier
                </label>
                <Input
                  id="walkin-barber"
                  value={barber}
                  onChange={(e) => setBarber(e.target.value)}
                  className="bg-white border-slate-200 h-9"
                  required
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="walkin-price" className="text-xs font-medium text-slate-700">
                  Montant (FCFA)
                </label>
                <Input
                  id="walkin-price"
                  type="number"
                  min={500}
                  value={totalFCFA}
                  onChange={(e) => setTotalFCFA(e.target.value)}
                  className="bg-white border-slate-200 h-9 font-mono tabular-nums"
                  required
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="walkin-phone" className="text-xs font-medium text-slate-700">
                  Téléphone +237
                </label>
                <Input
                  id="walkin-phone"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  className="bg-white border-slate-200 h-9 font-mono tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="walkin-date" className="text-xs font-medium text-slate-700">
                  Date
                </label>
                <Input
                  id="walkin-date"
                  type="date"
                  value={dateISO}
                  onChange={(e) => setDateISO(e.target.value)}
                  className="bg-white border-slate-200 h-9"
                  required
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="walkin-time" className="text-xs font-medium text-slate-700">
                  Heure
                </label>
                <Input
                  id="walkin-time"
                  type="time"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="bg-white border-slate-200 h-9"
                  required
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full h-9 rounded-lg bg-[#14452F] hover:bg-[#0D3322] disabled:opacity-60 text-white text-xs font-semibold transition-colors"
                >
                  {saving ? 'Enregistrement...' : 'Confirmer le créneau'}
                </button>
              </div>
              {formError && (
                <p
                  role="alert"
                  className="sm:col-span-2 lg:col-span-4 text-xs font-medium text-rose-700"
                >
                  {formError}
                </p>
              )}
            </form>
          </CardContent>
        )}

        <CardContent className="pt-5 space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 w-fit">
              {(
                [
                  { id: 'all', label: 'Tous' },
                  { id: 'upcoming', label: 'À venir' },
                  { id: 'completed', label: 'Validés' },
                  { id: 'cancelled', label: 'Annulés' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    statusFilter === tab.id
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
                aria-label="Rechercher une réservation"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher client, prestation..."
                className="pl-8 h-9 border-slate-200 bg-white"
              />
            </div>
          </div>

          <div className="w-full max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200/80 bg-white">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-3 font-medium">Client</th>
                  <th className="py-3 px-3 font-medium">Prestation(s)</th>
                  <th className="py-3 px-3 font-medium">Date &amp; Heure</th>
                  <th className="py-3 px-3 font-medium text-right">Montant FCFA</th>
                  <th className="py-3 px-3 font-medium">Statut</th>
                  <th className="py-3 px-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 text-center text-xs text-slate-500"
                    >
                      Aucune réservation ne correspond à ce filtre.
                    </td>
                  </tr>
                ) : (
                  filtered.map((appt) => {
                    const statusBadge = STATUS_BADGE_MAP[appt.status];
                    return (
                      <tr
                        key={appt.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <span className="size-9 rounded-full bg-[#EAF3EE] text-[#0D3322] text-xs font-semibold flex items-center justify-center shrink-0">
                              {getClientInitials(appt.clientName)}
                            </span>
                            <div className="min-w-0">
                              <p className="font-medium text-[#23211E] truncate">
                                {appt.clientName}
                              </p>
                              <p className="text-xs font-mono tabular-nums text-slate-500">
                                {appt.clientPhone}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <p className="font-medium text-[#23211E]">
                            {appt.serviceName}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Barbier : {appt.barber} · +{appt.pointsEarned} PTS
                          </p>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <p className="text-sm text-[#23211E]">
                            {formatAdminDateFR(appt.dateISO)}
                          </p>
                          <p className="text-xs font-mono tabular-nums text-slate-500">
                            {appt.timeSlot} ({appt.durationMin} min)
                          </p>
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono text-sm tabular-nums font-semibold text-[#23211E] whitespace-nowrap">
                          {formatAdminFCFA(appt.totalFCFA)}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium ${statusBadge.className}`}
                          >
                            {statusBadge.label}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            {appt.status === 'upcoming' ? (
                              <>
                                <button
                                  type="button"
                                  aria-label={`Valider et créditer le rendez-vous de ${appt.clientName}`}
                                  onClick={() =>
                                    void updateAppointmentStatus(appt.id, 'completed')
                                  }
                                  className="h-8 px-3 rounded-lg bg-[#14452F] hover:bg-[#0D3322] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                                >
                                  <CheckIcon className="size-3.5" aria-hidden="true" />
                                  <span>Valider &amp; Créditer</span>
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Annuler le rendez-vous de ${appt.clientName}`}
                                  onClick={() =>
                                    void updateAppointmentStatus(appt.id, 'cancelled')
                                  }
                                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 text-xs font-medium text-slate-600 transition-colors"
                                >
                                  Annuler
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                aria-label={`Rouvrir le rendez-vous de ${appt.clientName}`}
                                onClick={() =>
                                  void updateAppointmentStatus(appt.id, 'upcoming')
                                }
                                className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 transition-colors"
                              >
                                Rouvrir
                              </button>
                            )}
                          </div>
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
    </div>
  );
}

export function OrdersView({
  view,
}: {
  view: 'all' | 'unfulfilled' | 'returns';
}) {
  const { orders, updateOrderStatus, exportSalesCsv, setActivePath } = useAdmin();
  const { lang } = useLanguage();
  const isFr = lang === 'fr';
  const [query, setQuery] = useState('');

  const filtered = useMemo(
    () => filterAdminOrders(orders, view, query),
    [orders, view, query]
  );

  const statuses: AdminOrder['status'][] = [
    'Ready at Salon',
    'Out for Delivery',
    'Completed',
    'Returned',
  ];

  const getOrderStatusLabel = (status: AdminOrder['status']) => {
    if (!isFr) return status;
    switch (status) {
      case 'Ready at Salon':
        return 'Prête au salon';
      case 'Out for Delivery':
        return 'En cours de livraison';
      case 'Completed':
        return 'Terminée';
      case 'Returned':
        return 'Retournée';
      default:
        return status;
    }
  };

  return (
    <Card className="border-slate-200/80 shadow-xs">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5">
        <div>
          <CardTitle className="text-lg font-semibold text-[#23211E]">
            {view === 'unfulfilled'
              ? 'Commandes en attente'
              : view === 'returns'
              ? 'Retours Boutique'
              : 'Toutes les commandes Store'}
          </CardTitle>
          <CardDescription className="text-slate-500">
            Suivi des retraits salon Bonamoussadi, livraisons Douala et retours.
          </CardDescription>
        </div>
        <Button size="sm" variant="outline" onClick={exportSalesCsv}>
          <DownloadIcon />
          <span>Exporter CSV</span>
        </Button>
      </CardHeader>

      <CardContent className="pt-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 w-fit">
            {(
              [
                { id: 'all', label: 'Toutes', path: '#/orders/all' },
                { id: 'unfulfilled', label: 'En attente', path: '#/orders/unfulfilled' },
                { id: 'returns', label: 'Retours', path: '#/orders/returns' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActivePath(tab.path)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  view === tab.id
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
              aria-label="Rechercher une commande"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="N° commande ou nom du client..."
              className="pl-8 h-9 border-slate-200 bg-white"
            />
          </div>
        </div>

        <div className="w-full max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200/80 bg-white">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-3 font-medium">Commande</th>
                <th className="py-3 px-3 font-medium">Client</th>
                <th className="py-3 px-3 font-medium">Articles</th>
                <th className="py-3 px-3 font-medium">Mode</th>
                <th className="py-3 px-3 font-medium text-right">Montant FCFA</th>
                <th className="py-3 px-3 font-medium">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-xs text-slate-500"
                  >
                    Aucune commande dans cette vue.
                  </td>
                </tr>
              ) : (
                filtered.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums font-medium text-[#23211E]">
                      #{order.id}
                      <span className="block text-[11px] font-normal text-slate-500 font-sans mt-0.5">
                        {formatAdminDateFR(order.createdAtISO)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#23211E]">
                      {order.clientName}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                      {order.itemsSummary}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {order.deliveryMethod === 'pickup'
                        ? 'Retrait salon'
                        : 'Livraison Douala'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-sm tabular-nums font-semibold text-[#23211E]">
                      {formatAdminFCFA(order.totalFCFA)}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        aria-label={`Statut de la commande ${order.id}`}
                        value={order.status}
                        onChange={(e) =>
                          void updateOrderStatus(
                            order.id,
                            e.target.value as AdminOrder['status']
                          )
                        }
                        className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#23211E] focus:outline-none focus:border-[#14452F]"
                      >
                        {statuses.map((st) => (
                          <option key={st} value={st}>
                            {getOrderStatusLabel(st)}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

const PRODUCT_FILTER_CATEGORIES: ProductCategory[] = [
  'All',
  'Beard Care',
  'Hair Styling',
  'Shampoos & Wash',
  'Tools & Kits',
];

export function ProductsView({
  mode,
}: {
  mode: 'catalog' | 'inventory';
}) {
  const {
    addProductModalOpen,
    setAddProductModalOpen,
    catalogProducts: baseProducts,
    effectiveCatalogProducts: effectiveProducts,
    createFullProduct,
    editFullProduct,
    deleteProduct,
    adjustProductStock,
  } = useAdmin();
  const { refreshCatalog } = useStore();
  const { localizeCategory } = useLanguage();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ProductCategory>('All');
  const [editingProduct, setEditingProduct] = useState<StoreProduct | null>(null);

  const isModalOpen = addProductModalOpen || editingProduct !== null;

  const baseProductMap = useMemo(
    () => new Map(baseProducts.map((p) => [p.id, p])),
    [baseProducts]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = effectiveProducts.filter((p) => {
      const matchesCat =
        categoryFilter === 'All' || p.category === categoryFilter;
      const matchesQuery =
        q.length === 0 ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.volume.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
    return mode === 'inventory'
      ? [...list].sort((a, b) => a.stock - b.stock)
      : list;
  }, [effectiveProducts, query, categoryFilter, mode]);

  const handleCloseModal = () => {
    setAddProductModalOpen(false);
    setEditingProduct(null);
  };

  return (
    <div className="space-y-4">
      <BarberScheduleCard />
      <Card className="border-slate-200/80 shadow-xs">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5">
          <div>
            <CardTitle className="text-lg font-semibold text-[#23211E]">
              {mode === 'inventory'
                ? 'Niveaux de Stock Boutique'
                : 'Catalogue Produits Store'}
            </CardTitle>
            <CardDescription className="text-slate-500">
              {mode === 'inventory'
                ? 'Trié du stock le plus bas au plus élevé pour réapprovisionnement Bonamoussadi.'
                : 'Chaque modification ou ajout apparaît en temps réel dans le Store TP Barber.'}
            </CardDescription>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setAddProductModalOpen(true);
            }}
            className="h-9 px-4 rounded-lg bg-[#14452F] hover:bg-[#0D3322] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <PlusIcon className="size-3.5" aria-hidden="true" />
            <span>Ajouter un produit</span>
          </button>
        </CardHeader>

        <CardContent className="pt-5 space-y-4">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 overflow-x-auto max-w-full">
              {PRODUCT_FILTER_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-white text-[#23211E] shadow-xs'
                      : 'text-slate-600 hover:text-[#23211E]'
                  }`}
                >
                  {localizeCategory(cat)}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72">
              <SearchIcon className="size-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                aria-label="Rechercher un produit"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filtrer par nom ou catégorie..."
                className="pl-8 h-9 border-slate-200 bg-white"
              />
            </div>
          </div>

          <div className="w-full max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200/80 bg-white">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-3 font-medium">Produit</th>
                  <th className="py-3 px-3 font-medium">Catégorie</th>
                  <th className="py-3 px-3 font-medium text-right">Prix FCFA</th>
                  <th className="py-3 px-3 font-medium text-center">Stock</th>
                  <th className="py-3 px-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-10 text-center text-xs text-slate-500"
                    >
                      Aucun produit ne correspond à votre recherche.
                    </td>
                  </tr>
                ) : (
                  filtered.map((product) => {
                    const baseProd = baseProductMap.get(product.id) ?? product;
                    return (
                      <tr
                        key={product.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3.5">
                            <ProductThumbnail
                              product={product}
                              sizeClass="w-14 h-14"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="font-medium text-[#23211E] truncate">
                                  {product.name}
                                </p>
                                {product.promoDiscountPct && (
                                  <span className="shrink-0 px-1.5 py-0.5 rounded bg-[#EAF3EE] text-[#0D3322] text-[10.5px] font-mono tabular-nums font-semibold">
                                    -{product.promoDiscountPct}%
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {product.volume}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {localizeCategory(product.category)}
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          <span className="text-sm font-semibold text-[#23211E]">
                            {formatAdminFCFA(product.priceFCFA)}
                          </span>
                          {product.originalPriceFCFA &&
                            product.originalPriceFCFA > product.priceFCFA && (
                              <span className="block text-[11px] text-slate-400 line-through">
                                {formatAdminFCFA(product.originalPriceFCFA)}
                              </span>
                            )}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              aria-label={`Diminuer le stock de ${product.name}`}
                              onClick={() =>
                                void adjustProductStock(
                                  product.id,
                                  Math.max(0, product.stock - 1)
                                ).then(() => refreshCatalog())
                              }
                              className="size-7 rounded-md border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 transition-colors"
                            >
                              <MinusIcon className="size-3.5" />
                            </button>
                            <span
                              className={`min-w-8 text-center font-mono text-xs tabular-nums font-semibold ${
                                product.stock <= 8
                                  ? 'text-amber-700'
                                  : 'text-[#23211E]'
                              }`}
                            >
                              {product.stock}
                            </span>
                            <button
                              type="button"
                              aria-label={`Augmenter le stock de ${product.name}`}
                              onClick={() =>
                                void adjustProductStock(
                                  product.id,
                                  product.stock + 1
                                ).then(() => refreshCatalog())
                              }
                              className="size-7 rounded-md border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 transition-colors"
                            >
                              <PlusIcon className="size-3.5" />
                            </button>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-label={`Modifier ${product.name}`}
                              onClick={() => {
                                setAddProductModalOpen(false);
                                setEditingProduct(baseProd);
                              }}
                              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors"
                            >
                              <PencilIcon className="size-3.5" aria-hidden="true" />
                              <span>Éditer</span>
                            </button>
                            <button
                              type="button"
                              aria-label={`Supprimer ${product.name}`}
                              onClick={() =>
                                void deleteProduct(product.id).then(() =>
                                  refreshCatalog()
                                )
                              }
                              className="size-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2Icon className="size-4" />
                            </button>
                          </div>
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

      <ProductModal
        open={isModalOpen}
        editingProduct={editingProduct}
        onClose={handleCloseModal}
        onSubmit={(input, editingId) => {
          if (editingId) {
            void editFullProduct(editingId, input).then(() => refreshCatalog());
          } else {
            void createFullProduct(input).then(() => refreshCatalog());
          }
        }}
      />
    </div>
  );
}

export function CustomersView() {
  const { customers, adjustCustomerPoints } = useAdmin();
  const [tierFilter, setTierFilter] = useState<'all' | 'vip' | 'regular'>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => {
      const matchesTier =
        tierFilter === 'all'
          ? true
          : tierFilter === 'vip'
          ? c.points >= 300
          : c.points < 300;
      const matchesQuery =
        q.length === 0 ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q);
      return matchesTier && matchesQuery;
    });
  }, [customers, tierFilter, query]);

  return (
    <Card className="border-slate-200/80 shadow-xs">
      <CardHeader className="border-b border-slate-200/80 pb-5">
        <CardTitle className="text-lg font-semibold text-[#23211E]">
          Clients &amp; Programme Fidélité
        </CardTitle>
        <CardDescription className="text-slate-500">
          Membres vérifiés TP Barber Douala, historique de visites et soldes de points.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 w-fit">
            {(
              [
                { id: 'all', label: 'Tous les clients' },
                { id: 'vip', label: 'VIP (300+ PTS)' },
                { id: 'regular', label: 'Réguliers' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTierFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  tierFilter === tab.id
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
              aria-label="Rechercher un client"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nom, email ou +237..."
              className="pl-8 h-9 border-slate-200 bg-white"
            />
          </div>
        </div>

        <div className="w-full max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200/80 bg-white">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-3 font-medium">Client</th>
                <th className="py-3 px-3 font-medium">Téléphone +237</th>
                <th className="py-3 px-3 font-medium text-right">Visites</th>
                <th className="py-3 px-3 font-medium text-right">Solde Points</th>
                <th className="py-3 px-3 font-medium">Dernière visite</th>
                <th className="py-3 px-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-xs text-slate-500"
                  >
                    Aucun client trouvé pour ce critère.
                  </td>
                </tr>
              ) : (
                filtered.map((customer) => (
                  <tr
                    key={customer.id}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <span className="size-9 rounded-full bg-[#EAF3EE] text-[#0D3322] text-xs font-semibold flex items-center justify-center shrink-0">
                          {getClientInitials(customer.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-[#23211E] truncate">
                            {customer.name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {customer.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                      {customer.phone}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-sm tabular-nums text-[#23211E] whitespace-nowrap">
                      {customer.visits}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#EAF3EE] text-[#0D3322] font-mono text-xs tabular-nums font-semibold">
                        {customer.points} PTS
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {formatAdminDateFR(customer.lastVisitISO)}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Créditer 25 points à ${customer.name}`}
                          onClick={() => void adjustCustomerPoints(customer.id, 25)}
                          className="h-7 px-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-mono tabular-nums font-medium text-[#0D3322] transition-colors"
                        >
                          +25 PTS
                        </button>
                        <button
                          type="button"
                          aria-label={`Déduire 25 points de ${customer.name}`}
                          onClick={() => void adjustCustomerPoints(customer.id, -25)}
                          className="h-7 px-2 rounded-md text-xs font-mono tabular-nums text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                        >
                          -25
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

export function SettingsView() {
  const { settings, admin, updateSettings, logoutAdmin } = useAdmin();
  const { lang } = useLanguage();
  const isFr = lang === 'fr';
  const [hours, setHours] = useState(
    settings?.hours ?? (isFr ? 'Mar–Sam · 09:00–20:00' : 'Tue–Sat · 09:00–20:00')
  );
  const [deliveryFee, setDeliveryFee] = useState(
    String(settings?.deliveryFeeFCFA ?? 1500)
  );
  const [allowWalkIns, setAllowWalkIns] = useState(
    settings?.allowWalkIns ?? true
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await updateSettings({
      hours,
      deliveryFeeFCFA: Number(deliveryFee) || 0,
      allowWalkIns,
    });
    if (ok) {
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2400);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <Card className="lg:col-span-2 border-slate-200/80 shadow-xs">
        <CardHeader className="border-b border-slate-200/80 pb-5">
          <CardTitle className="text-lg font-semibold text-[#23211E]">
            {isFr ? 'Opérations du Studio & Livraison' : 'Studio Operations & Delivery'}
          </CardTitle>
          <CardDescription className="text-slate-500">
            {isFr
              ? 'Configurez les horaires de Bonamoussadi et les frais de livraison à Douala.'
              : 'Configure Bonamoussadi operating hours and Douala courier fee.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          <form onSubmit={handleSave} className="space-y-4 max-w-lg">
            <div className="space-y-1.5">
              <label htmlFor="settings-hours" className="text-xs font-medium text-slate-700">
                {isFr ? 'Horaires d’ouverture' : 'Operating Hours'}
              </label>
              <Input
                id="settings-hours"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="border-slate-200"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="settings-delivery" className="text-xs font-medium text-slate-700">
                {isFr ? 'Frais de livraison Douala (FCFA)' : 'Douala Delivery Fee (FCFA)'}
              </label>
              <Input
                id="settings-delivery"
                type="number"
                min={0}
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(e.target.value)}
                className="border-slate-200 font-mono tabular-nums"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={allowWalkIns}
                onChange={(e) => setAllowWalkIns(e.target.checked)}
                className="size-4 accent-[#14452F]"
              />
              <span>
                {isFr
                  ? 'Accepter les visites sans rendez-vous à l’accueil Bonamoussadi'
                  : 'Accept same-day walk-in appointments at Bonamoussadi desk'}
              </span>
            </label>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#14452F] hover:bg-[#0D3322] text-white text-xs font-semibold transition-colors"
              >
                {isFr ? 'Enregistrer' : 'Save changes'}
              </button>
              {savedNotice && (
                <span className="text-xs font-medium text-emerald-700">
                  {isFr ? 'Paramètres mis à jour' : 'Settings updated'}
                </span>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-slate-200/80 shadow-xs">
        <CardHeader className="border-b border-slate-200/80 pb-5">
          <CardTitle className="text-lg font-semibold text-[#23211E]">
            {isFr ? 'Session Administrateur' : 'Admin Session'}
          </CardTitle>
          <CardDescription className="text-slate-500">
            {isFr
              ? 'Accès administrateur vérifié par le serveur.'
              : 'Active server-verified administrator access.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5 space-y-4 text-sm">
          <div>
            <p className="text-xs text-slate-500">
              {isFr ? 'Connecté en tant que' : 'Signed in as'}
            </p>
            <p className="font-medium text-[#23211E] mt-0.5">
              {admin?.name ?? (isFr ? 'Directeur Studio' : 'Studio Director')}
            </p>
            <p className="text-xs text-slate-500">{admin?.email}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">
              {isFr ? 'Règle de fidélité' : 'Loyalty Rule'}
            </p>
            <p className="font-mono text-xs mt-0.5 text-[#23211E]">
              {isFr
                ? '10 PTS = 100 FCFA de crédit Boutique'
                : settings?.loyaltyPointsRateLabel ?? '10 PTS = 100 FCFA Store Credit'}
            </p>
          </div>
          <Button
            variant="destructive"
            size="sm"
            className="w-full"
            onClick={() => {
              void logoutAdmin();
            }}
          >
            {isFr ? 'Se déconnecter du portail Admin' : 'Sign out of Admin Portal'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
