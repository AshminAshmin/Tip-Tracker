import {
  formatCurrency,
  getYearMonthBreakdown,
  type PeriodGranularity,
  type PeriodOption,
  type PeriodSummary,
  type ShiftEntry,
  type Workplace,
} from '../lib/tips';
import { ShiftHistory } from './ShiftHistory';
import { TotalsSection } from './TotalsSection';

interface MonthlyYearlyViewProps {
  workplaces: Workplace[];
  allShifts: ShiftEntry[];
  allTimeTotals: {
    shiftCount: number;
    salesCents: number;
    grossTipsCents: number;
    tipOutCents: number;
    netTipsCents: number;
  };
  granularity: 'month' | 'year';
  periodOptions: PeriodOption[];
  summary: PeriodSummary;
  isCurrentPeriod: boolean;
  latestShiftPeriodKey: string | null;
  onChangeGranularity: (next: 'month' | 'year') => void;
  onSelectPeriod: (periodKey: string) => void;
  onStepPeriod: (delta: number) => void;
  onJumpToCurrentPeriod: () => void;
  onDrillIntoMonth: (monthKey: string) => void;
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

const SUMMARY_TABS: { id: PeriodGranularity; label: string }[] = [
  { id: 'month', label: 'Monthly' },
  { id: 'year', label: 'Yearly' },
];

export function MonthlyYearlyView({
  workplaces,
  allShifts,
  allTimeTotals,
  granularity,
  periodOptions,
  summary,
  isCurrentPeriod,
  latestShiftPeriodKey,
  onChangeGranularity,
  onSelectPeriod,
  onStepPeriod,
  onJumpToCurrentPeriod,
  onDrillIntoMonth,
  onUpdateShift,
  onRemoveShift,
}: MonthlyYearlyViewProps) {
  const yearMonths =
    granularity === 'year'
      ? getYearMonthBreakdown(allShifts, summary.periodKey)
      : [];

  return (
    <div className="space-y-6">
      <TotalsSection
        heading={granularity === 'month' ? 'Monthly Totals' : 'Yearly Totals'}
        allTimeTotals={allTimeTotals}
        granularity={granularity}
        periodOptions={periodOptions}
        summary={summary}
        isCurrentPeriod={isCurrentPeriod}
        timeframeTabs={SUMMARY_TABS}
        onChangeGranularity={(next) => {
          if (next === 'month' || next === 'year') {
            onChangeGranularity(next);
          }
        }}
        onSelectPeriod={onSelectPeriod}
        onStepPeriod={onStepPeriod}
        onJumpToCurrentPeriod={onJumpToCurrentPeriod}
      />

      {granularity === 'year' && (
        <section
          aria-labelledby="year-breakdown-heading"
          className="rounded-2xl border border-[#222945] bg-[#11152A] p-5 sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h3
              id="year-breakdown-heading"
              className="font-display text-base font-semibold tracking-tight text-white sm:text-lg"
            >
              {summary.label} Monthly Breakdown
            </h3>
            <span className="text-xs text-slate-400">
              Select a month to inspect its details
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#222945] bg-[#0A0D1C]">
            <table className="w-full min-w-[600px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#222945] bg-[#0E1326] text-xs font-semibold text-slate-300">
                  <th scope="col" className="px-4 py-3">
                    Month
                  </th>
                  <th scope="col" className="px-3 py-3 text-right">
                    Shifts
                  </th>
                  <th scope="col" className="px-3 py-3 text-right">
                    Sales
                  </th>
                  <th scope="col" className="px-3 py-3 text-right">
                    Gross tips
                  </th>
                  <th scope="col" className="px-3 py-3 text-right">
                    Tip-out
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Net tips kept
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2440] text-xs">
                {yearMonths.map((row) => (
                  <tr
                    key={row.monthKey}
                    className={
                      row.shiftCount > 0 ? 'bg-[#11152A]/60' : 'text-slate-500'
                    }
                  >
                    <td className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => onDrillIntoMonth(row.monthKey)}
                        className={`min-h-[36px] cursor-pointer text-left font-medium transition-colors hover:text-[#D4F637] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none ${
                          row.shiftCount > 0 ? 'text-white' : 'text-slate-400'
                        }`}
                      >
                        {row.label}
                      </button>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {row.shiftCount}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {formatCurrency(row.salesCents)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {formatCurrency(row.grossTipsCents)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {formatCurrency(row.tipOutCents)}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-mono font-semibold tabular-nums ${
                        row.netTipsCents < 0
                          ? 'text-rose-300'
                          : row.shiftCount > 0
                            ? 'text-[#D4F637]'
                            : 'text-slate-500'
                      }`}
                    >
                      {formatCurrency(row.netTipsCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <ShiftHistory
        workplaces={workplaces}
        allShifts={allShifts}
        granularity={granularity}
        summary={summary}
        latestShiftPeriodKey={latestShiftPeriodKey}
        onSelectPeriod={onSelectPeriod}
        onUpdateShift={onUpdateShift}
        onRemoveShift={onRemoveShift}
      />
    </div>
  );
}
