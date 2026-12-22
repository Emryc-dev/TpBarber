'use client';

import { cn } from '@/src/admin/lib/utils';
import { useState } from 'react';
import { Button } from '@/src/admin/components/ui/button';
import { useLanguage } from '@/src/context/LanguageContext';
import { XIcon } from 'lucide-react';

export function LatestChange({
  onOpenAppointments,
}: {
  onOpenAppointments?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(true);
  const { lang } = useLanguage();
  const isFr = lang === 'fr';

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className={cn(
        'rounded-lg group/latest-change size-full min-h-27 justify-center border bg-background',
        'relative flex size-full flex-col gap-1 overflow-hidden px-4 pt-3 pb-1 *:text-nowrap',
        'transition-opacity group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:opacity-0'
      )}
    >
      <span className="font-light font-mono text-[10px] text-muted-foreground">
        {isFr ? 'SYNCHRO STUDIO' : 'STUDIO SYNC'}
      </span>
      <p className="font-heading font-medium text-xs">
        {isFr ? 'Hôtel Denver Plaza · Bonamoussadi' : 'Denver Plaza Hotel · Bonamoussadi'}
      </p>
      <span className="text-[10px] text-muted-foreground">
        {isFr ? 'Rendez-vous & stocks en direct.' : 'Live bookings & retail stock.'}
      </span>
      <Button
        className="w-max px-0 font-light text-xs"
        size="sm"
        variant="link"
        onClick={onOpenAppointments}
      >
        {isFr ? 'Ouvrir le planning' : 'Open schedule'}
      </Button>
      <Button
        aria-label={isFr ? 'Masquer la note studio' : 'Dismiss studio note'}
        className="absolute top-2 right-2 z-10 size-6 rounded-full opacity-0 transition-opacity group-hover/latest-change:opacity-100"
        onClick={() => setIsOpen(false)}
        size="icon-sm"
        variant="ghost"
      >
        <XIcon className="size-3.5 text-muted-foreground" />
      </Button>
    </div>
  );
}
