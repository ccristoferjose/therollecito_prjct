'use client';

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import Link from 'next/link';
import { Clock, CalendarDays, AlertTriangle } from 'lucide-react';
import { useLang } from '@/providers/lang-provider';
import { fmt, type Translations } from '@/lib/i18n';
import { markPickupTimeSelected, track } from '@/lib/analytics/track';
import Modal from '@/components/ui/modal';
import Button, { buttonVariants } from '@/components/ui/button';
import Spinner from '@/components/ui/spinner';
import { usePickup } from '@/providers/pickup-provider';
import { useAnnounce } from '@/providers/announcer-provider';
import {
  fromLocalDateTime,
  listBookablePeriods,
  toLocalDate,
  toLocalDateTime,
} from './queries';
import type { BookablePeriod } from './types';

/** How far ahead a customer may schedule, in days. */
const DAYS_AHEAD = 7;
/** Spacing of selectable pickup slots, in minutes. */
const SLOT_MINUTES = 15;

function formatSlotLabel(value: string): string {
  return fromLocalDateTime(value).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatDayLabel(date: Date, today: Date, t: Translations): string {
  const isToday = date.toDateString() === today.toDateString();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  if (isToday) return t.pickup.today;
  if (date.toDateString() === tomorrow.toDateString()) return t.pickup.tomorrow;
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

/**
 * Build selectable slots inside a period's bookable window. `earliest_pickup`
 * already accounts for prep time (the backend clamps it to now + prep when the
 * window is in progress), so slots are simply stepped from there.
 */
function buildSlots(period: BookablePeriod): string[] {
  const start = fromLocalDateTime(period.earliest_pickup);
  const end = fromLocalDateTime(period.latest_pickup);
  // Round the first slot up to the next clean interval.
  const cursor = new Date(start);
  cursor.setSeconds(0, 0);
  const remainder = cursor.getMinutes() % SLOT_MINUTES;
  if (remainder !== 0) cursor.setMinutes(cursor.getMinutes() + (SLOT_MINUTES - remainder));

  const slots: string[] = [];
  while (cursor <= end && slots.length < 96) {
    slots.push(toLocalDateTime(cursor));
    cursor.setMinutes(cursor.getMinutes() + SLOT_MINUTES);
  }
  return slots;
}

/** Lets a parent open the picker from its own button (e.g. an empty state). */
export interface PickupPickerHandle {
  open: () => void;
}

interface PickupPickerProps {
  locationId: number;
  /** Label of the menu currently shown, e.g. "Afternoon Menu". */
  menuName?: string | null;
  /**
   * The page cannot show anything until a time is chosen (the order page):
   * the summary line says so instead of the neutral "no time chosen yet".
   */
  requireSelection?: boolean;
  /** Dialog title. Delivery uses "When should it be ready?". */
  title?: string;
  /** Prefix in the summary line ("Pickup: Tomorrow at 9:00 AM"). */
  label?: string;
  /**
   * Show the "items not available at the new time" warning under the summary
   * after a change. Pages that render their own, persistent warning turn it off.
   */
  showConflictWarning?: boolean;
  ref?: Ref<PickupPickerHandle>;
}

/** Which page the picker is on — a coarse analytics dimension, never a full URL. */
function currentSurface(): string {
  const first = window.location.pathname.split('/')[1];
  return ['order', 'cart', 'checkout'].includes(first) ? first : 'other';
}

/**
 * Shows the selected pickup time next to the menu, because changing it can
 * change what is available. Opening it lets the customer pick a day and slot;
 * the resolved service period decides which menu loads.
 */
export default function PickupPicker({
  locationId,
  menuName,
  requireSelection = false,
  title,
  label,
  showConflictWarning = true,
  ref,
}: PickupPickerProps) {
  const { t } = useLang();
  const dialogTitle = title ?? t.pickup.dialogTitle;
  const summaryLabel = label ?? t.pickup.label;
  const { pickupTime, setPickupTime, validating } = usePickup();
  const [open, setOpen] = useState(false);
  const [today] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string>(() => toLocalDate(new Date()));
  const [periods, setPeriods] = useState<BookablePeriod[] | null>(null);
  const [loading, setLoading] = useState(false);
  // The request for pickup times failed — NOT the same as "closed that day".
  const [loadError, setLoadError] = useState(false);
  // Opened without a chosen time and none of the selectable days had a slot.
  const [weekEmpty, setWeekEmpty] = useState(false);
  const [warning, setWarning] = useState<string[] | null>(null);
  const announce = useAnnounce();
  const triggerRef = useRef<HTMLButtonElement>(null);
  // While true, an empty day moves the picker to the next day that has times.
  // Only for the first look after opening without a chosen time — once the
  // customer taps a day, their choice is respected even if it is empty.
  const autoAdvance = useRef(false);

  const days = Array.from({ length: DAYS_AHEAD }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    return d;
  });
  const dayValues = days.map(toLocalDate);

  /**
   * Open on the day already chosen (e.g. at the start of the order), so
   * "Change" shows the current selection instead of always jumping to Today.
   */
  function openPicker() {
    const chosenDay = pickupTime ? pickupTime.slice(0, 10) : null;
    const startDay = chosenDay && dayValues.includes(chosenDay) ? chosenDay : dayValues[0];
    autoAdvance.current = startDay !== chosenDay;
    setWeekEmpty(false);
    setLoadError(false);
    setSelectedDate(startDay);
    setOpen(true);
  }

  useImperativeHandle(ref, () => ({ open: openPicker }));

  function pickDay(value: string) {
    autoAdvance.current = false;
    setSelectedDate(value);
  }

  const load = useCallback(
    async (date: string) => {
      setLoading(true);
      setLoadError(false);
      try {
        const result = await listBookablePeriods(locationId, date);
        // e.g. opened late in the evening with nothing left today: show the
        // next day that does have times rather than an empty dialog.
        const hasSlots = result.some((p) => buildSlots(p).length > 0);
        const next = dayValues[dayValues.indexOf(date) + 1];
        if (!hasSlots && autoAdvance.current && next) {
          setSelectedDate(next);
          return;
        }
        if (!hasSlots) {
          // Ran out of days while auto-advancing → nothing bookable all week.
          const wholeWeek = autoAdvance.current;
          if (wholeWeek) setWeekEmpty(true);
          track('pickup_unavailable', {
            stage: wholeWeek ? 'no_slots_week' : 'no_slots_day',
            location_id: locationId,
          });
        }
        autoAdvance.current = false;
        setPeriods(result);
      } catch {
        // autoAdvance is left as it was: "Try again" should resume the search
        // for the first day with times, not stop on an empty Today.
        setPeriods(null);
        setLoadError(true);
        track('pickup_unavailable', { stage: 'slots_error', location_id: locationId });
      } finally {
        setLoading(false);
      }
    },
    // dayValues is derived from `today`, which never changes after mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locationId],
  );

  useEffect(() => {
    if (open) void load(selectedDate);
  }, [open, selectedDate, load]);

  async function choose(slot: string, period: BookablePeriod) {
    const isChange = pickupTime !== null;
    const unavailable = await setPickupTime(slot);
    setOpen(false);
    markPickupTimeSelected();
    track('pickup_time_select', {
      location_id: locationId,
      service_period: period.name,
      day_offset: dayValues.indexOf(slot.slice(0, 10)),
      pickup_hour: Number(slot.slice(11, 13)),
      is_change: isChange,
      unavailable_item_count: unavailable.length,
      surface: currentSurface(),
    });
    // Confirm the choice: the dialog closes and the summary line updates away
    // from focus. An unavailable-items warning (role="alert") speaks for itself.
    if (!unavailable.length) {
      announce(
        fmt(t.pickup.timeSet, {
          day: formatDayLabel(fromLocalDateTime(slot), today, t),
          time: formatSlotLabel(slot),
        }),
      );
    }
    // Items are flagged, never dropped — the customer decides what to do.
    setWarning(unavailable.length ? unavailable.map((u) => u.item_name) : null);
    // The dialog returns focus to whatever opened it, but a page-level button
    // ("Choose a pickup time" in an empty state) is gone once the menu loads.
    // Land on this row's button instead so focus is never dropped.
    window.setTimeout(() => {
      if (!document.activeElement || document.activeElement === document.body) {
        triggerRef.current?.focus({ preventScroll: true });
      }
    }, 0);
  }

  const dayButton = 'min-h-11 rounded-md border px-3 text-sm';

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3">
        <div className="flex items-center gap-2 text-sm">
          <Clock className="h-4 w-4 shrink-0 text-text-secondary" aria-hidden="true" />
          {pickupTime ? (
            <span>
              <span className="text-text-secondary">{summaryLabel}: </span>
              <span className="font-semibold">
                {fmt(t.pickup.summaryAt, {
                  day: formatDayLabel(fromLocalDateTime(pickupTime), today, t),
                  time: formatSlotLabel(pickupTime),
                })}
              </span>
              {menuName ? <span className="text-text-secondary"> · {menuName}</span> : null}
            </span>
          ) : (
            <span className={requireSelection ? 'font-semibold' : 'text-text-secondary'}>
              {requireSelection
                ? t.pickup.chooseToSeeMenu
                : fmt(t.pickup.notChosen, { label: summaryLabel })}
            </span>
          )}
        </div>
        <Button
          ref={triggerRef}
          type="button"
          size="sm"
          variant="outline"
          onClick={openPicker}
          disabled={validating}
          aria-haspopup="dialog"
          aria-label={pickupTime ? t.pickup.changeAria : t.pickup.chooseAria}
          className="min-h-11 px-4"
        >
          {pickupTime ? t.pickup.change : t.pickup.choose}
        </Button>
      </div>

      {showConflictWarning && warning ? (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-warning bg-warning/10 px-4 py-3 text-sm"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">{t.pickup.conflictTitle}</p>
            <p className="text-text-secondary">{warning.join(', ')}</p>
            <p className="mt-1 text-text-secondary">{t.pickup.conflictHint}</p>
          </div>
        </div>
      ) : null}

      <Modal open={open} onClose={() => setOpen(false)} title={dialogTitle}>
        <div className="space-y-4">
          <div>
            <h3 id="pickup-day-label" className="mb-2 flex items-center gap-2 text-sm font-medium">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              {t.pickup.day}
            </h3>
            <div role="group" aria-labelledby="pickup-day-label" className="flex flex-wrap gap-2">
              {days.map((d) => {
                const value = toLocalDate(d);
                const active = value === selectedDate;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => pickDay(value)}
                    aria-pressed={active}
                    className={`${dayButton} ${
                      active ? 'border-primary bg-primary text-white' : 'border-border'
                    }`}
                  >
                    {formatDayLabel(d, today, t)}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-8">
              <Spinner label={t.pickup.loadingTimes} />
            </div>
          ) : loadError ? (
            // A failed request must not read as "closed": say so and offer a retry.
            <div role="alert" className="py-6 text-center text-sm">
              <p className="font-semibold text-text">{t.pickup.loadError}</p>
              <p className="mt-1 text-text-secondary">{t.pickup.loadErrorHint}</p>
              <Button
                type="button"
                variant="outline"
                size="md"
                className="mt-4 min-h-11"
                onClick={() => void load(selectedDate)}
              >
                {t.pickup.tryAgain}
              </Button>
            </div>
          ) : weekEmpty ? (
            <div className="py-6 text-center text-sm">
              <p className="font-semibold text-text">{t.pickup.noTimesWeek}</p>
              <p className="mt-1 text-text-secondary">{t.pickup.noTimesWeekHint}</p>
              <Link
                href="/locations"
                className={buttonVariants({ variant: 'outline', size: 'md', className: 'mt-4 min-h-11' })}
              >
                {t.pickup.viewLocations}
              </Link>
            </div>
          ) : !periods?.length ? (
            <p className="py-6 text-center text-sm text-text-secondary">{t.pickup.noTimesDay}</p>
          ) : (
            periods.map((period) => {
              const slots = buildSlots(period);
              return (
                <div key={period.id}>
                  <h3 id={`pickup-period-${period.id}`} className="mb-2 text-sm font-semibold">{period.name}</h3>
                  {slots.length === 0 ? (
                    <p className="text-sm text-text-secondary">{t.pickup.noTimesPeriod}</p>
                  ) : (
                    <div role="group" aria-labelledby={`pickup-period-${period.id}`} className="flex flex-wrap gap-2">
                      {slots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          aria-pressed={slot === pickupTime}
                          onClick={() => void choose(slot, period)}
                          className={`${dayButton} ${
                            slot === pickupTime
                              ? 'border-primary bg-primary text-white'
                              : 'border-border hover:border-primary'
                          }`}
                        >
                          {formatSlotLabel(slot)}
                        </button>
                      ))}
                    </div>
                  )}
                  {period.prep_time_minutes > 0 ? (
                    <p className="mt-1 text-xs text-text-secondary">
                      {fmt(t.pickup.prepTime, { n: period.prep_time_minutes })}
                    </p>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </Modal>
    </>
  );
}
