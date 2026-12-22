import type { ReactNode } from 'react';
import {
  CalendarClockIcon,
  ExternalLinkIcon,
  FileTextIcon,
  LayoutGridIcon,
  SettingsIcon,
  ShoppingCartIcon,
  TagIcon,
  UsersIcon,
  WalletIcon,
} from 'lucide-react';

export type SidebarNavItem = {
  title: string;
  path?: string;
  icon?: ReactNode;
  subItems?: SidebarNavItem[];
};

export type SidebarNavGroup = {
  label: string;
  items: SidebarNavItem[];
};

import type { AppLanguage } from '@/src/i18n/locale';

export function getNavGroups(lang: AppLanguage): SidebarNavGroup[] {
  const isFr = lang === 'fr';
  return [
    {
      label: isFr ? 'Vue d’ensemble' : 'Overview',
      items: [
        {
          title: isFr ? 'Tableau de bord' : 'Dashboard',
          path: '#/dashboard',
          icon: <LayoutGridIcon />,
        },
        {
          title: isFr ? 'Rendez-vous' : 'Appointments',
          path: '#/appointments',
          icon: <CalendarClockIcon />,
        },
      ],
    },
    {
      label: isFr ? 'Boutique' : 'Store',
      items: [
        {
          title: isFr ? 'Commandes' : 'Orders',
          path: '#/orders/all',
          icon: <ShoppingCartIcon />,
          subItems: [
            { title: isFr ? 'Toutes les commandes' : 'All orders', path: '#/orders/all' },
            { title: isFr ? 'En attente' : 'Unfulfilled', path: '#/orders/unfulfilled' },
            { title: isFr ? 'Retours' : 'Returns', path: '#/orders/returns' },
          ],
        },
        {
          title: isFr ? 'Produits' : 'Products',
          path: '#/products/catalog',
          icon: <FileTextIcon />,
          subItems: [
            { title: isFr ? 'Catalogue' : 'Catalog', path: '#/products/catalog' },
            { title: isFr ? 'Stocks' : 'Inventory', path: '#/products/inventory' },
          ],
        },
        {
          title: 'Promotions',
          path: '#/promotions',
          icon: <TagIcon />,
        },
        {
          title: isFr ? 'Clients' : 'Customers',
          path: '#/customers',
          icon: <UsersIcon />,
        },
      ],
    },
    {
      label: 'Administration',
      items: [
        {
          title: isFr ? 'Retraits & Gains' : 'Payouts & Earnings',
          path: '#/payouts',
          icon: <WalletIcon />,
        },
        {
          title: isFr ? 'Paramètres studio' : 'Studio settings',
          path: '#/settings',
          icon: <SettingsIcon />,
        },
      ],
    },
  ];
}

export function getFooterNavLinks(lang: AppLanguage): SidebarNavItem[] {
  return [
    {
      title: lang === 'fr' ? 'Voir la boutique' : 'View storefront',
      path: '#/storefront',
      icon: <ExternalLinkIcon />,
    },
  ];
}

export function getNavLinks(lang: AppLanguage): SidebarNavItem[] {
  return [
    ...getNavGroups(lang).flatMap((group) =>
      group.items.flatMap((item) =>
        item.subItems?.length ? [item, ...item.subItems] : [item]
      )
    ),
    ...getFooterNavLinks(lang),
  ];
}

export const navGroups: SidebarNavGroup[] = getNavGroups('fr');
export const footerNavLinks: SidebarNavItem[] = getFooterNavLinks('fr');
export const navLinks: SidebarNavItem[] = getNavLinks('fr');
