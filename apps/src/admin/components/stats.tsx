import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/src/admin/components/ui/card';
import { Delta, DeltaIcon, DeltaValue } from '@/src/admin/components/delta';
import { useAdmin } from '@/src/admin/context/AdminContext';
import { useStore } from '@/src/context/StoreContext';
import { useLanguage } from '@/src/context/LanguageContext';
import {
  computeAdminKPIs,
  formatAdminFCFA,
} from '@/src/admin/utils/adminLogic';

type Stat = {
  label: string;
  value: string;
  delta: number;
  hint: string;
};

export function DashboardStats() {
  const { appointments, orders } = useAdmin();
  const { baseProducts, promotions } = useStore();
  const { lang } = useLanguage();
  const isFr = lang === 'fr';
  const mappedProducts = baseProducts.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    volume: p.volume,
    priceFCFA: p.priceFCFA,
    points: p.points,
    stock: p.stock,
    promo: promotions.some(
      (pr) => pr.active && (pr.targetType === 'global' || pr.productId === p.id)
    ),
    bestseller: p.tag === 'BESTSELLER',
  }));
  const kpis = computeAdminKPIs(appointments, orders, mappedProducts);

  const stats: readonly Stat[] = [
    {
      label: isFr ? 'Revenu total du studio' : 'Total studio revenue',
      value: formatAdminFCFA(kpis.totalRevenueFCFA + 1420000),
      delta: 11.4,
      hint: isFr ? 'vs 30 derniers jours' : 'vs prior 30 days',
    },
    {
      label: isFr ? 'RDV & commandes actifs' : 'Active bookings & orders',
      value: `${kpis.activeAppointmentsCount + kpis.unfulfilledOrdersCount}`,
      delta: 6.2,
      hint: isFr
        ? `${kpis.activeAppointmentsCount} à venir · ${kpis.unfulfilledOrdersCount} en attente`
        : `${kpis.activeAppointmentsCount} upcoming · ${kpis.unfulfilledOrdersCount} pending`,
    },
    {
      label: isFr ? 'Panier moyen' : 'Average order value',
      value: formatAdminFCFA(kpis.avgOrderValueFCFA || 14200),
      delta: 3.8,
      hint: isFr ? 'boutique & salon' : 'store & salon retail',
    },
    {
      label: isFr ? 'Produits en stock faible' : 'Low-stock SKUs',
      value: `${kpis.lowStockCount}`,
      delta: kpis.lowStockCount > 2 ? -2.1 : 1.4,
      hint: isFr
        ? `${baseProducts.length} articles au catalogue`
        : `${baseProducts.length} active catalog items`,
    },
  ];

  return (
    <>
      {stats.map((s) => (
        <StatCard key={s.label} stat={s} />
      ))}
    </>
  );
}

function StatCard({ stat }: { stat: Stat }) {
  const { label, value, delta, hint } = stat;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-normal text-muted-foreground text-xs">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-balance font-semibold text-2xl tabular-nums tracking-tight">
          {value}
        </p>
      </CardContent>
      <CardFooter className="gap-1.5 text-xs">
        <Delta value={delta} variant="default">
          <DeltaIcon />
          <DeltaValue />
        </Delta>
        <span className="text-pretty text-muted-foreground">{hint}</span>
      </CardFooter>
    </Card>
  );
}
