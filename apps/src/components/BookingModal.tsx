import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Scissors,
  Sparkles,
  X,
} from 'lucide-react';
import { SERVICES, STUDIO_TIME_SLOTS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import {
  calculateBookingSummary,
  formatFCFA,
  getAvailableStudioDates,
  getTakenSlotsForDate,
} from '../utils/logic';
import { ClientDashboardSection } from '../types';
import { ScrollArea } from '@/src/admin/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/src/admin/components/ui/select';
import { Input } from '@/src/admin/components/ui/input';
import { Button } from '@/src/admin/components/ui/button';
import { Badge } from '@/src/admin/components/ui/badge';
import { Separator } from '@/src/admin/components/ui/separator';

interface DateAvailabilityInfo {
  dateISO: string;
  isBlocked: boolean;
  isFull: boolean;
  reason: 'blocked' | 'full' | null;
  availableSlots: string[];
  bookedSlots: string[];
  blockedSlots: string[];
  takenSlots: string[];
  maxAppointments: number;
  bookedCount: number;
  remainingCount: number;
}

interface BookingModalProps {
  open: boolean;
  onClose: () => void;
  selectedServiceIds: string[];
  onToggleService: (serviceId: string) => void;
  onOpenProfile: (section?: ClientDashboardSection) => void;
}

export function BookingModal({
  open,
  onClose,
  selectedServiceIds,
  onToggleService,
  onOpenProfile,
}: BookingModalProps) {
  const {
    user,
    appointments,
    authModalOpen,
    requestBooking,
    lastConfirmedBooking,
    clearLastConfirmedBooking,
  } = useStore();
  const {
    lang,
    t,
    localizeService,
    localizeServiceCategory,
    formatWeekday,
    formatMonth,
  } = useLanguage();

  const isFr = lang === 'fr';
  const dateOptions = useMemo(() => getAvailableStudioDates(new Date(), 10), []);
  const [selectedDateISO, setSelectedDateISO] = useState<string>(
    dateOptions[0]?.iso ?? '2026-12-02'
  );
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');
  const [customNote, setCustomNote] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [availabilityMap, setAvailabilityMap] = useState<
    Record<string, DateAvailabilityInfo>
  >({});
  const [sessionConfirmedId, setSessionConfirmedId] = useState<string | null>(
    null
  );

  const prevConfirmedRef = useRef<string | null>(null);

  // Track newly confirmed bookings (both direct and post-AuthModal sign-in)
  useEffect(() => {
    if (
      open &&
      lastConfirmedBooking &&
      lastConfirmedBooking.id !== prevConfirmedRef.current
    ) {
      prevConfirmedRef.current = lastConfirmedBooking.id;
      setSessionConfirmedId(lastConfirmedBooking.id);
      setSelectedTimeSlot('');
    }
  }, [open, lastConfirmedBooking]);

  // Reset transient UI state each time the modal opens fresh
  useEffect(() => {
    if (open) {
      setValidationError(null);
      setSessionConfirmedId(null);
      prevConfirmedRef.current = lastConfirmedBooking?.id ?? null;
    }
  }, [open]);

  // Escape closes modal (never steals Esc from AuthModal on top)
  useEffect(() => {
    if (!open || authModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, authModalOpen, onClose]);

  const localizedServices = useMemo(
    () => SERVICES.map((s) => localizeService(s)),
    [localizeService]
  );

  const servicesByCategory = useMemo(() => {
    const categories = ['Haircuts', 'Beard Care', 'Packages'] as const;
    return categories
      .map((cat) => ({
        category: cat,
        label: localizeServiceCategory(cat),
        items: localizedServices.filter((s) => s.category === cat),
      }))
      .filter((group) => group.items.length > 0);
  }, [localizedServices, localizeServiceCategory]);

  const selectedServices = useMemo(
    () => localizedServices.filter((s) => selectedServiceIds.includes(s.id)),
    [localizedServices, selectedServiceIds]
  );

  const summary = useMemo(
    () => calculateBookingSummary(selectedServices),
    [selectedServices]
  );

  // Fetch live batch availability from backend PostgreSQL for all 10 upcoming dates
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const datesCsv = dateOptions.map((d) => d.iso).join(',');
    void fetch(
      `/api/appointments/availability?dates=${encodeURIComponent(datesCsv)}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { availability?: Record<string, DateAvailabilityInfo> } | null) => {
        if (!cancelled && data?.availability) {
          setAvailabilityMap(data.availability);
          const currentInfo = data.availability[selectedDateISO];
          if (currentInfo?.isFull) {
            const firstOpen = dateOptions.find(
              (d) => !data.availability![d.iso]?.isFull
            );
            if (firstOpen) {
              setSelectedDateISO(firstOpen.iso);
              setSelectedTimeSlot('');
            }
          }
        }
      })
      .catch(() => {
        // Keep fallback slots if offline
      });
    return () => {
      cancelled = true;
    };
  }, [open, dateOptions, appointments]);

  const selectedDayInfo = availabilityMap[selectedDateISO];

  const availableTimeSlots = useMemo(() => {
    if (selectedDayInfo && selectedDayInfo.availableSlots.length > 0) {
      return selectedDayInfo.availableSlots;
    }
    return STUDIO_TIME_SLOTS;
  }, [selectedDayInfo]);

  const takenSlots = useMemo(() => {
    if (selectedDayInfo) {
      const localUpcoming = appointments
        .filter((a) => a.dateISO === selectedDateISO && a.status === 'upcoming')
        .map((a) => a.timeSlot);
      return Array.from(new Set([...selectedDayInfo.takenSlots, ...localUpcoming]));
    }
    return getTakenSlotsForDate(selectedDateISO, appointments);
  }, [selectedDayInfo, selectedDateISO, appointments]);

  const selectedDateLabel = useMemo(() => {
    const found = dateOptions.find((d) => d.iso === selectedDateISO);
    if (!found) return selectedDateISO;
    return `${formatWeekday(found.weekday)} ${found.dayNum} ${formatMonth(
      found.monthShort
    )}`;
  }, [dateOptions, selectedDateISO, formatWeekday, formatMonth]);

  const confirmedBooking =
    sessionConfirmedId && lastConfirmedBooking?.id === sessionConfirmedId
      ? lastConfirmedBooking
      : null;

  const handleToggleServiceItem = (serviceId: string) => {
    setValidationError(null);
    onToggleService(serviceId);
  };

  const handleDateChange = (dateISO: string | null) => {
    if (!dateISO) return;
    if (availabilityMap[dateISO]?.isFull) return;
    setSelectedDateISO(dateISO);
    setValidationError(null);
    const nextTaken =
      availabilityMap[dateISO]?.takenSlots ??
      getTakenSlotsForDate(dateISO, appointments);
    if (selectedTimeSlot && nextTaken.includes(selectedTimeSlot)) {
      setSelectedTimeSlot('');
    }
  };

  const handleTimeSlotChange = (slot: string | null) => {
    if (!slot) return;
    setValidationError(null);
    setSelectedTimeSlot(slot);
  };

  const handleConfirmBooking = async () => {
    if (selectedServiceIds.length === 0) {
      setValidationError(t.bookingModal.errNoService);
      return;
    }
    if (!selectedTimeSlot) {
      setValidationError(t.bookingModal.errNoSlot);
      return;
    }
    if (takenSlots.includes(selectedTimeSlot)) {
      setValidationError(t.bookingModal.errTakenSlot);
      setSelectedTimeSlot('');
      return;
    }

    setValidationError(null);
    setSubmitting(true);
    try {
      const pendingCustomNote = customNote.trim() || undefined;
      const result = await requestBooking(
        selectedServiceIds,
        selectedDateISO,
        selectedTimeSlot,
        pendingCustomNote
      );

      if (result.status === 'confirmed' && result.appointment) {
        prevConfirmedRef.current = result.appointment.id;
        setSessionConfirmedId(result.appointment.id);
        setSelectedTimeSlot('');
        setCustomNote('');
      } else if (result.status === 'error') {
        setValidationError(result.error || t.bookingModal.errTakenSlot);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewInProfile = () => {
    clearLastConfirmedBooking();
    onClose();
    onOpenProfile('appointments');
  };

  const handleBookAnother = () => {
    clearLastConfirmedBooking();
    setSessionConfirmedId(null);
    setCustomNote('');
    setValidationError(null);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Frosted Backdrop (z-50 — strictly below AuthModal z-[100]) */}
          <motion.div
            key="booking-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-[#23211E]/45 backdrop-blur-sm"
          />

          {/* Centered Modal Layer */}
          <div
            key="booking-modal-layer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-modal-heading"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 pointer-events-none"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 14 }}
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              data-lenis-prevent
              className="pointer-events-auto relative w-full max-w-lg overflow-hidden rounded-2xl bg-card/95 backdrop-blur-xl border border-border shadow-2xl"
            >
              <ScrollArea className="max-h-[90vh] w-full">
                {/* 1. Modal Header */}
                <div className="sticky top-0 z-20 flex items-start justify-between gap-4 px-6 pt-6 pb-4 bg-card/95 backdrop-blur-xl border-b border-border/80">
                  <div>
                    <p className="text-[11px] font-mono font-medium tracking-[0.16em] uppercase text-muted-foreground">
                      {t.bookingModal.eyebrow}
                    </p>
                    <h2
                      id="booking-modal-heading"
                      className="mt-1 text-2xl font-semibold tracking-[-0.025em] text-foreground"
                    >
                      {confirmedBooking
                        ? t.bookingModal.titleConfirmed
                        : t.bookingModal.titleDefault}
                    </h2>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon-lg"
                    onClick={onClose}
                    aria-label={t.bookingModal.closeAria}
                    className="rounded-xl shrink-0"
                  >
                    <X />
                  </Button>
                </div>

                {/* Modal Body */}
                <div className="px-6 py-5">
                  {confirmedBooking ? (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      role="status"
                      className="flex flex-col gap-5"
                    >
                      <div className="p-5 rounded-xl bg-accent/80 border border-[#C5DDD0] flex flex-col gap-3">
                        <div className="flex items-start gap-3">
                          <CheckCircle2 className="size-5 text-accent-foreground shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-[15px] font-semibold text-foreground">
                              {t.bookingModal.reservedIn}
                            </p>
                            <p className="mt-1 text-xs font-mono tabular-nums text-accent-foreground">
                              {confirmedBooking.dateISO} {t.bookingModal.at}{' '}
                              {confirmedBooking.timeSlot} ·{' '}
                              {confirmedBooking.durationMin} min
                            </p>
                          </div>
                        </div>

                        <Separator className="bg-accent-foreground/15" />

                        <div className="flex flex-col gap-2 text-[13.5px]">
                          <p className="font-medium text-foreground">
                            {confirmedBooking.serviceIds
                              .map((id, i) => {
                                const found = localizedServices.find(
                                  (s) => s.id === id
                                );
                                return (
                                  found?.name ??
                                  confirmedBooking.serviceNames[i] ??
                                  id
                                );
                              })
                              .join(' + ')}
                          </p>
                          {confirmedBooking.customNote && (
                            <p className="text-xs text-accent-foreground italic">
                              {t.bookingModal.notePrefix} «{' '}
                              {confirmedBooking.customNote} »
                            </p>
                          )}
                          <Separator className="bg-accent-foreground/15" />
                          <div className="flex items-center justify-between pt-1">
                            <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums font-semibold text-accent-foreground">
                              <Sparkles className="size-3.5" />+
                              {confirmedBooking.pointsEarned}{' '}
                              {t.bookingModal.ptsUponVisit}
                            </span>
                            <span className="text-sm font-semibold font-mono tabular-nums text-foreground">
                              {formatFCFA(confirmedBooking.totalFCFA)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                        <Button
                          type="button"
                          onClick={handleViewInProfile}
                          className="flex-1 h-11 rounded-xl text-[13.5px] font-semibold"
                        >
                          {t.bookingModal.viewInProfile}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleBookAnother}
                          className="h-11 rounded-xl text-[13.5px] font-medium"
                        >
                          {t.bookingModal.bookAnother}
                        </Button>
                      </div>
                    </motion.div>
                  ) : (
                    <div className="flex flex-col gap-5">
                      {/* 2. Services Selection (shadcn Select List) */}
                      <div className="flex flex-col gap-2">
                        <label
                          htmlFor="booking-service-select"
                          className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground"
                        >
                          <Scissors className="size-3.5" />
                          {t.bookingModal.servicesLabel}
                        </label>

                        <Select
                          value=""
                          onValueChange={(serviceId) => {
                            if (serviceId) {
                              handleToggleServiceItem(serviceId);
                            }
                          }}
                        >
                          <SelectTrigger
                            id="booking-service-select"
                            className="w-full h-11 rounded-xl bg-background border-input px-3.5 text-[13.5px]"
                          >
                            <SelectValue
                              placeholder={
                                selectedServices.length > 0
                                  ? isFr
                                    ? `${selectedServices.length} prestation${selectedServices.length > 1 ? 's' : ''} sélectionnée${selectedServices.length > 1 ? 's' : ''} — Ajouter / retirer`
                                    : `${selectedServices.length} service${selectedServices.length > 1 ? 's' : ''} selected — Add / remove`
                                  : isFr
                                  ? 'Choisir une prestation...'
                                  : 'Choose a service...'
                              }
                            />
                          </SelectTrigger>
                          <SelectContent
                            alignItemWithTrigger={false}
                            className="z-[60] max-h-72 rounded-xl"
                          >
                            {servicesByCategory.map((group, groupIdx) => (
                              <div key={group.category}>
                                {groupIdx > 0 && <SelectSeparator />}
                                <SelectGroup>
                                  <SelectLabel className="font-mono uppercase tracking-[0.1em] text-[10.5px]">
                                    {group.label}
                                  </SelectLabel>
                                  {group.items.map((service) => {
                                    const isSelected =
                                      selectedServiceIds.includes(service.id);
                                    return (
                                      <SelectItem
                                        key={service.id}
                                        value={service.id}
                                        className="py-2 rounded-lg"
                                      >
                                        <span className="flex items-center gap-2 min-w-0 flex-1">
                                          <span
                                            className={`size-4 rounded flex items-center justify-center shrink-0 border ${
                                              isSelected
                                                ? 'bg-primary border-primary text-primary-foreground'
                                                : 'border-input bg-background text-transparent'
                                            }`}
                                          >
                                            <Check className="size-3" />
                                          </span>
                                          <span className="truncate font-medium">
                                            {service.name}
                                          </span>
                                          <span className="ml-auto font-mono tabular-nums text-xs text-muted-foreground">
                                            {formatFCFA(service.priceFCFA)} ·{' '}
                                            {service.durationMin}m
                                          </span>
                                        </span>
                                      </SelectItem>
                                    );
                                  })}
                                </SelectGroup>
                              </div>
                            ))}
                          </SelectContent>
                        </Select>

                        {/* Selected Services Badges */}
                        {selectedServices.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <AnimatePresence initial={false}>
                              {selectedServices.map((service) => (
                                <motion.div
                                  key={service.id}
                                  layout
                                  initial={{ opacity: 0, scale: 0.92 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.9 }}
                                  transition={{ duration: 0.16 }}
                                >
                                  <Badge
                                    variant="secondary"
                                    className="h-7 rounded-lg bg-accent text-accent-foreground border-[#C5DDD0] pl-2.5 pr-1.5 gap-1.5 text-xs"
                                  >
                                    <span>
                                      {service.name} ·{' '}
                                      <span className="font-mono tabular-nums">
                                        {formatFCFA(service.priceFCFA)}
                                      </span>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleToggleServiceItem(service.id)
                                      }
                                      aria-label={t.bookingModal.removeServiceAria(
                                        service.name
                                      )}
                                      className="size-4 rounded inline-flex items-center justify-center hover:bg-accent-foreground/15 transition-colors"
                                    >
                                      <X className="size-3" />
                                    </button>
                                  </Badge>
                                </motion.div>
                              ))}
                            </AnimatePresence>
                          </div>
                        )}
                      </div>

                      {/* 3. Date & Time Slot Lists (shadcn Select) */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {/* Date List */}
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2">
                            <label
                              htmlFor="booking-date-select"
                              className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground"
                            >
                              <Calendar className="size-3.5" />
                              {t.bookingModal.selectDate}
                            </label>
                          </div>

                          <Select
                            value={selectedDateISO}
                            onValueChange={handleDateChange}
                          >
                            <SelectTrigger
                              id="booking-date-select"
                              className="w-full h-11 rounded-xl bg-background border-input px-3.5 text-[13.5px] font-medium"
                            >
                              <SelectValue>
                                <span className="font-mono tabular-nums">
                                  {selectedDateLabel}
                                </span>
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent
                              alignItemWithTrigger={false}
                              className="z-[60] max-h-64 rounded-xl"
                            >
                              <SelectGroup>
                                <SelectLabel className="font-mono text-[10.5px] uppercase tracking-[0.08em]">
                                  {t.bookingModal.openDays}
                                </SelectLabel>
                                {dateOptions.map((d) => {
                                  const info = availabilityMap[d.iso];
                                  const isDateFull = Boolean(info?.isFull);
                                  return (
                                    <SelectItem
                                      key={d.iso}
                                      value={d.iso}
                                      disabled={isDateFull}
                                      className="py-2 rounded-lg"
                                    >
                                      <span
                                        className={`font-mono tabular-nums ${
                                          isDateFull ? 'line-through opacity-60' : ''
                                        }`}
                                      >
                                        {formatWeekday(d.weekday)} {d.dayNum}{' '}
                                        {formatMonth(d.monthShort)}
                                      </span>
                                      {isDateFull && (
                                        <span className="ml-auto text-[11px] font-sans text-destructive font-medium">
                                          {isFr ? 'Prise' : 'Booked'}
                                        </span>
                                      )}
                                    </SelectItem>
                                  );
                                })}
                              </SelectGroup>
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Time Slot List */}
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2">
                            <label
                              htmlFor="booking-time-select"
                              className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground"
                            >
                              <Clock className="size-3.5" />
                              {t.bookingModal.selectTime}
                            </label>
                          </div>

                          <Select
                            value={selectedTimeSlot}
                            onValueChange={handleTimeSlotChange}
                          >
                            <SelectTrigger
                              id="booking-time-select"
                              className="w-full h-11 rounded-xl bg-background border-input px-3.5 text-[13.5px] font-mono tabular-nums"
                            >
                              <SelectValue
                                placeholder={
                                  isFr ? 'Choisir un créneau' : 'Select a slot'
                                }
                              />
                            </SelectTrigger>
                            <SelectContent
                              alignItemWithTrigger={false}
                              className="z-[60] max-h-64 rounded-xl"
                            >
                              <SelectGroup>
                                <SelectLabel className="text-[11px]">
                                  {selectedDayInfo
                                    ? isFr
                                      ? `${selectedDayInfo.remainingCount} place${selectedDayInfo.remainingCount > 1 ? 's' : ''} restante${selectedDayInfo.remainingCount > 1 ? 's' : ''}`
                                      : `${selectedDayInfo.remainingCount} slot${selectedDayInfo.remainingCount === 1 ? '' : 's'} remaining`
                                    : t.bookingModal.graySlotsNote}
                                </SelectLabel>
                                {availableTimeSlots.map((slot) => {
                                  const isTaken =
                                    Boolean(selectedDayInfo?.isFull) ||
                                    takenSlots.includes(slot);
                                  return (
                                    <SelectItem
                                      key={slot}
                                      value={slot}
                                      disabled={isTaken}
                                      className="py-2 rounded-lg font-mono tabular-nums"
                                    >
                                      <span
                                        className={
                                          isTaken ? 'line-through opacity-60' : ''
                                        }
                                      >
                                        {slot}
                                      </span>
                                      {isTaken && (
                                        <span className="ml-auto text-[11px] font-sans text-destructive font-medium">
                                          {isFr ? 'Prise' : 'Booked'}
                                        </span>
                                      )}
                                    </SelectItem>
                                  );
                                })}
                              </SelectGroup>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {/* Optional Barber Note (shadcn Input) */}
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="booking-custom-note"
                          className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground"
                        >
                          {isFr
                            ? 'Note pour le barbier (optionnel)'
                            : 'Barber note (optional)'}
                        </label>
                        <Input
                          id="booking-custom-note"
                          type="text"
                          value={customNote}
                          onChange={(e) => setCustomNote(e.target.value)}
                          placeholder={
                            isFr
                              ? 'Ex: Dégradé bas, barbe courte, coupe mariage...'
                              : 'e.g. Low taper, light beard trim...'
                          }
                          className="h-11 rounded-xl bg-background border-input px-3.5 text-[13.5px]"
                        />
                      </div>

                      {/* 4. Live Summary & Confirmation Footer */}
                      <Separator />

                      <div className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-background border border-border/80 px-4 py-3">
                          <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
                            <span className="font-mono tabular-nums font-medium text-foreground">
                              {summary.totalMinutes} min
                            </span>
                            <span aria-hidden="true">·</span>
                            <Badge
                              variant="secondary"
                              className="rounded-md bg-accent text-accent-foreground border-[#C5DDD0] font-mono tabular-nums font-semibold"
                            >
                              +{summary.totalPoints} PTS
                            </Badge>
                          </div>
                          <div className="text-right">
                            <span className="block text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground">
                              {t.bookingModal.totalDue}
                            </span>
                            <motion.span
                              key={summary.totalFCFA}
                              initial={{ opacity: 0.5, y: -2 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="text-base font-semibold font-mono tabular-nums text-foreground"
                            >
                              {formatFCFA(summary.totalFCFA)}
                            </motion.span>
                          </div>
                        </div>

                        {validationError && (
                          <p
                            role="alert"
                            className="text-xs font-medium text-destructive bg-destructive/10 border border-destructive/20 rounded-xl px-3.5 py-2.5"
                          >
                            {validationError}
                          </p>
                        )}

                        <Button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleConfirmBooking()}
                          className="w-full h-12 rounded-xl text-[14.5px] font-semibold tracking-tight"
                        >
                          {submitting ? '...' : t.bookingModal.confirmBtn}
                        </Button>

                        {!user && (
                          <p className="text-center text-[11.5px] text-muted-foreground">
                            {t.bookingModal.guestHint}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
