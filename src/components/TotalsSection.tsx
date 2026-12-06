import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  formatCurrency,
  type PeriodGranularity,
  type PeriodOption,
  type PeriodSummary,
} from '../lib/tips';

interface TotalsSectionProps {
  heading: string;
  allTimeTotals: {
    shiftCount: number;
    salesCents: number;
    grossTipsCents: number;
    tipOutCents: number;
    netTipsCents: number;
  };
  granularity: PeriodGranularity;
  periodOptions: PeriodOption[];
  summary: PeriodSummary;
  isCurrentPeriod: boolean;
  embedded?: boolean;
  timeframeTabs?: { id: PeriodGranularity; label: string }[];
  onChangeGranularity?: (granularity: PeriodGranularity) => void;
  onSelectPeriod: (periodKey: string) => void;
  onStepPeriod: (delta: number) => void;
  onJumpToCurrentPeriod: () => void;
}

export function TotalsSection({
  heading,
  allTimeTotals,
  granularity,
  periodOptions,
  summary,
  isCurrentPeriod,
  embedded = false,
  timeframeTabs,
  onChangeGranularity,
  onSelectPeriod,
  onStepPeriod,
  onJumpToCurrentPeriod,
}: TotalsSectionProps) {
  const periodNoun =
    granularity === 'week' ? 'week' : granularity === 'month' ? 'month' : 'year';
  const currentButtonLabel =
    granularity === 'week'
      ? 'This week'
      : granularity === 'month'
        ? 'This month'
        : 'This year';

  return (
    <div
      className={
        embedded
          ? ''
          : 'rounded-2xl border border-[#222945] bg-[#11152A] p-5 sm:p-6'
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="totals-heading"
              className="font-display text-lg font-semibold tracking-tight text-white sm:text-xl"
            >
              {heading}
            </h2>
            <p className="mt-0.5 font-mono text-xs text-violet-300 tabular-nums">
              {granularity === 'week'
                ? `Monday–Sunday: ${summary.rangeLabel}`
                : `Date range: ${summary.rangeLabel}`}
              {summary.relativeTag ? ` (${summary.relativeTag})` : ''}
            </p>
          </div>

          {timeframeTabs && timeframeTabs.length > 0 && onChangeGranularity && (
            <div
              role="tablist"
              aria-label="Summary timeframe"
              className="inline-flex rounded-xl border border-[#222945] bg-[#0A0D1C] p-1"
            >
              {timeframeTabs.map((tab) => {
                const isSelected = granularity === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => onChangeGranularity(tab.id)}
                    className={`min-h-[40px] shrink-0 cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none ${
                      isSelected
                        ? 'bg-[#D4F637] text-[#090B17]'
                        : 'text-slate-300 hover:bg-[#171C36] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onStepPeriod(-1)}
            aria-label={`Previous ${periodNoun}`}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#262E4D] bg-[#0A0D1C] text-slate-200 transition-colors hover:border-[#D4F637]/60 hover:text-white focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1">
            <label htmlFor="totals-period-select" className="sr-only">
              Select {periodNoun}
            </label>
            <select
              id="totals-period-select"
              value={summary.periodKey}
              onChange={(e) => onSelectPeriod(e.target.value)}
              className="min-h-[44px] w-full cursor-pointer rounded-xl border border-[#262E4D] bg-[#0A0D1C] px-3.5 py-2 font-mono text-xs font-medium text-slate-100 transition-colors focus-visible:border-[#D4F637] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none sm:text-sm"
            >
              {periodOptions.map((option) => {
                const shiftText =
                  option.shiftCount > 0
                    ? ` (${option.shiftCount} ${option.shiftCount === 1 ? 'shift' : 'shifts'})`
                    : '';
                const tagText = option.relativeTag ? ` · ${option.relativeTag}` : '';
                return (
                  <option key={option.key} value={option.key}>
                    {option.label}
                    {tagText}
                    {shiftText}
                  </option>
                );
              })}
            </select>
          </div>

          <button
            type="button"
            onClick={() => onStepPeriod(1)}
            aria-label={`Next ${periodNoun}`}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#262E4D] bg-[#0A0D1C] text-slate-200 transition-colors hover:border-[#D4F637]/60 hover:text-white focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>

          {!isCurrentPeriod && (
            <button
              type="button"
              onClick={onJumpToCurrentPeriod}
              className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center rounded-xl border border-[#262E4D] bg-[#0A0D1C] px-3.5 py-2 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors hover:border-[#D4F637]/60 hover:text-white focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
            >
              {currentButtonLabel}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-[#222945] bg-[#0A0D1C] px-4 py-3.5">
            <span className="block text-xs font-medium text-slate-400">
              Total sales
            </span>
            <span className="mt-1 block font-mono text-2xl font-bold tracking-tight text-white tabular-nums">
              {formatCurrency(summary.salesCents)}
            </span>
          </div>

          <div className="rounded-xl border border-[#222945] bg-[#0A0D1C] px-4 py-3.5">
            <span className="block text-xs font-medium text-slate-400">
              Gross tips
            </span>
            <span className="mt-1 block font-mono text-2xl font-bold tracking-tight text-white tabular-nums">
              {formatCurrency(summary.grossTipsCents)}
            </span>
          </div>

          <div className="rounded-xl border border-[#222945] bg-[#0A0D1C] px-4 py-3.5">
            <span className="block text-xs font-medium text-slate-400">
              Tip-out
            </span>
            <span className="mt-1 block font-mono text-2xl font-bold tracking-tight text-slate-200 tabular-nums">
              {formatCurrency(summary.tipOutCents)}
            </span>
          </div>

          <div
            className={`rounded-xl border px-4 py-3.5 ${
              summary.netTipsCents < 0
                ? 'border-rose-500/45 bg-rose-950/30'
                : 'border-[#D4F637]/45 bg-[#D4F637]/[0.10]'
            }`}
          >
            <span
              className={`block text-xs font-medium ${
                summary.netTipsCents < 0 ? 'text-rose-200' : 'text-[#E6FA7A]'
              }`}
            >
              Net tips kept
            </span>
            <span
              className={`mt-1 block font-mono text-2xl font-bold tracking-tight tabular-nums ${
                summary.netTipsCents < 0 ? 'text-rose-300' : 'text-[#D4F637]'
              }`}
            >
              {formatCurrency(summary.netTipsCents)}
            </span>
          </div>

          <div className="rounded-xl border border-[#222945] bg-[#0A0D1C] px-4 py-3.5">
            <span className="block text-xs font-medium text-slate-400">
              Cash tips
            </span>
            <span className="mt-1 block font-mono text-2xl font-bold tracking-tight text-white tabular-nums">
              {formatCurrency(summary.cashCents)}
            </span>
          </div>

          <div className="rounded-xl border border-[#222945] bg-[#0A0D1C] px-4 py-3.5">
            <span className="block text-xs font-medium text-slate-400">
              Credit tips
            </span>
            <span className="mt-1 block font-mono text-2xl font-bold tracking-tight text-white tabular-nums">
              {formatCurrency(summary.cardCents)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-slate-400 tabular-nums">
          <span>
            {summary.shifts.length}{' '}
            {summary.shifts.length === 1 ? 'shift' : 'shifts'} in {summary.label}
          </span>
          <span>
            All-time saved: {formatCurrency(allTimeTotals.netTipsCents)} net across{' '}
            {allTimeTotals.shiftCount}{' '}
            {allTimeTotals.shiftCount === 1 ? 'shift' : 'shifts'}
          </span>
        </div>
      </div>
    </div>
  );
}
