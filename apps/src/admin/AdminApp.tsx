import { TooltipProvider } from '@/src/admin/components/ui/tooltip';
import { AppShell } from '@/src/admin/components/app-shell';
import { Dashboard } from '@/src/admin/components/dashboard';
import { DashboardSkeleton } from '@/src/admin/components/dashboard-skeleton';
import {
  AppointmentsView,
  CustomersView,
  OrdersView,
  ProductsView,
  SettingsView,
} from '@/src/admin/components/views/AdminSubViews';
import { PromotionsView } from '@/src/admin/components/views/PromotionsView';
import { PayoutsView } from '@/src/admin/components/views/PayoutsView';
import { AdminProvider, useAdmin } from '@/src/admin/context/AdminContext';
import { AdminAuthPage } from '@/src/admin/pages/AdminAuthPage';
import { useLanguage } from '@/src/context/LanguageContext';

interface AdminAppProps {
  onBackToStorefront: () => void;
}

function AdminWorkspaceRouter({ onBackToStorefront }: AdminAppProps) {
  const {
    isAuthenticated,
    dataLoading,
    dataError,
    activePath,
    setActivePath,
    refreshOverview,
  } = useAdmin();
  const { lang } = useLanguage();

  if (!isAuthenticated) {
    return <AdminAuthPage onBackToStorefront={onBackToStorefront} />;
  }

  const renderContent = () => {
    if (dataLoading && activePath === '#/dashboard') {
      return <DashboardSkeleton />;
    }

    if (dataError) {
      return (
        <div className="rounded-xl border border-destructive/30 bg-card p-6 text-sm">
          <p className="font-medium text-destructive">{dataError}</p>
          <button
            type="button"
            onClick={() => void refreshOverview()}
            className="mt-3 text-xs font-medium text-primary underline"
          >
            {lang === 'fr' ? 'Réessayer de charger les données' : 'Retry loading studio data'}
          </button>
        </div>
      );
    }

    switch (activePath) {
      case '#/appointments':
        return <AppointmentsView />;
      case '#/orders/all':
      case '#/orders':
        return <OrdersView view="all" />;
      case '#/orders/unfulfilled':
        return <OrdersView view="unfulfilled" />;
      case '#/orders/returns':
        return <OrdersView view="returns" />;
      case '#/products/catalog':
      case '#/products':
        return <ProductsView mode="catalog" />;
      case '#/products/inventory':
        return <ProductsView mode="inventory" />;
      case '#/promotions':
        return <PromotionsView />;
      case '#/customers':
        return <CustomersView />;
      case '#/payouts':
        return <PayoutsView />;
      case '#/settings':
        return <SettingsView />;
      case '#/dashboard':
      default:
        return <Dashboard />;
    }
  };

  return (
    <AppShell
      pathname={activePath}
      onNavigate={(nextPath) => setActivePath(nextPath)}
      onReturnStorefront={onBackToStorefront}
    >
      {renderContent()}
    </AppShell>
  );
}

export function AdminApp({ onBackToStorefront }: AdminAppProps) {
  return (
    <TooltipProvider>
      <AdminProvider>
        <AdminWorkspaceRouter onBackToStorefront={onBackToStorefront} />
      </AdminProvider>
    </TooltipProvider>
  );
}
