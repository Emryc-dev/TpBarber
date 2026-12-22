'use client';

import { Avatar, AvatarFallback } from '@/src/admin/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/src/admin/components/ui/dropdown-menu';
import { useAdmin } from '@/src/admin/context/AdminContext';
import { useLanguage } from '@/src/context/LanguageContext';
import {
  CalendarClockIcon,
  ExternalLinkIcon,
  LogOutIcon,
  SettingsIcon,
} from 'lucide-react';

export function NavUser({
  onNavigate,
  onReturnStorefront,
}: {
  onNavigate: (path: string) => void;
  onReturnStorefront: () => void;
}) {
  const { admin, logoutAdmin } = useAdmin();
  const { lang } = useLanguage();
  const isFr = lang === 'fr';
  const displayName = admin?.name ?? 'TP Barber Admin';
  const displayEmail = admin?.email ?? 'admin@tpbarber.cm';
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={isFr ? `Menu compte pour ${displayName}` : `Account menu for ${displayName}`}
        render={
          <button
            type="button"
            className="flex items-center gap-2.5 rounded-full pr-1 focus-visible:outline-2 focus-visible:outline-ring"
          />
        }
      >
        <Avatar className="size-8 border border-border">
          <AvatarFallback className="bg-[#14452F] text-white text-xs font-semibold">
            {initials || 'TP'}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="pointer-events-none flex items-center gap-2.5">
            <Avatar className="isolate size-8">
              <AvatarFallback className="bg-[#14452F] text-white text-xs font-semibold">
                {initials || 'TP'}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <span className="font-medium text-foreground block truncate">
                {displayName}
              </span>
              <div className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-muted-foreground text-xs">
                {displayEmail}
              </div>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => onNavigate('#/appointments')}>
            <CalendarClockIcon />
            {isFr ? 'Gestion des rendez-vous' : 'Appointments desk'}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onNavigate('#/settings')}>
            <SettingsIcon />
            {isFr ? 'Paramètres studio' : 'Studio settings'}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onReturnStorefront}>
            <ExternalLinkIcon />
            {isFr ? 'Voir la boutique' : 'View storefront'}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            variant="destructive"
            onClick={() => {
              void logoutAdmin();
            }}
          >
            <LogOutIcon />
            {isFr ? 'Déconnexion' : 'Sign out'}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
