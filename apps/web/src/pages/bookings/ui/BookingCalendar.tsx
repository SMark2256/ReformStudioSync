import {
  BookingCalendarDto,
  BookingDto,
  BookingStatus,
  DAY_CLOSED_REASON_LABELS,
  formatTimeOfDay,
  parseDayKey,
  toStudioDayKey,
} from '@reform/shared';
import { AlertTriangle } from 'lucide-react';
import React from 'react';
import { bookingStatusLabel, formatBookingTime, formatDayKey, formatWeekday } from '@/entities/booking';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui';
import { assignLanes, PX_PER_MINUTE, timeTicks, verticalBox, visibleRange } from '../model/calendarLayout';

const LANE_MIN_WIDTH = 120;

const STATUS_CLASS: Record<BookingStatus, string> = {
  [BookingStatus.CONFIRMED]: 'border-primary/40 bg-primary/10',
  [BookingStatus.LATE]: 'border-warning/50 bg-warning/10',
  [BookingStatus.ARRIVED]: 'border-success/50 bg-success/10',
  [BookingStatus.NO_SHOW]: 'border-destructive/50 bg-destructive/10',
  [BookingStatus.CANCELLED]: 'border-border bg-muted',
};

export interface CalendarColumn {
  key: string;
  label: string;
  /** Mobilon ez látszik a `label` helyett (keskeny oszlop). */
  shortLabel?: string;
  sublabel?: string;
  dayKey: string;
  resourceId: string;
  capacity: number;
}

interface BookingCalendarProps {
  data: BookingCalendarDto;
  columns: CalendarColumn[];
  /**
   * Heti nézet: az oszlopok egyenlően osztoznak a szélességen, oldalra görgetés nincs. Sávokra csak
   * az a nap bomlik, amelyiken egyidejű foglalások vannak, így a kártyák a lehető legszélesebbek.
   */
  fitWidth?: boolean;
  onOpenBooking: (booking: BookingDto) => void;
}

/**
 * Saját foglalási naptár (TICKET-57): oszloponként egy gép egy napon, a napi nézetben a gép
 * kapacitásának megfelelő párhuzamos sávokkal. A kezelés utáni szünet halvány sávként látszik
 * (gépfoglaltság), a zárvatartás és a várólistás tartás külön jelölve.
 */
export const BookingCalendar: React.FC<BookingCalendarProps> = ({ data, columns, fitWidth = false, onOpenBooking }) => {
  const range = visibleRange(data.days);
  const height = (range.end - range.start) * PX_PER_MINUTE;
  const ticks = timeTicks(range);

  return (
    <div className={fitWidth ? undefined : 'overflow-x-auto'}>
      <div className={cn('flex', !fitWidth && 'min-w-max')}>
        {/* Időtengely */}
        <div
          className={cn('sticky left-0 z-10 shrink-0 bg-card', fitWidth ? 'w-11 md:w-14' : 'w-14')}
          aria-hidden="true"
        >
          <div className="h-12 border-b border-border" />
          <div className="relative" style={{ height }}>
            {ticks.map((minute) => (
              <span
                key={minute}
                className="absolute right-2 -translate-y-1/2 text-xs tabular-nums text-muted-foreground"
                style={{ top: (minute - range.start) * PX_PER_MINUTE }}
              >
                {minute % 60 === 0 ? formatTimeOfDay(minute) : ''}
              </span>
            ))}
          </div>
        </div>

        {columns.map((column) => (
          <CalendarColumnView
            key={column.key}
            column={column}
            data={data}
            range={range}
            height={height}
            ticks={ticks}
            fitWidth={fitWidth}
            onOpenBooking={onOpenBooking}
          />
        ))}
      </div>
    </div>
  );
};

interface ColumnViewProps {
  column: CalendarColumn;
  data: BookingCalendarDto;
  range: { start: number; end: number };
  height: number;
  ticks: number[];
  fitWidth: boolean;
  onOpenBooking: (booking: BookingDto) => void;
}

const CalendarColumnView: React.FC<ColumnViewProps> = ({
  column,
  data,
  range,
  height,
  ticks,
  fitWidth,
  onOpenBooking,
}) => {
  const day = data.days.find((d) => d.dayKey === column.dayKey);
  const bookings = data.bookings.filter(
    (b) => b.resourceId === column.resourceId && toStudioDayKey(b.startsAt) === column.dayKey,
  );
  const { placed, lanes } = assignLanes(bookings, fitWidth ? 1 : column.capacity);
  const laneWidth = 100 / lanes;
  const closures = data.closures.filter(
    (c) =>
      (c.resourceId === null || c.resourceId === column.resourceId) &&
      toStudioDayKey(c.startsAt) <= column.dayKey &&
      toStudioDayKey(c.endsAt) >= column.dayKey,
  );
  const holds = data.holds.filter(
    (h) => h.resourceId === column.resourceId && toStudioDayKey(h.startsAt) === column.dayKey,
  );
  const resourceInactive = data.resources.find((r) => r.id === column.resourceId)?.isActive === false;

  return (
    <section
      aria-label={`${column.label}${column.sublabel ? `, ${column.sublabel}` : ''}`}
      className={cn(
        'min-w-0 flex-1 border-l border-border',
        // Keskeny naposzlopban a hosszú szavak (pl. „munkaszüneti”) sem lóghatnak ki.
        fitWidth && 'overflow-hidden hyphens-auto break-words',
      )}
      style={fitWidth ? undefined : { minWidth: lanes * LANE_MIN_WIDTH }}
    >
      <div
        className={cn('flex h-12 flex-col justify-center border-b border-border', fitWidth ? 'px-1 md:px-2' : 'px-2')}
      >
        <h3 className="truncate text-[13px] font-semibold text-foreground">
          {column.shortLabel ? (
            <>
              <span className="md:hidden">{column.shortLabel}</span>
              <span className="hidden md:inline">{column.label}</span>
            </>
          ) : (
            column.label
          )}
        </h3>
        {column.sublabel && <p className="truncate text-xs text-muted-foreground">{column.sublabel}</p>}
      </div>
      <div className="relative" style={{ height }}>
        {ticks.map((minute) => (
          <div
            key={minute}
            aria-hidden="true"
            className={cn('absolute inset-x-0 border-t', minute % 60 === 0 ? 'border-border' : 'border-border/50')}
            style={{ top: (minute - range.start) * PX_PER_MINUTE }}
          />
        ))}

        {(!day?.hours || resourceInactive) && (
          <div
            className={cn(
              'absolute inset-0 bg-muted/70 text-center text-xs text-muted-foreground',
              fitWidth ? 'px-1 py-3 md:px-3' : 'p-3',
            )}
          >
            {resourceInactive
              ? 'Le van tiltva'
              : day?.holidayName
                ? `${day.holidayName} (munkaszüneti nap)`
                : day?.closedReason
                  ? DAY_CLOSED_REASON_LABELS[day.closedReason]
                  : 'Zárva'}
          </div>
        )}
        {day?.hours && day.hours.opensAt > range.start && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 bg-muted/70"
            style={{ height: (day.hours.opensAt - range.start) * PX_PER_MINUTE }}
          />
        )}
        {day?.hours && day.hours.closesAt < range.end && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 bg-muted/70"
            style={{ height: (range.end - day.hours.closesAt) * PX_PER_MINUTE }}
          />
        )}

        {closures.map((c) => {
          const box = verticalBox(c.startsAt, c.endsAt, column.dayKey, range);
          return (
            <div
              key={c.id}
              className={cn(
                'absolute inset-x-0 border-y border-destructive/30 bg-destructive/10 py-1 text-xs text-destructive',
                fitWidth ? 'overflow-hidden px-1 md:px-2' : 'px-2',
              )}
              style={box}
            >
              {c.resourceId ? 'Gép letiltva' : 'Rendkívüli zárvatartás'}
              {c.reason ? `: ${c.reason}` : ''}
            </div>
          );
        })}

        {holds.map((h) => {
          const box = verticalBox(h.startsAt, h.blockedUntil, column.dayKey, range);
          return (
            <div
              key={h.waitlistEntryId}
              className={cn(
                'absolute right-1 rounded-md border border-dashed border-warning/60 bg-warning/10 px-1.5 py-1 text-xs text-foreground',
                fitWidth && 'overflow-hidden',
              )}
              style={{ ...box, left: 4 }}
            >
              <span className="font-semibold">Tartás:</span> {h.guestName} ({h.treatmentName}), {formatBookingTime(h.expiresAt)}-ig
            </div>
          );
        })}

        {placed.map(({ item: booking, lane }) => {
          const box = verticalBox(booking.startsAt, booking.endsAt, column.dayKey, range);
          const buffer = verticalBox(booking.endsAt, booking.blockedUntil, column.dayKey, range);
          const time = `${formatBookingTime(booking.startsAt)}–${formatBookingTime(booking.endsAt)}`;
          const status = bookingStatusLabel(booking.status);
          const style = { left: `calc(${lane * laneWidth}% + 2px)`, width: `calc(${laneWidth}% - 4px)` };
          return (
            <React.Fragment key={booking.id}>
              <div
                aria-hidden="true"
                className="absolute rounded-b-sm bg-muted"
                style={{ ...style, top: buffer.top, height: buffer.height }}
              />
              <Button
                variant="secondary"
                aria-label={`${booking.guestName}, ${booking.treatmentName}, ${time}, ${status}`}
                title={fitWidth ? `${booking.guestName}, ${time}, ${booking.treatmentName}` : undefined}
                onClick={() => onOpenBooking(booking)}
                className={cn(
                  'absolute h-auto min-h-0 flex-col items-start justify-start gap-0 overflow-hidden whitespace-normal px-1.5 py-1 text-left text-xs font-normal shadow-none coarse:h-auto',
                  STATUS_CLASS[booking.status],
                  booking.status === BookingStatus.NO_SHOW && 'opacity-80',
                )}
                style={{ ...style, top: box.top, height: Math.max(box.height, 18) }}
              >
                <span className="flex w-full items-center gap-1 font-semibold text-foreground">
                  <span className="truncate">{booking.guestName}</span>
                  {booking.passWarning && <AlertTriangle aria-hidden="true" className="!size-3 shrink-0 text-warning" />}
                </span>
                <span className="w-full truncate text-muted-foreground">
                  {time} · {booking.treatmentName}
                </span>
                {booking.status !== BookingStatus.CONFIRMED && (
                  <span className="w-full truncate font-medium text-foreground">{status}</span>
                )}
              </Button>
            </React.Fragment>
          );
        })}
      </div>
    </section>
  );
};

/** A napi nézet oszlopai: minden gép egy oszlop. */
export function dayColumns(data: BookingCalendarDto, dayKey: string): CalendarColumn[] {
  return data.resources.map((r) => ({
    key: `${dayKey}:${r.id}`,
    label: r.name,
    sublabel: `${r.capacity} fő egyszerre`,
    dayKey,
    resourceId: r.id,
    capacity: r.capacity,
  }));
}

/** A heti (gépenkénti) nézet oszlopai: egy gép a hét napjain (a gép neve a választóban látszik). */
export function weekColumns(data: BookingCalendarDto, resourceId: string, dayKeys: string[]): CalendarColumn[] {
  const resource = data.resources.find((r) => r.id === resourceId);
  if (!resource) return [];
  return dayKeys.map((dayKey) => ({
    key: `${dayKey}:${resourceId}`,
    label: formatDayKey(dayKey, false),
    shortLabel: `${parseDayKey(dayKey).day}.`,
    sublabel: formatWeekday(dayKey),
    dayKey,
    resourceId,
    capacity: resource.capacity,
  }));
}
