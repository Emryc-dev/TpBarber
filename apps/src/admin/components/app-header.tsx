'use client';

import { cn } from '@/src/admin/lib/utils';
import { Separator } from '@/src/admin/components/ui/separator';
import { AppBreadcrumbs } from '@/src/admin/components/app-breadcrumbs';
import { CustomSidebarTrigger } from '@/src/admin/components/custom-sidebar-trigger';
import { getNavLinks } from '@/src/admin/components/app-shared';
import { NavUser } from '@/src/admin/components/nav-user';
import { useLanguage } from '@/src/context/LanguageContext';

export function AppHeader({
  pathname,
  onNavigate,
  onReturnStorefront,
}: {
  pathname?: string;
  onNavigate: (path: string) => void;
  onReturnStorefront: () => void;
}) {
  const { lang, setLang } = useLanguage();
  const activeItem = getNavLinks(lang).find((item) => item.path === pathname);
  return (
    <header
      className={cn(
        'mb-6 flex items-center justify-between gap-2 px-1 md:px-2'
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <CustomSidebarTrigger />
        <Separator
          className="mr-2 h-4 data-[orientation=vertical]:self-center"
          orientation="vertical"
        />
        <AppBreadcrumbs page={activeItem} />
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <div
          role="group"
          aria-label={lang === 'fr' ? 'Choisir la langue' : 'Choose language'}
          className="inline-flex items-center rounded-lg border border-border bg-muted/60 p-0.5 text-[11px] font-mono"
        >
          <button
            type="button"
            onClick={() => setLang('fr')}
            className={cn(
              'px-2 py-1 rounded-md transition-colors',
              lang === 'fr'
                ? 'bg-background text-foreground font-semibold shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            FR
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            className={cn(
              'px-2 py-1 rounded-md transition-colors',
              lang === 'en'
                ? 'bg-background text-foreground font-semibold shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            EN
          </button>
        </div>
        <NavUser
          onNavigate={onNavigate}
          onReturnStorefront={onReturnStorefront}
        />
      </div>
    </header>
  );
}
