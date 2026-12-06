import { useState } from 'react';
import { CalendarDays, Check, Pencil, Trash2, X } from 'lucide-react';
import {
  formatCurrency,
  formatShiftDate,
  getShiftBreakdown,
  LOCATION_LIST,
  parseDollarAmountToCents,
  parseLocalDate,
  type LocationCode,
  type ShiftEntry,
  type WeekSummary,
} from '../lib/tips';

interface WeeklyDisplayProps {
  weeks: WeekSummary[];
  selectedWeekKey: string | null;
  onSelectWeek: (weekKey: string) => void;
  onUpdateShift: (
    id: string,
    next: {
      location: LocationCode;
      date: string;
      salesCents: number;
      cashCents: number;
      cardCents: number;
    },
  ) => void;
  onRemoveShift: (id: string) => void;
}

export function WeeklyDisplay({
  weeks,
  selectedWeekKey,
  onSelectWeek,
  onUpdateShift,
  onRemoveShift,
}: WeeklyDisplayProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLocation, setEditLocation] = useState<LocationCode>('SW');
  const [editDate, setEditDate] = useState<string>('');
  const [editSales, setEditSales] = useState<string>('');
  const [editCash, setEditCash] = useState<string>('');
  const [editCard, setEditCard] = useState<string>('');
  const [editError, setEditError] = useState<string | null>(null);

  if (weeks.length === 0) {
    return (
      <section
        aria-labelledby="empty-state-heading"
        className="flex h-full flex-col justify-between rounded-2xl border border-dashed border-[#2F385C] bg-[#11152A] p-6 sm:p-8"
      >
        <div>
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-[#262E4D] bg-[#0A0D1C] text-[#D4F637]">
            <CalendarDays className="h-5 w-5" aria-hidden="true" />
          </div>

          <h2
            id="empty-state-heading"
            className="font-display text-xl font-semibold tracking-tight text-white"
          >
            Ready for your first shift
          </h2>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-slate-300">
            Select your location (SW 5.5% or MD 6.5%), then enter shift date,
            sales, cash tips, and credit card tips. The app calculates your
            tip-out from sales and deducts it from your combined tips so you see
            your net take-home pay.
          </p>
        </div>

        <div className="mt-8 border-t border-[#1E2440] pt-5">
          <p className="text-xs font-medium tracking-wide text-slate-400">
            Fictional example with $1,000 sales, $40 cash, and $160 card tips
          </p>
          <div className="mt-3 space-y-2.5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2440] pb-2.5 text-slate-300">
              <span>SW · 5.5% tip-out</span>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                $200.00 − $55.00 tip-out
              </span>
              <span className="font-mono font-semibold text-[#D4F637] tabular-nums">
                $145.00 net
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-slate-300">
              <span>MD · 6.5% tip-out</span>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                $200.00 − $65.00 tip-out
              </span>
              <span className="font-mono font-semibold text-[#D4F637] tabular-nums">
                $135.00 net
              </span>
            </div>
          </div>
          <p className="mt-3 font-mono text-xs font-medium text-violet-300 tabular-nums">
            Sample 2-shift weekly net tips: $280.00
          </p>
        </div>
      </section>
    );
  }

  const activeWeek =
    weeks.find((w) => w.weekKey === selectedWeekKey) ?? weeks[0];

  const netSharePercent =
    activeWeek.grossTipsCents > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round((activeWeek.netTipsCents / activeWeek.grossTipsCents) * 100),
          ),
        )
      : 0;
  const tipOutSharePercent =
    activeWeek.grossTipsCents > 0 ? 100 - netSharePercent : 0;

  const startEditing = (shift: ShiftEntry) => {
    setEditingId(shift.id);
    setEditLocation(shift.location);
    setEditDate(shift.date);
    setEditSales((shift.salesCents / 100).toFixed(2));
    setEditCash((shift.cashCents / 100).toFixed(2));
    setEditCard((shift.cardCents / 100).toFixed(2));
    setEditError(null);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditError(null);
  };

  const saveEditing = (id: string) => {
    if (!parseLocalDate(editDate)) {
      setEditError('Choose a valid shift date.');
      return;
    }
    const salesParsed = parseDollarAmountToCents(editSales);
    if (!salesParsed.ok) {
      setEditError(`Sales: ${salesParsed.error}`);
      return;
    }
    const cashParsed = parseDollarAmountToCents(editCash);
    if (!cashParsed.ok) {
      setEditError(`Cash tips: ${cashParsed.error}`);
      return;
    }
    const cardParsed = parseDollarAmountToCents(editCard);
    if (!cardParsed.ok) {
      setEditError(`Credit card tips: ${cardParsed.error}`);
      return;
    }
    if (salesParsed.wasEmpty && cashParsed.wasEmpty && cardParsed.wasEmpty) {
      setEditError('Enter sales, cash tips, or credit card tips.');
      return;
    }

    onUpdateShift(id, {
      location: editLocation,
      date: editDate,
      salesCents: salesParsed.cents,
      cashCents: cashParsed.cents,
      cardCents: cardParsed.cents,
    });
    setEditingId(null);
    setEditError(null);
  };

  return (
    <section
      aria-labelledby="weekly-summary-heading"
      className="flex flex-col gap-6 rounded-2xl border border-[#222945] bg-[#11152A] p-6"
    >
      {weeks.length > 1 && (
        <div
          role="tablist"
          aria-label="Logged weeks"
          className="flex flex-wrap gap-1.5 rounded-xl border border-[#222945] bg-[#0A0D1C] p-1"
        >
          {weeks.map((week) => {
            const isSelected = week.weekKey === activeWeek.weekKey;
            return (
              <button
                key={week.weekKey}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectWeek(week.weekKey)}
                className={`min-h-[40px] cursor-pointer rounded-lg px-3 py-1.5 font-mono text-xs font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none ${
                  isSelected
                    ? 'bg-[#D4F637] text-[#090B17]'
                    : 'text-slate-300 hover:bg-[#171C36] hover:text-white'
                }`}
              >
                {week.label}
              </button>
            );
          })}
        </div>
      )}

      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-400">
          <h2 id="weekly-summary-heading" className="font-medium text-violet-300">
            Net Take-Home · Week of {activeWeek.label}
          </h2>
          <span className="font-mono tabular-nums">
            {activeWeek.shifts.length}{' '}
            {activeWeek.shifts.length === 1 ? 'shift' : 'shifts'}
          </span>
        </div>

        <p
          className={`mt-2 font-mono text-4xl font-bold tracking-tight tabular-nums sm:text-5xl ${
            activeWeek.netTipsCents < 0 ? 'text-rose-300' : 'text-[#D4F637]'
          }`}
        >
          {formatCurrency(activeWeek.netTipsCents)}
        </p>
        <p className="mt-1 font-mono text-xs text-slate-400 tabular-nums">
          Combined tips {formatCurrency(activeWeek.grossTipsCents)} − Tip-out{' '}
          {formatCurrency(activeWeek.tipOutCents)}
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#1E2440] pt-4 sm:grid-cols-3">
          <div>
            <span className="block text-xs font-medium text-slate-400">
              Combined Tips
            </span>
            <span className="mt-1 block font-mono text-lg font-semibold text-white tabular-nums">
              {formatCurrency(activeWeek.grossTipsCents)}
            </span>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              Cash {formatCurrency(activeWeek.cashCents)} · Card{' '}
              {formatCurrency(activeWeek.cardCents)}
            </span>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-400">
              Tip-Out Deducted
            </span>
            <span className="mt-1 block font-mono text-lg font-semibold text-slate-200 tabular-nums">
              −{formatCurrency(activeWeek.tipOutCents)}
            </span>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              From {formatCurrency(activeWeek.salesCents)} sales
            </span>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-400">
              Take-Home Share
            </span>
            <span className="mt-1 block font-mono text-lg font-semibold text-[#D4F637] tabular-nums">
              {netSharePercent}% kept
            </span>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {tipOutSharePercent}% tip-out
            </span>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="mt-4 flex h-2 w-full overflow-hidden rounded-full bg-[#1B213B]"
        >
          {netSharePercent > 0 && (
            <div
              className="h-full bg-[#D4F637] transition-all duration-200"
              style={{ width: `${netSharePercent}%` }}
            />
          )}
        </div>
      </div>

      <div className="border-t border-[#1E2440] pt-5">
        <h3 className="mb-3 font-display text-base font-semibold tracking-tight text-white">
          Logged Shifts
        </h3>

        <ul className="divide-y divide-[#1E2440]">
          {activeWeek.shifts.map((shift) => {
            const breakdown = getShiftBreakdown(shift);
            const isEditing = editingId === shift.id;

            if (isEditing) {
              return (
                <li key={shift.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        e.preventDefault();
                        cancelEditing();
                      } else if (e.key === 'Enter') {
                        e.preventDefault();
                        saveEditing(shift.id);
                      }
                    }}
                    className="space-y-3 rounded-xl border border-[#262E4D] bg-[#0A0D1C] p-3.5"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                      <div>
                        <label
                          htmlFor={`edit-location-${shift.id}`}
                          className="mb-1 block text-xs text-slate-400"
                        >
                          Location
                        </label>
                        <select
                          id={`edit-location-${shift.id}`}
                          value={editLocation}
                          onChange={(e) =>
                            setEditLocation(e.target.value as LocationCode)
                          }
                          className="min-h-[44px] w-full rounded-lg border border-[#262E4D] bg-[#11152A] px-2.5 py-1.5 font-mono text-xs text-slate-100 focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                        >
                          {LOCATION_LIST.map((rule) => (
                            <option key={rule.code} value={rule.code}>
                              {rule.code} ({rule.ratePercent}%)
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor={`edit-date-${shift.id}`}
                          className="mb-1 block text-xs text-slate-400"
                        >
                          Date
                        </label>
                        <input
                          id={`edit-date-${shift.id}`}
                          type="date"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                          className="min-h-[44px] w-full rounded-lg border border-[#262E4D] bg-[#11152A] px-2.5 py-1.5 font-mono text-xs text-slate-100 focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`edit-sales-${shift.id}`}
                          className="mb-1 block text-xs text-slate-400"
                        >
                          Sales ($)
                        </label>
                        <input
                          id={`edit-sales-${shift.id}`}
                          type="text"
                          inputMode="decimal"
                          value={editSales}
                          onChange={(e) => setEditSales(e.target.value)}
                          className="min-h-[44px] w-full rounded-lg border border-[#262E4D] bg-[#11152A] px-2.5 py-1.5 font-mono text-xs text-slate-100 tabular-nums focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`edit-cash-${shift.id}`}
                          className="mb-1 block text-xs text-slate-400"
                        >
                          Cash ($)
                        </label>
                        <input
                          id={`edit-cash-${shift.id}`}
                          type="text"
                          inputMode="decimal"
                          value={editCash}
                          onChange={(e) => setEditCash(e.target.value)}
                          className="min-h-[44px] w-full rounded-lg border border-[#262E4D] bg-[#11152A] px-2.5 py-1.5 font-mono text-xs text-slate-100 tabular-nums focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`edit-card-${shift.id}`}
                          className="mb-1 block text-xs text-slate-400"
                        >
                          Card ($)
                        </label>
                        <input
                          id={`edit-card-${shift.id}`}
                          type="text"
                          inputMode="decimal"
                          value={editCard}
                          onChange={(e) => setEditCard(e.target.value)}
                          className="min-h-[44px] w-full rounded-lg border border-[#262E4D] bg-[#11152A] px-2.5 py-1.5 font-mono text-xs text-slate-100 tabular-nums focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                        />
                      </div>
                    </div>

                    {editError && (
                      <p role="alert" className="text-xs text-rose-300">
                        {editError}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={cancelEditing}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#262E4D] px-3 py-1.5 text-xs font-medium text-slate-300 whitespace-nowrap hover:bg-[#171C36] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Cancel</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEditing(shift.id)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#D4F637] px-3 py-1.5 text-xs font-semibold text-[#090B17] whitespace-nowrap hover:bg-[#E2FA6E] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Save</span>
                      </button>
                    </div>
                  </div>
                </li>
              );
            }

            return (
              <li
                key={shift.id}
                className="flex flex-col gap-2.5 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-100">
                    <span className="font-mono font-semibold text-[#D4F637]">
                      {shift.location}
                    </span>
                    <span aria-hidden="true" className="mx-1.5 text-slate-500">
                      ·
                    </span>
                    <span>{formatShiftDate(shift.date)}</span>
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-slate-400 tabular-nums">
                    Sales {formatCurrency(shift.salesCents)} · Cash{' '}
                    {formatCurrency(shift.cashCents)} · Card{' '}
                    {formatCurrency(shift.cardCents)} · Tip-out −
                    {formatCurrency(breakdown.tipOutCents)} ({breakdown.ratePercent}
                    %)
                  </p>
                  {breakdown.netTipsCents < 0 && (
                    <p className="mt-0.5 text-xs text-rose-300">
                      Tip-out exceeds combined tips for this shift
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="text-left sm:text-right">
                    <span
                      className={`block font-mono text-base font-semibold tabular-nums ${
                        breakdown.netTipsCents < 0
                          ? 'text-rose-300'
                          : 'text-[#D4F637]'
                      }`}
                    >
                      {formatCurrency(breakdown.netTipsCents)}
                    </span>
                    <span className="block font-mono text-[11px] text-slate-400 tabular-nums">
                      net of {formatCurrency(breakdown.grossTipsCents)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEditing(shift)}
                      aria-label={`Edit ${shift.location} shift on ${formatShiftDate(shift.date)}`}
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#1A203D] hover:text-white focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveShift(shift.id)}
                      aria-label={`Remove ${shift.location} shift on ${formatShiftDate(shift.date)}`}
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-950/60 hover:text-rose-300 focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
