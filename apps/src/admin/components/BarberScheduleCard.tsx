import { useMemo, useState } from 'react';
import { CalendarIcon, ClockIcon, PlusIcon, XIcon } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/admin/components/ui/card';
import { Button } from '@/src/admin/components/ui/button';
import { Input } from '@/src/admin/components/ui/input';
import { Badge } from '@/src/admin/components/ui/badge';
import { Separator } from '@/src/admin/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/src/admin/components/ui/select';
import { useAdmin } from '@/src/admin/context/AdminContext';
import { STUDIO_TIME_SLOTS } from '@/src/data/catalog';
import { getAvailableStudioDates } from '@/src/utils/logic';

export function BarberScheduleCard() {
  const {
    appointments,
    daySchedules,
    settings,
    updateSettings,
    updateDaySchedule,
  } = useAdmin();

  const dateOptions = useMemo(() => getAvailableStudioDates(new Date(), 10), []);
  const [selectedDateISO, setSelectedDateISO] = useState<string>(
    dateOptions[0]?.iso ?? new Date().toISOString().slice(0, 10)
  );
  const [newSlotInput, setNewSlotInput] = useState('');
  const [maxPerDayInput, setMaxPerDayInput] = useState<string>(
    String(settings?.maxAppointmentsPerDay ?? 8)
  );
  const [savingGlobal, setSavingGlobal] = useState(false);
  const [savingDate, setSavingDate] = useState(false);

  const defaultSlots =
    settings?.defaultTimeSlots && settings.defaultTimeSlots.length > 0
      ? settings.defaultTimeSlots
      : STUDIO_TIME_SLOTS;
  const maxAppointmentsPerDay = settings?.maxAppointmentsPerDay ?? 8;

  const scheduleMap = useMemo(
    () => new Map(daySchedules.map((d) => [d.dateISO, d])),
    [daySchedules]
  );

  const selectedOverride = scheduleMap.get(selectedDateISO);
  const isDateBlocked = Boolean(selectedOverride?.isBlocked);
  const blockedSlots = selectedOverride?.blockedSlots ?? [];

  const bookedSlotsOnSelectedDate = useMemo(
    () =>
      appointments
        .filter((a) => a.dateISO === selectedDateISO && a.status === 'upcoming')
        .map((a) => a.timeSlot),
    [appointments, selectedDateISO]
  );

  const bookedCountByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const appt of appointments) {
      if (appt.status === 'upcoming') {
        map.set(appt.dateISO, (map.get(appt.dateISO) ?? 0) + 1);
      }
    }
    return map;
  }, [appointments]);

  const handleSaveMaxPerDay = async () => {
    const num = Math.max(1, Math.min(40, Math.round(Number(maxPerDayInput) || 8)));
    setMaxPerDayInput(String(num));
    setSavingGlobal(true);
    try {
      await updateSettings({ maxAppointmentsPerDay: num });
    } finally {
      setSavingGlobal(false);
    }
  };

  const handleAddTimeSlot = async () => {
    const clean = newSlotInput.trim();
    if (!/^\d{2}:\d{2}$/.test(clean)) return;
    if (defaultSlots.includes(clean)) {
      setNewSlotInput('');
      return;
    }
    const nextSlots = [...defaultSlots, clean].sort();
    setSavingGlobal(true);
    try {
      await updateSettings({ defaultTimeSlots: nextSlots });
      setNewSlotInput('');
    } finally {
      setSavingGlobal(false);
    }
  };

  const handleRemoveTimeSlot = async (slot: string) => {
    if (defaultSlots.length <= 1) return;
    const nextSlots = defaultSlots.filter((s) => s !== slot);
    setSavingGlobal(true);
    try {
      await updateSettings({ defaultTimeSlots: nextSlots });
    } finally {
      setSavingGlobal(false);
    }
  };

  const handleToggleDateBlocked = async () => {
    setSavingDate(true);
    try {
      await updateDaySchedule(selectedDateISO, {
        isBlocked: !isDateBlocked,
      });
    } finally {
      setSavingDate(false);
    }
  };

  const handleToggleSlotBlocked = async (slot: string) => {
    const nextBlocked = blockedSlots.includes(slot)
      ? blockedSlots.filter((s) => s !== slot)
      : [...blockedSlots, slot].sort();
    setSavingDate(true);
    try {
      await updateDaySchedule(selectedDateISO, {
        blockedSlots: nextBlocked,
      });
    } finally {
      setSavingDate(false);
    }
  };

  const selectedDateBookedCount = bookedCountByDate.get(selectedDateISO) ?? 0;
  const selectedDateFull =
    isDateBlocked || selectedDateBookedCount >= maxAppointmentsPerDay;

  return (
    <Card className="border-slate-200/80 shadow-xs">
      <CardHeader className="border-b border-slate-200/80 pb-4">
        <CardTitle className="text-base font-semibold text-[#23211E]">
          Disponibilités, Capacité &amp; Dates Prises
        </CardTitle>
        <CardDescription className="text-slate-500">
          Définissez votre limite de rendez-vous par jour, vos heures d&apos;ouverture et cochez manuellement les dates ou créneaux déjà pris.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-5 flex flex-col gap-5">
        {/* 1. Capacité quotidienne & Heures disponibles par défaut */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 flex flex-col gap-2">
            <label
              htmlFor="admin-max-per-day"
              className="text-xs font-semibold text-[#23211E]"
            >
              Max rendez-vous / jour
            </label>
            <div className="flex items-center gap-2">
              <Input
                id="admin-max-per-day"
                type="number"
                min={1}
                max={40}
                value={maxPerDayInput}
                onChange={(e) => setMaxPerDayInput(e.target.value)}
                className="h-9 w-24 bg-white font-mono tabular-nums"
              />
              <Button
                type="button"
                size="sm"
                disabled={savingGlobal}
                onClick={() => void handleSaveMaxPerDay()}
                className="h-9 px-3.5"
              >
                Enregistrer
              </Button>
            </div>
            <p className="text-[11.5px] text-slate-500">
              Au-delà de {maxAppointmentsPerDay} RDV, la date passe automatiquement en « Complète ».
            </p>
          </div>

          <div className="lg:col-span-8 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#23211E] inline-flex items-center gap-1.5">
                <ClockIcon className="size-3.5 text-slate-500" />
                Heures disponibles par jour
              </span>
              <div className="flex items-center gap-1.5">
                <Input
                  type="time"
                  aria-label="Ajouter un créneau horaire"
                  value={newSlotInput}
                  onChange={(e) => setNewSlotInput(e.target.value)}
                  className="h-8 w-28 bg-white font-mono text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={savingGlobal || !newSlotInput}
                  onClick={() => void handleAddTimeSlot()}
                  className="h-8 px-2.5 text-xs"
                >
                  <PlusIcon data-icon="inline-start" />
                  Ajouter
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {defaultSlots.map((slot) => (
                <Badge
                  key={slot}
                  variant="secondary"
                  className="h-7 rounded-lg pl-2.5 pr-1.5 gap-1.5 font-mono tabular-nums text-xs"
                >
                  <span>{slot}</span>
                  {defaultSlots.length > 1 && (
                    <button
                      type="button"
                      disabled={savingGlobal}
                      onClick={() => void handleRemoveTimeSlot(slot)}
                      aria-label={`Retirer le créneau ${slot}`}
                      className="size-4 rounded inline-flex items-center justify-center hover:bg-foreground/10 transition-colors"
                    >
                      <XIcon className="size-3" />
                    </button>
                  )}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <Separator />

        {/* 2. Gestion jour par jour : Cocher une date prise ou des créneaux précis */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <CalendarIcon className="size-4 text-slate-500" />
                <Select
                  value={selectedDateISO}
                  onValueChange={(val) => {
                    if (val) setSelectedDateISO(val);
                  }}
                >
                  <SelectTrigger className="w-56 h-9 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    <SelectGroup>
                      <SelectLabel>Prochains jours ouvrés</SelectLabel>
                      {dateOptions.map((d) => {
                        const ov = scheduleMap.get(d.iso);
                        const count = bookedCountByDate.get(d.iso) ?? 0;
                        const full =
                          Boolean(ov?.isBlocked) || count >= maxAppointmentsPerDay;
                        return (
                          <SelectItem key={d.iso} value={d.iso}>
                            <span className="font-mono tabular-nums">
                              {d.weekday} {d.dayNum} {d.monthShort} ({d.iso})
                            </span>
                            {full && (
                              <span className="ml-2 text-[11px] text-rose-600 font-medium">
                                · Prise
                              </span>
                            )}
                          </SelectItem>
                        );
                      })}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <Badge
                variant={selectedDateFull ? 'destructive' : 'secondary'}
                className="font-mono tabular-nums"
              >
                {isDateBlocked
                  ? 'Date cochée prise'
                  : `${selectedDateBookedCount} / ${maxAppointmentsPerDay} RDV`}
              </Badge>
            </div>

            <label className="inline-flex items-center gap-2.5 text-xs font-medium text-[#23211E] cursor-pointer select-none px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors">
              <input
                type="checkbox"
                checked={isDateBlocked}
                disabled={savingDate}
                onChange={() => void handleToggleDateBlocked()}
                className="size-4 accent-[#14452F] rounded cursor-pointer"
              />
              <span>Marquer toute cette date comme prise</span>
            </label>
          </div>

          {/* Per-slot checkboxes for the selected date */}
          <div className="flex flex-col gap-2">
            <p className="text-xs text-slate-500">
              Cochez les heures déjà prises pour le{' '}
              <span className="font-mono font-medium text-[#23211E]">
                {selectedDateISO}
              </span>{' '}
              :
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
              {defaultSlots.map((slot) => {
                const isBookedByClient = bookedSlotsOnSelectedDate.includes(slot);
                const isManuallyBlocked = blockedSlots.includes(slot);
                const isChecked = isDateBlocked || isBookedByClient || isManuallyBlocked;

                return (
                  <label
                    key={slot}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs font-mono tabular-nums transition-colors ${
                      isBookedByClient
                        ? 'bg-[#EAF3EE] border-[#C5DDD0] text-[#0D3322] cursor-not-allowed'
                        : isChecked
                        ? 'bg-rose-50 border-rose-200 text-rose-700 cursor-pointer'
                        : 'bg-white border-slate-200 text-[#23211E] hover:bg-slate-50 cursor-pointer'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={savingDate || isDateBlocked || isBookedByClient}
                        onChange={() => void handleToggleSlotBlocked(slot)}
                        className="size-3.5 accent-[#14452F]"
                      />
                      <span className={isChecked ? 'line-through' : 'font-semibold'}>
                        {slot}
                      </span>
                    </span>
                    {isBookedByClient && (
                      <span className="text-[10px] font-sans font-semibold">
                        Client
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
