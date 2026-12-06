import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { CloseoutChecklist } from './components/CloseoutChecklist';
import { ManageWorkplaces } from './components/ManageWorkplaces';
import { MonthlyYearlyView } from './components/MonthlyYearlyView';
import { ShiftForm } from './components/ShiftForm';
import { ShiftHistory } from './components/ShiftHistory';
import { TotalsSection } from './components/TotalsSection';
import { WeeklySheet } from './components/WeeklySheet';
import {
  buildShiftEntry,
  createShiftId,
  createWorkplaceId,
  formatRatePercent,
  getPeriodKeyForDate,
  getPeriodOptions,
  getShiftBreakdown,
  getTodayDateString,
  getWeekStartKey,
  loadTrackerState,
  saveTrackerState,
  shiftPeriodKey,
  summarizePeriod,
  type PeriodGranularity,
  type TrackerState,
} from './lib/tips';

type ActiveTab = 'daily' | 'weekly' | 'monthly-yearly';

function resolveInitialPeriodKey(
  shifts: TrackerState['shifts'],
  granularity: PeriodGranularity,
): string {
  const todayStr = getTodayDateString();
  const currentKey = getPeriodKeyForDate(todayStr, granularity);
  if (shifts.length === 0) return currentKey;

  const hasCurrent = shifts.some(
    (s) => getPeriodKeyForDate(s.date, granularity) === currentKey,
  );
  if (hasCurrent) return currentKey;

  const sortedNewest = [...shifts].sort((a, b) => b.date.localeCompare(a.date));
  return getPeriodKeyForDate(sortedNewest[0].date, granularity);
}

export default function App() {
  const [state, setState] = useState<TrackerState>(() => loadTrackerState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('daily');
  const [selectedWorkplaceId, setSelectedWorkplaceId] = useState<string>(
    () => state.workplaces[0]?.id ?? '',
  );
  const [salesInput, setSalesInput] = useState<string>('');
  const [cashInput, setCashInput] = useState<string>('');
  const [cardInput, setCardInput] = useState<string>('');
  const [selectedWeekKey, setSelectedWeekKey] = useState<string>(() =>
    resolveInitialPeriodKey(state.shifts, 'week'),
  );
  const [summaryGranularity, setSummaryGranularity] = useState<'month' | 'year'>(
    'month',
  );
  const [summaryPeriodKey, setSummaryPeriodKey] = useState<string>(() =>
    resolveInitialPeriodKey(state.shifts, 'month'),
  );
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getTodayDateString(),
  );
  const [historyFilterDate, setHistoryFilterDate] = useState<string | null>(
    null,
  );
  const [resetCount, setResetCount] = useState<number>(0);
  const dateInputRef = useRef<HTMLInputElement | null>(null);
  const salesInputRef = useRef<HTMLInputElement | null>(null);
  const workplaceNameInputRef = useRef<HTMLInputElement | null>(null);

  const activeWorkplace = useMemo(
    () =>
      state.workplaces.find((w) => w.id === selectedWorkplaceId) ??
      state.workplaces[0],
    [state.workplaces, selectedWorkplaceId],
  );

  const todayStr = getTodayDateString();
  const currentWeekKey = getWeekStartKey(todayStr);
  const currentSummaryPeriodKey = getPeriodKeyForDate(
    todayStr,
    summaryGranularity,
  );

  const weekOptions = useMemo(
    () => getPeriodOptions(state.shifts, 'week', selectedWeekKey, todayStr),
    [state.shifts, selectedWeekKey, todayStr],
  );

  const weeklySummary = useMemo(
    () => summarizePeriod(state.shifts, 'week', selectedWeekKey, todayStr),
    [state.shifts, selectedWeekKey, todayStr],
  );

  const summaryOptions = useMemo(
    () =>
      getPeriodOptions(
        state.shifts,
        summaryGranularity,
        summaryPeriodKey,
        todayStr,
      ),
    [state.shifts, summaryGranularity, summaryPeriodKey, todayStr],
  );

  const monthlyYearlySummary = useMemo(
    () =>
      summarizePeriod(
        state.shifts,
        summaryGranularity,
        summaryPeriodKey,
        todayStr,
      ),
    [state.shifts, summaryGranularity, summaryPeriodKey, todayStr],
  );

  const allTimeTotals = useMemo(() => {
    let salesCents = 0;
    let grossTipsCents = 0;
    let tipOutCents = 0;
    let netTipsCents = 0;
    for (const shift of state.shifts) {
      const breakdown = getShiftBreakdown(shift);
      salesCents += shift.salesCents;
      grossTipsCents += breakdown.grossTipsCents;
      tipOutCents += breakdown.tipOutCents;
      netTipsCents += breakdown.netTipsCents;
    }
    return {
      shiftCount: state.shifts.length,
      salesCents,
      grossTipsCents,
      tipOutCents,
      netTipsCents,
    };
  }, [state.shifts]);

  const latestWeekKey = useMemo(() => {
    if (state.shifts.length === 0) return null;
    const sortedNewest = [...state.shifts].sort((a, b) =>
      b.date.localeCompare(a.date),
    );
    return getWeekStartKey(sortedNewest[0].date);
  }, [state.shifts]);

  const latestSummaryPeriodKey = useMemo(() => {
    if (state.shifts.length === 0) return null;
    const sortedNewest = [...state.shifts].sort((a, b) =>
      b.date.localeCompare(a.date),
    );
    return getPeriodKeyForDate(sortedNewest[0].date, summaryGranularity);
  }, [state.shifts, summaryGranularity]);

  useEffect(() => {
    saveTrackerState(state);
  }, [state]);

  const hasAnyData =
    state.shifts.length > 0 ||
    state.checkedIds.length > 0 ||
    salesInput !== '' ||
    cashInput !== '' ||
    cardInput !== '';

  const handleSelectWeek = (nextWeekKey: string) => {
    setSelectedWeekKey(nextWeekKey);
    setHistoryFilterDate(null);
  };

  const handleEnterTodaysTips = () => {
    const freshToday = getTodayDateString();
    setActiveTab('daily');
    setSelectedDate(freshToday);
    setSelectedWeekKey(getWeekStartKey(freshToday));
    requestAnimationFrame(() => {
      salesInputRef.current?.focus();
    });
  };

  const handleJumpToManageWorkplaces = () => {
    document
      .getElementById('manage-workplaces-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    requestAnimationFrame(() => {
      workplaceNameInputRef.current?.focus();
    });
  };

  const handleAddWorkplace = (input: { name: string; ratePercent: number }) => {
    const created = {
      id: createWorkplaceId(),
      name: input.name,
      ratePercent: input.ratePercent,
    };
    setState((prev) => ({
      ...prev,
      workplaces: [...prev.workplaces, created],
    }));
    setSelectedWorkplaceId(created.id);
  };

  const handleUpdateWorkplace = (
    id: string,
    next: { name: string; ratePercent: number },
  ) => {
    setState((prev) => ({
      ...prev,
      workplaces: prev.workplaces.map((w) =>
        w.id === id ? { ...w, name: next.name, ratePercent: next.ratePercent } : w,
      ),
    }));
  };

  const handleRemoveWorkplace = (id: string) => {
    setState((prev) => {
      if (prev.workplaces.length <= 1) return prev;
      const nextWorkplaces = prev.workplaces.filter((w) => w.id !== id);
      if (selectedWorkplaceId === id && nextWorkplaces[0]) {
        setSelectedWorkplaceId(nextWorkplaces[0].id);
      }
      return {
        ...prev,
        workplaces: nextWorkplaces,
      };
    });
  };

  const handleChangeSummaryGranularity = (next: 'month' | 'year') => {
    if (next === summaryGranularity) return;
    let nextKey =
      next === 'year'
        ? summaryPeriodKey.slice(0, 4)
        : getPeriodKeyForDate(todayStr, 'month');

    if (next === 'month') {
      const matchingInYear = state.shifts
        .filter((s) => s.date.startsWith(summaryPeriodKey))
        .sort((a, b) => b.date.localeCompare(a.date));
      if (matchingInYear.length > 0) {
        nextKey = getPeriodKeyForDate(matchingInYear[0].date, 'month');
      } else if (!todayStr.startsWith(summaryPeriodKey)) {
        nextKey = `${summaryPeriodKey}-01`;
      }
    }

    setSummaryGranularity(next);
    setSummaryPeriodKey(nextKey);
  };

  const handleDrillIntoMonth = (monthKey: string) => {
    setSummaryGranularity('month');
    setSummaryPeriodKey(monthKey);
  };

  const handleUpsertDayShift = (input: {
    date: string;
    existingId?: string;
    workplaceId: string;
    workplaceName: string;
    tipOutRatePercent: number;
    salesCents: number;
    cashCents: number;
    cardCents: number;
  }) => {
    const isAllZero =
      input.salesCents === 0 && input.cashCents === 0 && input.cardCents === 0;

    if (isAllZero) {
      if (input.existingId) {
        setState((prev) => ({
          ...prev,
          shifts: prev.shifts.filter((s) => s.id !== input.existingId),
        }));
      }
      return;
    }

    if (input.existingId) {
      const updated = buildShiftEntry(input.existingId, input);
      setState((prev) => ({
        ...prev,
        shifts: prev.shifts.map((s) => (s.id === input.existingId ? updated : s)),
      }));
    } else {
      const created = buildShiftEntry(createShiftId(), input);
      setState((prev) => ({
        ...prev,
        shifts: [created, ...prev.shifts],
      }));
    }

    setSelectedDate(input.date);
    setSelectedWeekKey(getWeekStartKey(input.date));
  };

  const handleAddShift = (entry: {
    workplaceId: string;
    workplaceName: string;
    tipOutRatePercent: number;
    date: string;
    salesCents: number;
    cashCents: number;
    cardCents: number;
  }) => {
    const newShift = buildShiftEntry(createShiftId(), entry);

    setState((prev) => ({
      ...prev,
      shifts: [newShift, ...prev.shifts],
    }));
    setSelectedWorkplaceId(entry.workplaceId);
    setSelectedDate(entry.date);
    setSalesInput('');
    setCashInput('');
    setCardInput('');
    setSelectedWeekKey(getWeekStartKey(entry.date));
    setSummaryPeriodKey(getPeriodKeyForDate(entry.date, summaryGranularity));
    setHistoryFilterDate(null);
  };

  const handleUpdateShift = (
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
  ) => {
    const updatedShift = buildShiftEntry(id, next);
    setState((prev) => ({
      ...prev,
      shifts: prev.shifts.map((shift) =>
        shift.id === id ? updatedShift : shift,
      ),
    }));
    setSelectedDate(next.date);
    setSelectedWeekKey(getWeekStartKey(next.date));
    setSummaryPeriodKey(getPeriodKeyForDate(next.date, summaryGranularity));
  };

  const handleRemoveShift = (id: string) => {
    setState((prev) => ({
      ...prev,
      shifts: prev.shifts.filter((shift) => shift.id !== id),
    }));
  };

  const handleToggleChecklistItem = (id: string) => {
    setState((prev) => {
      const exists = prev.checkedIds.includes(id);
      const checkedIds = exists
        ? prev.checkedIds.filter((item) => item !== id)
        : [...prev.checkedIds, id];
      return { ...prev, checkedIds };
    });
  };

  const handleStartOver = () => {
    const freshToday = getTodayDateString();
    setState((prev) => ({
      ...prev,
      shifts: [],
      checkedIds: [],
    }));
    setSelectedWorkplaceId(state.workplaces[0]?.id ?? '');
    setSelectedDate(freshToday);
    setSalesInput('');
    setCashInput('');
    setCardInput('');
    setSelectedWeekKey(getWeekStartKey(freshToday));
    setSummaryPeriodKey(getPeriodKeyForDate(freshToday, summaryGranularity));
    setHistoryFilterDate(null);
    setResetCount((c) => c + 1);
    requestAnimationFrame(() => {
      dateInputRef.current?.focus();
    });
  };

  const handleFocusHistoryForDate = (dateStr: string) => {
    setHistoryFilterDate(dateStr);
    document
      .getElementById('shift-history-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen text-slate-100">
      <header className="border-b border-[#1E2440] bg-[#0B0E1D]/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:gap-6 sm:px-6 lg:px-8">
          <h1 className="font-display text-lg font-bold tracking-tight text-white min-[400px]:text-xl sm:text-2xl">
            Tips / Gratuities Tracker
          </h1>

          <button
            type="button"
            onClick={handleStartOver}
            disabled={!hasAnyData}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-[#262E4D] bg-[#12162B] px-3.5 py-2 text-sm font-medium text-slate-200 whitespace-nowrap transition-colors hover:border-[#D4F637]/60 hover:bg-[#181E38] hover:text-white disabled:cursor-not-allowed disabled:opacity-45 sm:px-4 focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0E1D] focus-visible:outline-none"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Start Over</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <section
          aria-labelledby="instructions-heading"
          className="rounded-2xl border border-[#222945] bg-[#11152A] px-6 py-5"
        >
          <h2 id="instructions-heading" className="sr-only">
            Short instructions
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-200 sm:text-base">
            Track your tips across Daily, Weekly, and Monthly &amp; Yearly views.
            Customize your workplaces and Tip-out (% of sales) rates below, log
            shifts on the Daily tab, review Monday–Sunday breakdowns on Weekly,
            or inspect past months and years on Monthly &amp; Yearly.
          </p>
          <p className="mt-2 max-w-3xl text-xs font-medium leading-relaxed text-[#D4F637] sm:text-sm">
            Workplaces, shift history, and checklist progress stay saved in this
            browser on this device — no sign-in required.
          </p>
        </section>

        <nav aria-label="Tracker views">
          <div
            role="tablist"
            aria-label="Tracker sheets"
            className="inline-flex flex-wrap gap-1.5 rounded-xl border border-[#222945] bg-[#11152A] p-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'daily'}
              onClick={() => setActiveTab('daily')}
              className={`min-h-[44px] shrink-0 cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none ${
                activeTab === 'daily'
                  ? 'bg-[#D4F637] text-[#090B17]'
                  : 'text-slate-300 hover:bg-[#1A203D] hover:text-white'
              }`}
            >
              Daily
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'weekly'}
              onClick={() => setActiveTab('weekly')}
              className={`min-h-[44px] shrink-0 cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none ${
                activeTab === 'weekly'
                  ? 'bg-[#D4F637] text-[#090B17]'
                  : 'text-slate-300 hover:bg-[#1A203D] hover:text-white'
              }`}
            >
              Weekly
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'monthly-yearly'}
              onClick={() => setActiveTab('monthly-yearly')}
              className={`min-h-[44px] shrink-0 cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none ${
                activeTab === 'monthly-yearly'
                  ? 'bg-[#D4F637] text-[#090B17]'
                  : 'text-slate-300 hover:bg-[#1A203D] hover:text-white'
              }`}
            >
              Monthly &amp; Yearly
            </button>
          </div>
        </nav>

        {activeTab === 'daily' && (
          <div className="space-y-6">
            {/* Workplace Quick Bar */}
            <section
              aria-label="Selected workplace and quick entry"
              className="flex flex-col gap-4 rounded-2xl border border-[#222945] bg-[#11152A] px-5 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6"
            >
              <div>
                <span className="block text-xs font-medium text-slate-400">
                  Selected workplace
                </span>
                <span className="mt-0.5 block font-display text-base font-bold text-white">
                  {activeWorkplace
                    ? `${activeWorkplace.name} · ${formatRatePercent(activeWorkplace.ratePercent)}% tip-out`
                    : 'No workplace selected'}
                </span>
              </div>

              <div
                role="group"
                aria-label="Quick workplace switch"
                className="flex flex-wrap items-center gap-2"
              >
                {state.workplaces.map((wp) => {
                  const isActive = activeWorkplace?.id === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSelectedWorkplaceId(wp.id)}
                      className={`min-h-[44px] min-w-[64px] shrink-0 cursor-pointer rounded-xl border px-4 py-2 font-display text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none ${
                        isActive
                          ? 'border-[#D4F637] bg-[#D4F637] text-[#090B17]'
                          : 'border-[#262E4D] bg-[#0A0D1C] text-slate-300 hover:border-[#D4F637]/60 hover:text-white'
                      }`}
                    >
                      {wp.name}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleJumpToManageWorkplaces}
                  className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#262E4D] bg-[#0A0D1C] px-4 py-2.5 text-sm font-medium text-slate-200 whitespace-nowrap transition-colors hover:border-[#D4F637]/60 hover:text-white focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                >
                  Manage Workplaces
                </button>
                <button
                  type="button"
                  onClick={handleEnterTodaysTips}
                  className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#D4F637] px-5 py-2.5 text-sm font-semibold text-[#090B17] whitespace-nowrap transition-colors hover:bg-[#E2FA6E] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:ring-offset-2 focus-visible:ring-offset-[#11152A] focus-visible:outline-none"
                >
                  Enter Today&apos;s Tips
                </button>
              </div>
            </section>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-7">
                <ShiftForm
                  key={`form-${resetCount}`}
                  dateInputRef={dateInputRef}
                  salesInputRef={salesInputRef}
                  workplaces={state.workplaces}
                  workplaceId={activeWorkplace?.id ?? ''}
                  onWorkplaceChange={setSelectedWorkplaceId}
                  date={selectedDate}
                  onDateChange={setSelectedDate}
                  salesInput={salesInput}
                  onSalesChange={setSalesInput}
                  cashInput={cashInput}
                  onCashChange={setCashInput}
                  cardInput={cardInput}
                  onCardChange={setCardInput}
                  onAddShift={handleAddShift}
                />
              </div>

              <div className="lg:col-span-5">
                <CloseoutChecklist
                  checkedIds={state.checkedIds}
                  onToggleItem={handleToggleChecklistItem}
                />
              </div>
            </div>

            <ManageWorkplaces
              workplaces={state.workplaces}
              selectedWorkplaceId={activeWorkplace?.id ?? ''}
              nameInputRef={workplaceNameInputRef}
              onSelectWorkplace={setSelectedWorkplaceId}
              onAddWorkplace={handleAddWorkplace}
              onUpdateWorkplace={handleUpdateWorkplace}
              onRemoveWorkplace={handleRemoveWorkplace}
            />

            <ShiftHistory
              heading="Selected Day's Saved Entries"
              workplaces={state.workplaces}
              allShifts={state.shifts}
              granularity="week"
              summary={weeklySummary}
              latestShiftPeriodKey={latestWeekKey}
              filterDate={selectedDate}
              selectedDayOnly
              onSelectPeriod={handleSelectWeek}
              onSelectDate={(dateStr) => {
                setSelectedDate(dateStr);
                setSelectedWeekKey(getWeekStartKey(dateStr));
              }}
              onUpdateShift={handleUpdateShift}
              onRemoveShift={handleRemoveShift}
            />
          </div>
        )}

        {activeTab === 'weekly' && (
          <div className="space-y-6">
            <section
              aria-labelledby="totals-heading"
              className="space-y-6 rounded-2xl border border-[#222945] bg-[#11152A] p-5 sm:p-6"
            >
              <TotalsSection
                heading="Weekly Totals"
                allTimeTotals={allTimeTotals}
                granularity="week"
                periodOptions={weekOptions}
                summary={weeklySummary}
                isCurrentPeriod={selectedWeekKey === currentWeekKey}
                embedded
                onSelectPeriod={handleSelectWeek}
                onStepPeriod={(delta) =>
                  handleSelectWeek(shiftPeriodKey(selectedWeekKey, 'week', delta))
                }
                onJumpToCurrentPeriod={() => handleSelectWeek(currentWeekKey)}
              />

              <WeeklySheet
                key={`sheet-${resetCount}`}
                weekKey={selectedWeekKey}
                workplaces={state.workplaces}
                defaultWorkplaceId={activeWorkplace?.id ?? ''}
                allShifts={state.shifts}
                embedded
                onChangeWeek={handleSelectWeek}
                onUpsertDayShift={handleUpsertDayShift}
                onFocusHistoryForDate={handleFocusHistoryForDate}
              />
            </section>

            <ShiftHistory
              workplaces={state.workplaces}
              allShifts={state.shifts}
              granularity="week"
              summary={weeklySummary}
              latestShiftPeriodKey={latestWeekKey}
              filterDate={historyFilterDate}
              onClearDateFilter={() => setHistoryFilterDate(null)}
              onSelectPeriod={handleSelectWeek}
              onUpdateShift={handleUpdateShift}
              onRemoveShift={handleRemoveShift}
            />
          </div>
        )}

        {activeTab === 'monthly-yearly' && (
          <MonthlyYearlyView
            workplaces={state.workplaces}
            allShifts={state.shifts}
            allTimeTotals={allTimeTotals}
            granularity={summaryGranularity}
            periodOptions={summaryOptions}
            summary={monthlyYearlySummary}
            isCurrentPeriod={summaryPeriodKey === currentSummaryPeriodKey}
            latestShiftPeriodKey={latestSummaryPeriodKey}
            onChangeGranularity={handleChangeSummaryGranularity}
            onSelectPeriod={setSummaryPeriodKey}
            onStepPeriod={(delta) =>
              setSummaryPeriodKey((prev) =>
                shiftPeriodKey(prev, summaryGranularity, delta),
              )
            }
            onJumpToCurrentPeriod={() =>
              setSummaryPeriodKey(currentSummaryPeriodKey)
            }
            onDrillIntoMonth={handleDrillIntoMonth}
            onUpdateShift={handleUpdateShift}
            onRemoveShift={handleRemoveShift}
          />
        )}
      </main>
    </div>
  );
}
