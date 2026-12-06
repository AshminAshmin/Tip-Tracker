import { useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import {
  formatCurrency,
  formatPeriodDisplay,
  formatRatePercent,
  getShiftBreakdown,
  getTodayDateString,
  getWeekDates,
  parseDollarAmountToCents,
  parseLocalDate,
  shiftPeriodKey,
  type ShiftEntry,
  type Workplace,
} from '../lib/tips';

interface WeeklySheetProps {
  weekKey: string;
  workplaces: Workplace[];
  defaultWorkplaceId: string;
  allShifts: ShiftEntry[];
  embedded?: boolean;
  onChangeWeek: (nextWeekKey: string) => void;
  onUpsertDayShift: (input: {
    date: string;
    existingId?: string;
    workplaceId: string;
    workplaceName: string;
    tipOutRatePercent: number;
    salesCents: number;
    cashCents: number;
    cardCents: number;
  }) => void;
  onFocusHistoryForDate: (dateStr: string) => void;
}

type FieldName = 'sales' | 'cash' | 'card';

function centsToInputDisplay(cents: number): string {
  return cents > 0 ? (cents / 100).toFixed(2) : '';
}

function getCellKey(dateStr: string, field: FieldName): string {
  return `${dateStr}:${field}`;
}

export function WeeklySheet({
  weekKey,
  workplaces,
  defaultWorkplaceId,
  allShifts,
  embedded = false,
  onChangeWeek,
  onUpsertDayShift,
  onFocusHistoryForDate,
}: WeeklySheetProps) {
  const todayStr = getTodayDateString();
  const currentWeekKey = shiftPeriodKey(
    (() => {
      const dt = parseLocalDate(todayStr);
      if (!dt) return todayStr;
      const diff = dt.getDay() === 0 ? -6 : 1 - dt.getDay();
      const mon = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + diff);
      return `${mon.getFullYear()}-${String(mon.getMonth() + 1).padStart(2, '0')}-${String(mon.getDate()).padStart(2, '0')}`;
    })(),
    'week',
    0,
  );

  const weekDates = getWeekDates(weekKey);
  const weekDisplay = formatPeriodDisplay(weekKey, 'week');

  // Track raw text while editing a specific day+field cell so typing "100." stays smooth
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  // Remember workplace chosen for a day before dollar amounts are entered
  const [pendingWorkplaces, setPendingWorkplaces] = useState<
    Record<string, string>
  >({});
  // On mobile (< md), keep Today expanded by default and let users expand/collapse any day
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>(() => ({
    [todayStr]: true,
  }));

  const fallbackWorkplace =
    workplaces.find((w) => w.id === defaultWorkplaceId) ?? workplaces[0];

  const getDayData = (dateStr: string) => {
    const dayShifts = allShifts.filter((s) => s.date === dateStr);
    const hasMultiple = dayShifts.length > 1;
    const primaryShift = dayShifts[0];

    const pendingWp = workplaces.find(
      (w) => w.id === (pendingWorkplaces[dateStr] ?? defaultWorkplaceId),
    );
    const activeWorkplace = pendingWp ?? fallbackWorkplace;

    const workplaceId = primaryShift?.workplaceId ?? activeWorkplace?.id ?? '';
    const workplaceName =
      primaryShift?.workplaceName ?? activeWorkplace?.name ?? '';
    const tipOutRatePercent =
      primaryShift?.tipOutRatePercent ?? activeWorkplace?.ratePercent ?? 0;

    const isArchivedWorkplace =
      Boolean(primaryShift) &&
      !workplaces.some((w) => w.id === primaryShift.workplaceId);

    const salesCents = dayShifts.reduce((acc, s) => acc + s.salesCents, 0);
    const cashCents = dayShifts.reduce((acc, s) => acc + s.cashCents, 0);
    const cardCents = dayShifts.reduce((acc, s) => acc + s.cardCents, 0);

    let grossTipsCents = 0;
    let tipOutCents = 0;
    let netTipsCents = 0;

    for (const shift of dayShifts) {
      const breakdown = getShiftBreakdown(shift);
      grossTipsCents += breakdown.grossTipsCents;
      tipOutCents += breakdown.tipOutCents;
      netTipsCents += breakdown.netTipsCents;
    }

    const rateLabel =
      hasMultiple &&
      (new Set(dayShifts.map((s) => s.workplaceId)).size > 1 ||
        new Set(dayShifts.map((s) => s.tipOutRatePercent)).size > 1)
        ? 'Mixed'
        : `${formatRatePercent(tipOutRatePercent)}%`;

    return {
      dateStr,
      dayShifts,
      hasMultiple,
      primaryShift,
      workplaceId,
      workplaceName,
      tipOutRatePercent,
      isArchivedWorkplace,
      salesCents,
      cashCents,
      cardCents,
      grossTipsCents,
      tipOutCents,
      netTipsCents,
      rateLabel,
    };
  };

  const handleFieldFocus = (
    dateStr: string,
    field: FieldName,
    currentCents: number,
  ) => {
    const key = getCellKey(dateStr, field);
    setDrafts((prev) => {
      if (key in prev) return prev;
      return {
        ...prev,
        [key]: currentCents > 0 ? (currentCents / 100).toFixed(2) : '',
      };
    });
  };

  const handleFieldChange = (
    dateStr: string,
    field: FieldName,
    rawValue: string,
    day: ReturnType<typeof getDayData>,
  ) => {
    const key = getCellKey(dateStr, field);
    setDrafts((prev) => ({ ...prev, [key]: rawValue }));

    const parsed = parseDollarAmountToCents(rawValue);
    if (!parsed.ok) return;

    const nextSales = field === 'sales' ? parsed.cents : day.salesCents;
    const nextCash = field === 'cash' ? parsed.cents : day.cashCents;
    const nextCard = field === 'card' ? parsed.cents : day.cardCents;

    onUpsertDayShift({
      date: dateStr,
      existingId: day.primaryShift?.id,
      workplaceId: day.workplaceId,
      workplaceName: day.workplaceName,
      tipOutRatePercent: day.tipOutRatePercent,
      salesCents: nextSales,
      cashCents: nextCash,
      cardCents: nextCard,
    });
  };

  const handleFieldBlur = (dateStr: string, field: FieldName) => {
    const key = getCellKey(dateStr, field);
    setDrafts((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleWorkplaceChange = (
    dateStr: string,
    nextWorkplaceId: string,
    day: ReturnType<typeof getDayData>,
  ) => {
    const nextWp = workplaces.find((w) => w.id === nextWorkplaceId);
    if (!nextWp) return;

    setPendingWorkplaces((prev) => ({ ...prev, [dateStr]: nextWp.id }));
    if (day.primaryShift) {
      onUpsertDayShift({
        date: dateStr,
        existingId: day.primaryShift.id,
        workplaceId: nextWp.id,
        workplaceName: nextWp.name,
        tipOutRatePercent: nextWp.ratePercent,
        salesCents: day.salesCents,
        cashCents: day.cashCents,
        cardCents: day.cardCents,
      });
    }
  };

  const getFieldValue = (
    dateStr: string,
    field: FieldName,
    cents: number,
  ): string => {
    const key = getCellKey(dateStr, field);
    if (key in drafts) return drafts[key];
    return centsToInputDisplay(cents);
  };

  const dayColumns = weekDates.map((dateStr) => {
    const dt = parseLocalDate(dateStr);
    const weekday = dt
      ? dt.toLocaleDateString('en-US', { weekday: 'long' })
      : dateStr;
    const shortDate = dt
      ? dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      : '';
    return {
      dateStr,
      weekday,
      shortDate,
      isToday: dateStr === todayStr,
      data: getDayData(dateStr),
    };
  });

  return (
    <div
      className={
        embedded
          ? 'border-t border-[#1E2440] pt-6'
          : 'rounded-2xl border border-[#222945] bg-[#11152A] p-5 sm:p-6'
      }
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3
            id="weekly-sheet-heading"
            className="font-display text-base font-semibold tracking-tight text-white sm:text-lg"
          >
            Weekly Sheet · {weekDisplay.label}
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            <span className="font-semibold text-violet-300">You enter</span>{' '}
            Workplace, sales, cash tips, and credit card tips.{' '}
            <span className="font-semibold text-[#D4F637]">
              Calculated automatically
            </span>{' '}
            Gross tips, tip-out, and net tips kept.
          </p>
        </div>

        {!embedded && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeWeek(shiftPeriodKey(weekKey, 'week', -1))}
              aria-label="Previous week in sheet"
              className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg border border-[#262E4D] bg-[#0A0D1C] text-slate-200 transition-colors hover:border-[#D4F637]/60 hover:text-white focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            {weekKey !== currentWeekKey && (
              <button
                type="button"
                onClick={() => onChangeWeek(currentWeekKey)}
                className="inline-flex min-h-[40px] cursor-pointer items-center rounded-lg border border-[#262E4D] bg-[#0A0D1C] px-3 py-1.5 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors hover:border-[#D4F637]/60 hover:text-white focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
              >
                This week
              </button>
            )}

            <button
              type="button"
              onClick={() => onChangeWeek(shiftPeriodKey(weekKey, 'week', 1))}
              aria-label="Next week in sheet"
              className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg border border-[#262E4D] bg-[#0A0D1C] text-slate-200 transition-colors hover:border-[#D4F637]/60 hover:text-white focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* DESKTOP / TABLET MONDAY-SUNDAY GRID */}
      <div className="hidden overflow-x-auto rounded-xl border border-[#222945] bg-[#0A0D1C] md:block">
        <table className="w-full min-w-[860px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#222945]">
              <th
                scope="col"
                className="sticky left-0 z-10 w-[168px] min-w-[168px] border-r border-[#1E2440] bg-[#0E1326] px-4 py-3 text-xs font-semibold text-slate-300"
              >
                Daily totals
              </th>
              {dayColumns.map((col) => (
                <th
                  key={col.dateStr}
                  scope="col"
                  className={`min-w-[104px] px-2.5 py-3 text-center align-top ${
                    col.isToday
                      ? 'bg-[#D4F637]/[0.08] ring-1 ring-inset ring-[#D4F637]/60'
                      : ''
                  }`}
                >
                  <span
                    className={`block text-xs font-semibold ${
                      col.isToday ? 'text-white' : 'text-slate-200'
                    }`}
                  >
                    {col.weekday}
                  </span>
                  <span className="mt-0.5 block font-mono text-xs text-slate-400 tabular-nums">
                    {col.shortDate}
                  </span>
                  {col.isToday && (
                    <span className="mt-1 inline-block rounded bg-[#D4F637] px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wide text-[#090B17]">
                      TODAY
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#1E2440]">
            {/* Row 1: Total sales */}
            <tr>
              <th
                scope="row"
                className="sticky left-0 z-10 border-r border-[#1E2440] bg-[#0E1326] px-4 py-3 text-xs font-semibold text-slate-200"
              >
                Total sales
              </th>
              {dayColumns.map((col) => {
                const { data } = col;
                return (
                  <td
                    key={col.dateStr}
                    className={`px-2 py-2.5 ${
                      col.isToday ? 'bg-[#D4F637]/[0.04]' : ''
                    }`}
                  >
                    {data.hasMultiple ? (
                      <div className="text-right font-mono text-xs text-slate-300 tabular-nums">
                        {formatCurrency(data.salesCents)}
                      </div>
                    ) : (
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={`${col.weekday} ${col.shortDate} Total sales`}
                        placeholder="0.00"
                        value={getFieldValue(col.dateStr, 'sales', data.salesCents)}
                        onFocus={() =>
                          handleFieldFocus(col.dateStr, 'sales', data.salesCents)
                        }
                        onChange={(e) =>
                          handleFieldChange(
                            col.dateStr,
                            'sales',
                            e.target.value,
                            data,
                          )
                        }
                        onBlur={() => handleFieldBlur(col.dateStr, 'sales')}
                        className={`min-h-[40px] w-full rounded-lg border bg-[#11152A] px-2.5 py-1.5 text-right font-mono text-xs text-slate-100 tabular-nums placeholder:text-slate-500 transition-colors focus-visible:border-[#D4F637] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none ${
                          col.isToday
                            ? 'border-[#D4F637]/50'
                            : 'border-[#262E4D]'
                        }`}
                      />
                    )}
                  </td>
                );
              })}
            </tr>

            {/* Row 2: Cash tips */}
            <tr>
              <th
                scope="row"
                className="sticky left-0 z-10 border-r border-[#1E2440] bg-[#0E1326] px-4 py-3 text-xs font-semibold text-slate-200"
              >
                Cash tips
              </th>
              {dayColumns.map((col) => {
                const { data } = col;
                return (
                  <td
                    key={col.dateStr}
                    className={`px-2 py-2.5 ${
                      col.isToday ? 'bg-[#D4F637]/[0.04]' : ''
                    }`}
                  >
                    {data.hasMultiple ? (
                      <div className="text-right font-mono text-xs text-slate-300 tabular-nums">
                        {formatCurrency(data.cashCents)}
                      </div>
                    ) : (
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={`${col.weekday} ${col.shortDate} Cash tips`}
                        placeholder="0.00"
                        value={getFieldValue(col.dateStr, 'cash', data.cashCents)}
                        onFocus={() =>
                          handleFieldFocus(col.dateStr, 'cash', data.cashCents)
                        }
                        onChange={(e) =>
                          handleFieldChange(
                            col.dateStr,
                            'cash',
                            e.target.value,
                            data,
                          )
                        }
                        onBlur={() => handleFieldBlur(col.dateStr, 'cash')}
                        className={`min-h-[40px] w-full rounded-lg border bg-[#11152A] px-2.5 py-1.5 text-right font-mono text-xs text-slate-100 tabular-nums placeholder:text-slate-500 transition-colors focus-visible:border-[#D4F637] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none ${
                          col.isToday
                            ? 'border-[#D4F637]/50'
                            : 'border-[#262E4D]'
                        }`}
                      />
                    )}
                  </td>
                );
              })}
            </tr>

            {/* Row 3: Credit card tips */}
            <tr>
              <th
                scope="row"
                className="sticky left-0 z-10 border-r border-[#1E2440] bg-[#0E1326] px-4 py-3 text-xs font-semibold text-slate-200"
              >
                Credit card tips
              </th>
              {dayColumns.map((col) => {
                const { data } = col;
                return (
                  <td
                    key={col.dateStr}
                    className={`px-2 py-2.5 ${
                      col.isToday ? 'bg-[#D4F637]/[0.04]' : ''
                    }`}
                  >
                    {data.hasMultiple ? (
                      <div className="text-right font-mono text-xs text-slate-300 tabular-nums">
                        {formatCurrency(data.cardCents)}
                      </div>
                    ) : (
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={`${col.weekday} ${col.shortDate} Credit card tips`}
                        placeholder="0.00"
                        value={getFieldValue(col.dateStr, 'card', data.cardCents)}
                        onFocus={() =>
                          handleFieldFocus(col.dateStr, 'card', data.cardCents)
                        }
                        onChange={(e) =>
                          handleFieldChange(
                            col.dateStr,
                            'card',
                            e.target.value,
                            data,
                          )
                        }
                        onBlur={() => handleFieldBlur(col.dateStr, 'card')}
                        className={`min-h-[40px] w-full rounded-lg border bg-[#11152A] px-2.5 py-1.5 text-right font-mono text-xs text-slate-100 tabular-nums placeholder:text-slate-500 transition-colors focus-visible:border-[#D4F637] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none ${
                          col.isToday
                            ? 'border-[#D4F637]/50'
                            : 'border-[#262E4D]'
                        }`}
                      />
                    )}
                  </td>
                );
              })}
            </tr>

            {/* Row 4: Gross tips earned (Calculated) */}
            <tr>
              <th
                scope="row"
                className="sticky left-0 z-10 border-r border-[#1E2440] bg-[#0E1326] px-4 py-3 text-xs font-semibold text-slate-200"
              >
                Gross tips earned
              </th>
              {dayColumns.map((col) => (
                <td
                  key={col.dateStr}
                  className={`px-3 py-3 text-right font-mono text-xs font-medium text-slate-100 tabular-nums ${
                    col.isToday ? 'bg-[#D4F637]/[0.04]' : ''
                  }`}
                >
                  {formatCurrency(col.data.grossTipsCents)}
                </td>
              ))}
            </tr>

            {/* Row 5: Tip-out amount (Calculated) */}
            <tr>
              <th
                scope="row"
                className="sticky left-0 z-10 border-r border-[#1E2440] bg-[#0E1326] px-4 py-3 text-xs font-semibold text-slate-200"
              >
                Tip-out amount
              </th>
              {dayColumns.map((col) => (
                <td
                  key={col.dateStr}
                  className={`px-3 py-2.5 text-right font-mono tabular-nums ${
                    col.isToday ? 'bg-[#D4F637]/[0.04]' : ''
                  }`}
                >
                  <span className="block text-xs font-medium text-slate-100">
                    {formatCurrency(col.data.tipOutCents)}
                  </span>
                  <span className="block text-[11px] text-slate-400">
                    {col.data.rateLabel}
                  </span>
                </td>
              ))}
            </tr>

            {/* Row 6: Workplace */}
            <tr>
              <th
                scope="row"
                className="sticky left-0 z-10 border-r border-[#1E2440] bg-[#0E1326] px-4 py-3 text-xs font-semibold text-slate-200"
              >
                Workplace
              </th>
              {dayColumns.map((col) => {
                const { data } = col;
                return (
                  <td
                    key={col.dateStr}
                    className={`px-2 py-2.5 ${
                      col.isToday ? 'bg-[#D4F637]/[0.04]' : ''
                    }`}
                  >
                    {data.hasMultiple ? (
                      <button
                        type="button"
                        onClick={() => onFocusHistoryForDate(col.dateStr)}
                        className="min-h-[40px] w-full cursor-pointer rounded-lg border border-[#262E4D] bg-[#11152A] px-2 py-1 text-center font-mono text-[11px] font-medium text-[#D4F637] hover:border-[#D4F637]/60 focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                      >
                        {data.dayShifts.length} shifts
                      </button>
                    ) : (
                      <select
                        aria-label={`${col.weekday} ${col.shortDate} Workplace`}
                        value={data.workplaceId}
                        onChange={(e) =>
                          handleWorkplaceChange(
                            col.dateStr,
                            e.target.value,
                            data,
                          )
                        }
                        className={`min-h-[40px] w-full cursor-pointer rounded-lg border bg-[#11152A] px-2 py-1.5 font-mono text-xs text-slate-100 transition-colors focus-visible:border-[#D4F637] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none ${
                          col.isToday
                            ? 'border-[#D4F637]/50'
                            : 'border-[#262E4D]'
                        }`}
                      >
                        {data.isArchivedWorkplace && (
                          <option value={data.workplaceId}>
                            {data.workplaceName} (
                            {formatRatePercent(data.tipOutRatePercent)}% saved)
                          </option>
                        )}
                        {workplaces.map((wp) => (
                          <option key={wp.id} value={wp.id}>
                            {wp.name} ({formatRatePercent(wp.ratePercent)}%)
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                );
              })}
            </tr>

            {/* Row 7: Net tips kept (Highlighted total row) */}
            <tr className="bg-[#D4F637]/[0.08]">
              <th
                scope="row"
                className="sticky left-0 z-10 border-r border-[#1E2440] bg-[#151D2B] px-4 py-3 text-xs font-bold text-[#E6FA7A]"
              >
                Net tips kept
              </th>
              {dayColumns.map((col) => (
                <td
                  key={col.dateStr}
                  className={`px-3 py-3 text-right font-mono text-xs font-bold tabular-nums ${
                    col.data.netTipsCents < 0 ? 'text-rose-300' : 'text-[#D4F637]'
                  }`}
                >
                  {formatCurrency(col.data.netTipsCents)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* MOBILE (< md) STACKED MONDAY-SUNDAY DAY CARDS */}
      <div className="space-y-2.5 md:hidden">
        {dayColumns.map((col) => {
          const { data } = col;
          const isExpanded =
            expandedDays[col.dateStr] ??
            (col.isToday || data.dayShifts.length > 0);

          return (
            <div
              key={col.dateStr}
              className={`rounded-xl border ${
                col.isToday
                  ? 'border-[#D4F637]/60 bg-[#0A0D1C]'
                  : 'border-[#222945] bg-[#0A0D1C]'
              }`}
            >
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() =>
                  setExpandedDays((prev) => ({
                    ...prev,
                    [col.dateStr]: !isExpanded,
                  }))
                }
                className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-white">
                    {col.weekday}, {col.shortDate}
                  </span>
                  {col.isToday && (
                    <span className="rounded bg-[#D4F637] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#090B17]">
                      TODAY
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`font-mono text-sm font-semibold tabular-nums ${
                      data.netTipsCents < 0 ? 'text-rose-300' : 'text-[#D4F637]'
                    }`}
                  >
                    {formatCurrency(data.netTipsCents)}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="space-y-3 border-t border-[#1E2440] px-3.5 py-3">
                  {data.hasMultiple ? (
                    <div className="space-y-2 text-xs text-slate-300">
                      <p className="font-mono tabular-nums">
                        {data.dayShifts.length} shifts combined · Sales{' '}
                        {formatCurrency(data.salesCents)} · Gross{' '}
                        {formatCurrency(data.grossTipsCents)} · Tip-out{' '}
                        {formatCurrency(data.tipOutCents)}
                      </p>
                      <button
                        type="button"
                        onClick={() => onFocusHistoryForDate(col.dateStr)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg border border-[#262E4D] bg-[#11152A] px-3 py-1.5 text-xs font-semibold text-[#D4F637]"
                      >
                        Edit individual shifts in Shift History
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label
                            htmlFor={`mobile-wp-${col.dateStr}`}
                            className="mb-1 block text-xs text-slate-400"
                          >
                            Workplace
                          </label>
                          <select
                            id={`mobile-wp-${col.dateStr}`}
                            value={data.workplaceId}
                            onChange={(e) =>
                              handleWorkplaceChange(
                                col.dateStr,
                                e.target.value,
                                data,
                              )
                            }
                            className="min-h-[44px] w-full rounded-lg border border-[#262E4D] bg-[#11152A] px-2.5 py-1.5 font-mono text-xs text-slate-100 focus-visible:border-[#D4F637] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                          >
                            {data.isArchivedWorkplace && (
                              <option value={data.workplaceId}>
                                {data.workplaceName} (
                                {formatRatePercent(data.tipOutRatePercent)}% saved)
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
                            htmlFor={`mobile-sales-${col.dateStr}`}
                            className="mb-1 block text-xs text-slate-400"
                          >
                            Total sales ($)
                          </label>
                          <input
                            id={`mobile-sales-${col.dateStr}`}
                            type="text"
                            inputMode="decimal"
                            placeholder="0.00"
                            value={getFieldValue(
                              col.dateStr,
                              'sales',
                              data.salesCents,
                            )}
                            onFocus={() =>
                              handleFieldFocus(
                                col.dateStr,
                                'sales',
                                data.salesCents,
                              )
                            }
                            onChange={(e) =>
                              handleFieldChange(
                                col.dateStr,
                                'sales',
                                e.target.value,
                                data,
                              )
                            }
                            onBlur={() => handleFieldBlur(col.dateStr, 'sales')}
                            className="min-h-[44px] w-full rounded-lg border border-[#262E4D] bg-[#11152A] px-2.5 py-1.5 text-right font-mono text-xs text-slate-100 tabular-nums placeholder:text-slate-500 focus-visible:border-[#D4F637] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`mobile-cash-${col.dateStr}`}
                            className="mb-1 block text-xs text-slate-400"
                          >
                            Cash tips ($)
                          </label>
                          <input
                            id={`mobile-cash-${col.dateStr}`}
                            type="text"
                            inputMode="decimal"
                            placeholder="0.00"
                            value={getFieldValue(col.dateStr, 'cash', data.cashCents)}
                            onFocus={() =>
                              handleFieldFocus(col.dateStr, 'cash', data.cashCents)
                            }
                            onChange={(e) =>
                              handleFieldChange(
                                col.dateStr,
                                'cash',
                                e.target.value,
                                data,
                              )
                            }
                            onBlur={() => handleFieldBlur(col.dateStr, 'cash')}
                            className="min-h-[44px] w-full rounded-lg border border-[#262E4D] bg-[#11152A] px-2.5 py-1.5 text-right font-mono text-xs text-slate-100 tabular-nums placeholder:text-slate-500 focus-visible:border-[#D4F637] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`mobile-card-${col.dateStr}`}
                            className="mb-1 block text-xs text-slate-400"
                          >
                            Credit card tips ($)
                          </label>
                          <input
                            id={`mobile-card-${col.dateStr}`}
                            type="text"
                            inputMode="decimal"
                            placeholder="0.00"
                            value={getFieldValue(col.dateStr, 'card', data.cardCents)}
                            onFocus={() =>
                              handleFieldFocus(col.dateStr, 'card', data.cardCents)
                            }
                            onChange={(e) =>
                              handleFieldChange(
                                col.dateStr,
                                'card',
                                e.target.value,
                                data,
                              )
                            }
                            onBlur={() => handleFieldBlur(col.dateStr, 'card')}
                            className="min-h-[44px] w-full rounded-lg border border-[#262E4D] bg-[#11152A] px-2.5 py-1.5 text-right font-mono text-xs text-slate-100 tabular-nums placeholder:text-slate-500 focus-visible:border-[#D4F637] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#D4F637]/[0.08] px-3 py-2 font-mono text-xs tabular-nums">
                        <span className="text-slate-300">
                          Gross {formatCurrency(data.grossTipsCents)} − Tip-out{' '}
                          {formatCurrency(data.tipOutCents)} ({data.rateLabel})
                        </span>
                        <span
                          className={`font-bold ${
                            data.netTipsCents < 0
                              ? 'text-rose-300'
                              : 'text-[#D4F637]'
                          }`}
                        >
                          Net {formatCurrency(data.netTipsCents)}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
