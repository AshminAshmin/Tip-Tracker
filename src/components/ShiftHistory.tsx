import { useState } from 'react';
import { Check, Pencil, Trash2, X } from 'lucide-react';
import {
  formatCurrency,
  formatRatePercent,
  formatShiftDate,
  getShiftBreakdown,
  parseDollarAmountToCents,
  parseLocalDate,
  type PeriodGranularity,
  type PeriodSummary,
  type ShiftEntry,
  type Workplace,
} from '../lib/tips';

interface ShiftHistoryProps {
  heading?: string;
  workplaces: Workplace[];
  allShifts: ShiftEntry[];
  granularity: PeriodGranularity;
  summary: PeriodSummary;
  latestShiftPeriodKey: string | null;
  filterDate?: string | null;
  selectedDayOnly?: boolean;
  onClearDateFilter?: () => void;
  onSelectPeriod: (periodKey: string) => void;
  onSelectDate?: (dateStr: string) => void;
  onUpdateShift: (
    id: string,
    next: {
      workplaceId: string;
      workplaceName: string;
      tipOutRatePercent: number;
      date: string;
      salesCents: number;
      cashCents: number;
      cardCents: number;
    },
  ) => void;
  onRemoveShift: (id: string) => void;
}

export function ShiftHistory({
  heading = 'Shift History',
  workplaces,
  allShifts,
  granularity,
  summary,
  latestShiftPeriodKey,
  filterDate,
  selectedDayOnly = false,
  onClearDateFilter,
  onSelectPeriod,
  onSelectDate,
  onUpdateShift,
  onRemoveShift,
}: ShiftHistoryProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editWorkplaceId, setEditWorkplaceId] = useState<string>('');
  const [editWorkplaceName, setEditWorkplaceName] = useState<string>('');
  const [editRatePercent, setEditRatePercent] = useState<number>(0);
  const [editDate, setEditDate] = useState<string>('');
  const [editSales, setEditSales] = useState<string>('');
  const [editCash, setEditCash] = useState<string>('');
  const [editCard, setEditCard] = useState<string>('');
  const [editError, setEditError] = useState<string | null>(null);

  const displayedShifts = selectedDayOnly
    ? filterDate
      ? allShifts
          .filter((s) => s.date === filterDate)
          .sort((a, b) => b.date.localeCompare(a.date))
      : []
    : filterDate
      ? allShifts
          .filter((s) => s.date === filterDate)
          .sort((a, b) => b.date.localeCompare(a.date))
      : summary.shifts;

  const displayedNetCents = displayedShifts.reduce(
    (sum, s) => sum + getShiftBreakdown(s).netTipsCents,
    0,
  );

  const latestSavedDate =
    allShifts.length > 0
      ? [...allShifts].sort((a, b) => b.date.localeCompare(a.date))[0].date
      : null;

  const periodNoun =
    granularity === 'week' ? 'week' : granularity === 'month' ? 'month' : 'year';

  const startEditing = (shift: ShiftEntry) => {
    setEditingId(shift.id);
    setEditWorkplaceId(shift.workplaceId);
    setEditWorkplaceName(shift.workplaceName);
    setEditRatePercent(shift.tipOutRatePercent);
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

  const handleEditWorkplaceChange = (nextId: string) => {
    const matched = workplaces.find((w) => w.id === nextId);
    if (matched) {
      setEditWorkplaceId(matched.id);
      setEditWorkplaceName(matched.name);
      setEditRatePercent(matched.ratePercent);
    }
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
      workplaceId: editWorkplaceId,
      workplaceName: editWorkplaceName,
      tipOutRatePercent: editRatePercent,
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
      id="shift-history-section"
      aria-labelledby="shift-history-heading"
      className="rounded-2xl border border-[#222945] bg-[#11152A] p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h3
          id="shift-history-heading"
          className="font-display text-base font-semibold tracking-tight text-white sm:text-lg"
        >
          {heading}
        </h3>
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-400 tabular-nums">
          <span>
            {selectedDayOnly
              ? filterDate
                ? `${formatShiftDate(filterDate)} · ${displayedShifts.length} ${
                    displayedShifts.length === 1 ? 'entry' : 'entries'
                  }${
                    displayedShifts.length > 0
                      ? ` · ${formatCurrency(displayedNetCents)} net`
                      : ''
                  }`
                : 'Select a valid date'
              : filterDate
                ? `Filtered to ${formatShiftDate(filterDate)}`
                : `Showing ${summary.label}`}
          </span>
          {filterDate && onClearDateFilter && (
            <button
              type="button"
              onClick={onClearDateFilter}
              className="cursor-pointer font-sans font-medium text-[#D4F637] underline-offset-2 hover:underline"
            >
              Show full {periodNoun}
            </button>
          )}
        </div>
      </div>

      {allShifts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#2F385C] bg-[#0A0D1C] p-4 sm:p-5">
          <p className="text-sm font-medium text-white">No shifts saved yet</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Enter a shift above or fill in a day on the Weekly tab. Totals and
            saved entries update automatically across all tabs.
          </p>

          <div className="mt-4 border-t border-[#1E2440] pt-3.5">
            <p className="text-xs font-medium text-slate-400">
              Fictional example with $1,000 sales, $40 cash, and $160 card tips
            </p>
            <div className="mt-2 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 text-slate-300">
                <span>5.5% tip-out (% of sales)</span>
                <span className="font-mono text-slate-400 tabular-nums">
                  $200.00 − $55.00 tip-out
                </span>
                <span className="font-mono font-semibold text-[#D4F637] tabular-nums">
                  $145.00 net
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-slate-300">
                <span>6.5% tip-out (% of sales)</span>
                <span className="font-mono text-slate-400 tabular-nums">
                  $200.00 − $65.00 tip-out
                </span>
                <span className="font-mono font-semibold text-[#D4F637] tabular-nums">
                  $135.00 net
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : displayedShifts.length === 0 ? (
        <div className="rounded-xl border border-[#222945] bg-[#0A0D1C] p-4 text-sm text-slate-300">
          {selectedDayOnly && filterDate ? (
            <>
              <p>
                No shifts saved for {formatShiftDate(filterDate)}. Your{' '}
                {allShifts.length} saved{' '}
                {allShifts.length === 1 ? 'entry remains' : 'entries remain'}{' '}
                available on other dates.
              </p>
              {latestSavedDate &&
                latestSavedDate !== filterDate &&
                onSelectDate && (
                  <button
                    type="button"
                    onClick={() => onSelectDate(latestSavedDate)}
                    className="mt-3 inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-[#262E4D] bg-[#11152A] px-3.5 py-2 text-xs font-semibold text-[#D4F637] whitespace-nowrap transition-colors hover:border-[#D4F637]/60 focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                  >
                    Jump to {formatShiftDate(latestSavedDate)}
                  </button>
                )}
            </>
          ) : (
            <>
              <p>
                No shifts recorded for {summary.label}. Your {allShifts.length}{' '}
                older {allShifts.length === 1 ? 'entry remains' : 'entries remain'}{' '}
                saved in other periods.
              </p>
              {latestShiftPeriodKey &&
                latestShiftPeriodKey !== summary.periodKey && (
                  <button
                    type="button"
                    onClick={() => onSelectPeriod(latestShiftPeriodKey)}
                    className="mt-3 inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-[#262E4D] bg-[#11152A] px-3.5 py-2 text-xs font-semibold text-[#D4F637] whitespace-nowrap transition-colors hover:border-[#D4F637]/60 focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                  >
                    Jump to latest saved {periodNoun}
                  </button>
                )}
            </>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-[#1E2440]">
          {displayedShifts.map((shift) => {
            const breakdown = getShiftBreakdown(shift);
            const isEditing = editingId === shift.id;

            if (isEditing) {
              const matchingCurrentWorkplace = workplaces.find(
                (w) => w.id === editWorkplaceId,
              );
              const hasArchivedWorkplace = !matchingCurrentWorkplace;
              const rateDiffersFromCurrent =
                matchingCurrentWorkplace &&
                matchingCurrentWorkplace.ratePercent !== editRatePercent;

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
                          htmlFor={`edit-workplace-${shift.id}`}
                          className="mb-1 block text-xs text-slate-400"
                        >
                          Workplace
                        </label>
                        <select
                          id={`edit-workplace-${shift.id}`}
                          value={editWorkplaceId}
                          onChange={(e) =>
                            handleEditWorkplaceChange(e.target.value)
                          }
                          className="min-h-[44px] w-full rounded-lg border border-[#262E4D] bg-[#11152A] px-2.5 py-1.5 font-mono text-xs text-slate-100 focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                        >
                          {hasArchivedWorkplace && (
                            <option value={editWorkplaceId}>
                              {editWorkplaceName} (
                              {formatRatePercent(editRatePercent)}% saved)
                            </option>
                          )}
                          {workplaces.map((wp) => (
                            <option key={wp.id} value={wp.id}>
                              {wp.name} ({formatRatePercent(wp.ratePercent)}%)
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

                    {rateDiffersFromCurrent && matchingCurrentWorkplace && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                        <span>
                          Keeping saved rate{' '}
                          <span className="font-mono text-slate-200">
                            {formatRatePercent(editRatePercent)}%
                          </span>{' '}
                          (current {matchingCurrentWorkplace.name} rate is{' '}
                          {formatRatePercent(
                            matchingCurrentWorkplace.ratePercent,
                          )}
                          %)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setEditRatePercent(
                              matchingCurrentWorkplace.ratePercent,
                            )
                          }
                          className="cursor-pointer font-medium text-[#D4F637] underline-offset-2 hover:underline"
                        >
                          Apply{' '}
                          {formatRatePercent(
                            matchingCurrentWorkplace.ratePercent,
                          )}
                          %
                        </button>
                      </div>
                    )}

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
                      {shift.workplaceName}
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
                    {formatCurrency(breakdown.tipOutCents)} (
                    {formatRatePercent(breakdown.ratePercent)}%)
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
                      aria-label={`Edit ${shift.workplaceName} shift on ${formatShiftDate(shift.date)}`}
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#1A203D] hover:text-white focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveShift(shift.id)}
                      aria-label={`Remove ${shift.workplaceName} shift on ${formatShiftDate(shift.date)}`}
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
      )}
    </section>
  );
}
