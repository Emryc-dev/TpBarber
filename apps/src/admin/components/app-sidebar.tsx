'use client';

import { Button } from '@/src/admin/components/ui/button';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/src/admin/components/ui/sidebar';
import { NavGroup } from '@/src/admin/components/nav-group';
import { getFooterNavLinks, getNavGroups } from '@/src/admin/components/app-shared';
import { LatestChange } from '@/src/admin/components/latest-change';
import { useAdmin } from '@/src/admin/context/AdminContext';
import { useLanguage } from '@/src/context/LanguageContext';
import { PlusIcon, SearchIcon } from 'lucide-react';

const ADMIN_BRAND_LOGO =
  '/assets/aistudio/Gemini_Generated_Image_7eaqsr7eaqsr7eaq_d31e8b4a.jpg';

export function AppSidebar({
  pathname,
  onNavigate,
  onReturnStorefront,
}: {
  pathname?: string;
  onNavigate: (path: string) => void;
  onReturnStorefront: () => void;
}) {
  const { setAddProductModalOpen } = useAdmin();
  const { lang } = useLanguage();
  const isFr = lang === 'fr';
  const navGroups = getNavGroups(lang);
  const footerNavLinks = getFooterNavLinks(lang);

  return (
    <Sidebar collapsible="icon" variant="floating">
      <SidebarHeader className="h-14 justify-center">
        <SidebarMenuButton
          render={
            <button
              type="button"
              onClick={() => onNavigate('#/dashboard')}
              className="flex items-center gap-2.5"
            />
          }
        >
          <img
            src={ADMIN_BRAND_LOGO}
            alt="TP Barber"
            referrerPolicy="no-referrer"
            className="size-6 shrink-0 rounded object-contain mix-blend-multiply"
          />
          <span className="font-semibold tracking-tight text-foreground truncate">
            TP Barber
          </span>
        </SidebarMenuButton>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenuItem className="flex items-center gap-2">
            <SidebarMenuButton
              onClick={() => {
                onNavigate('#/products/catalog');
                setAddProductModalOpen(true);
              }}
              className="min-w-8 bg-primary text-primary-foreground duration-200 ease-linear hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
              tooltip={isFr ? 'Ajouter un produit' : 'Add product'}
            >
              <PlusIcon />
              <span>{isFr ? 'Ajouter un produit' : 'Add product'}</span>
            </SidebarMenuButton>
            <Button
              aria-label={isFr ? 'Rechercher dans le catalogue' : 'Search catalog'}
              onClick={() => onNavigate('#/products/catalog')}
              className="size-8 group-data-[collapsible=icon]:opacity-0"
              size="icon"
              variant="outline"
            >
              <SearchIcon />
              <span className="sr-only">
                {isFr ? 'Rechercher dans le catalogue' : 'Search catalog'}
              </span>
            </Button>
          </SidebarMenuItem>
        </SidebarGroup>

        {navGroups.map((group, index) => (
          <NavGroup
            key={`sidebar-group-${index}`}
            {...group}
            pathname={pathname}
            onNavigate={onNavigate}
          />
        ))}
      </SidebarContent>

      <SidebarFooter>
        <LatestChange onOpenAppointments={() => onNavigate('#/appointments')} />
        <SidebarMenu className="mt-2">
          {footerNavLinks.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton
                className="text-muted-foreground"
                isActive={item.path === pathname}
                size="sm"
                render={
                  <button
                    type="button"
                    onClick={() => {
                      if (item.path === '#/storefront') {
                        onReturnStorefront();
                      } else if (item.path) {
                        onNavigate(item.path);
                      }
                    }}
                  />
                }
              >
                {item.icon}
                <span>{item.title}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
