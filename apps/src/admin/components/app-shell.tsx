import {
  SidebarInset,
  SidebarProvider,
} from '@/src/admin/components/ui/sidebar';
import { AppHeader } from '@/src/admin/components/app-header';
import { AppSidebar } from '@/src/admin/components/app-sidebar';

export function AppShell({
  children,
  pathname = '#/dashboard',
  onNavigate,
  onReturnStorefront,
}: {
  children: React.ReactNode;
  pathname?: string;
  onNavigate: (path: string) => void;
  onReturnStorefront: () => void;
}) {
  return (
    <SidebarProvider>
      <AppSidebar
        pathname={pathname}
        onNavigate={onNavigate}
        onReturnStorefront={onReturnStorefront}
      />
      <SidebarInset className="min-w-0 p-4 md:p-6 bg-background">
        <AppHeader
          pathname={pathname}
          onNavigate={onNavigate}
          onReturnStorefront={onReturnStorefront}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-4">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
