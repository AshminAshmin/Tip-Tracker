import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { CloseoutChecklist } from './components/CloseoutChecklist';
import { ShiftForm } from './components/ShiftForm';
import { WeeklyDisplay } from './components/WeeklyDisplay';
import {
  clearTrackerState,
  createShiftId,
  getWeekStartKey,
  groupShiftsByWeek,
  loadTrackerState,
  saveTrackerState,
  type LocationCode,
  type TrackerState,
} from './lib/tips';

export default function App() {
  const [state, setState] = useState<TrackerState>(() => loadTrackerState());
  const [selectedWeekKey, setSelectedWeekKey] = useState<string | null>(null);
  const [resetCount, setResetCount] = useState<number>(0);
  const dateInputRef = useRef<HTMLInputElement | null>(null);

  const weeks = useMemo(() => groupShiftsByWeek(state.shifts), [state.shifts]);

  useEffect(() => {
    saveTrackerState(state);
  }, [state]);

  const hasAnyData = state.shifts.length > 0 || state.checkedIds.length > 0;

  const handleAddShift = (entry: {
    location: LocationCode;
    date: string;
    salesCents: number;
    cashCents: number;
    cardCents: number;
  }) => {
    const newShift = {
      id: createShiftId(),
      location: entry.location,
      date: entry.date,
      salesCents: entry.salesCents,
      cashCents: entry.cashCents,
      cardCents: entry.cardCents,
    };

    setState((prev) => ({
      ...prev,
      shifts: [newShift, ...prev.shifts],
    }));
    setSelectedWeekKey(getWeekStartKey(entry.date));
  };

  const handleUpdateShift = (
    id: string,
    next: {
      location: LocationCode;
      date: string;
      salesCents: number;
      cashCents: number;
      cardCents: number;
    },
  ) => {
    setState((prev) => ({
      ...prev,
      shifts: prev.shifts.map((shift) =>
        shift.id === id ? { ...shift, ...next } : shift,
      ),
    }));
    setSelectedWeekKey(getWeekStartKey(next.date));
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
    setState({ shifts: [], checkedIds: [] });
    setSelectedWeekKey(null);
    setResetCount((c) => c + 1);
    clearTrackerState();
    requestAnimationFrame(() => {
      dateInputRef.current?.focus();
    });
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

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <section
          aria-labelledby="instructions-heading"
          className="mb-6 rounded-2xl border border-[#222945] bg-[#11152A] px-6 py-5"
        >
          <h2 id="instructions-heading" className="sr-only">
            Short instructions
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-200 sm:text-base">
            Track your tips and see how much you earn each week. To get started,
            choose your location (SW 5.5% or MD 6.5%), then enter your shift date,
            sales, cash tips, and credit card tips. The app calculates tip-out
            from sales, deducts it from your combined tips, and shows your net
            take-home week.
          </p>
          <p className="mt-2 max-w-3xl text-xs font-medium leading-relaxed text-[#D4F637] sm:text-sm">
            Your shifts and progress stay saved on this device — no sign-in required.
          </p>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="space-y-6 lg:col-span-5">
            <ShiftForm
              key={resetCount}
              dateInputRef={dateInputRef}
              onAddShift={handleAddShift}
            />
            <CloseoutChecklist
              checkedIds={state.checkedIds}
              onToggleItem={handleToggleChecklistItem}
            />
          </div>

          <div className="lg:col-span-7">
            <WeeklyDisplay
              weeks={weeks}
              selectedWeekKey={selectedWeekKey}
              onSelectWeek={setSelectedWeekKey}
              onUpdateShift={handleUpdateShift}
              onRemoveShift={handleRemoveShift}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
