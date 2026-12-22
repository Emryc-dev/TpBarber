import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/admin/components/ui/card';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '@/src/admin/components/ui/item';
import { useAdmin } from '@/src/admin/context/AdminContext';
import { useLanguage } from '@/src/context/LanguageContext';
import {
  ChevronRightIcon,
  DownloadIcon,
  PackagePlusIcon,
  SettingsIcon,
  TagIcon,
  TruckIcon,
  WalletIcon,
} from 'lucide-react';

export function QuickActions() {
  const { setActivePath, setAddProductModalOpen, exportSalesCsv } = useAdmin();
  const { lang } = useLanguage();
  const isFr = lang === 'fr';

  const actions = [
    {
      title: isFr ? 'Retirer mes gains' : 'Withdraw earnings',
      description: isFr
        ? 'Transférer vos revenus vers Mobile Money via SasPay.'
        : 'Transfer studio revenue to Mobile Money via SasPay.',
      icon: <WalletIcon aria-hidden="true" />,
      onClick: () => setActivePath('#/payouts'),
    },
    {
      title: isFr ? 'Ajouter un produit' : 'Add a product',
      description: isFr
        ? 'Publier un nouveau soin dans la boutique.'
        : 'Publish a new grooming product to the Store.',
      icon: <PackagePlusIcon aria-hidden="true" />,
      onClick: () => {
        setActivePath('#/products/catalog');
        setAddProductModalOpen(true);
      },
    },
    {
      title: isFr ? 'Gérer les promotions' : 'Manage promotions',
      description: isFr
        ? 'Offres flash & remises synchronisées.'
        : 'Synced flash deals & discounts.',
      icon: <TagIcon aria-hidden="true" />,
      onClick: () => setActivePath('#/promotions'),
    },
    {
      title: isFr ? 'Commandes en attente' : 'Pending orders',
      description: isFr
        ? 'Retraits salon et livraisons Douala.'
        : 'Salon pickups and Douala deliveries.',
      icon: <TruckIcon aria-hidden="true" />,
      onClick: () => setActivePath('#/orders/unfulfilled'),
    },
    {
      title: isFr ? 'Paramètres studio' : 'Studio settings',
      description: isFr
        ? 'Horaires, frais de livraison & accueil.'
        : 'Hours, delivery fee & walk-in settings.',
      icon: <SettingsIcon aria-hidden="true" />,
      onClick: () => setActivePath('#/settings'),
    },
    {
      title: isFr ? 'Exporter les ventes' : 'Export sales',
      description: isFr
        ? 'Télécharger le CSV comptable.'
        : 'Download accounting CSV.',
      icon: <DownloadIcon aria-hidden="true" />,
      onClick: exportSalesCsv,
    },
  ] as const;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isFr ? 'Actions rapides' : 'Quick actions'}</CardTitle>
        <CardDescription>
          {isFr
            ? 'Raccourcis directs pour la gestion quotidienne du studio.'
            : 'Direct shortcuts for studio operations.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ItemGroup className="gap-0">
          {actions.map((a) => (
            <Item
              key={a.title}
              size="sm"
              render={
                <button
                  type="button"
                  onClick={a.onClick}
                  className="w-full text-left"
                />
              }
            >
              <ItemMedia variant="icon">{a.icon}</ItemMedia>
              <ItemContent>
                <ItemTitle>{a.title}</ItemTitle>
                <ItemDescription className="line-clamp-1">
                  {a.description}
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <ChevronRightIcon
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground"
                />
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      </CardContent>
    </Card>
  );
}
