import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  formatCurrency,
  getShiftBreakdown,
  getTodayDateString,
  LOCATION_LIST,
  parseDollarAmountToCents,
  parseLocalDate,
  type LocationCode,
} from '../lib/tips';

interface ShiftFormProps {
  dateInputRef: React.RefObject<HTMLInputElement | null>;
  onAddShift: (shift: {
    location: LocationCode;
    date: string;
    salesCents: number;
    cashCents: number;
    cardCents: number;
  }) => void;
}

export function ShiftForm({ dateInputRef, onAddShift }: ShiftFormProps) {
  const [location, setLocation] = useState<LocationCode>('SW');
  const [date, setDate] = useState<string>(() => getTodayDateString());
  const [salesInput, setSalesInput] = useState<string>('');
  const [cashInput, setCashInput] = useState<string>('');
  const [cardInput, setCardInput] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const liveBreakdown = useMemo(() => {
    const salesParsed = parseDollarAmountToCents(salesInput);
    const cashParsed = parseDollarAmountToCents(cashInput);
    const cardParsed = parseDollarAmountToCents(cardInput);
    return getShiftBreakdown({
      location,
      salesCents: salesParsed.ok ? salesParsed.cents : 0,
      cashCents: cashParsed.ok ? cashParsed.cents : 0,
      cardCents: cardParsed.ok ? cardParsed.cents : 0,
    });
  }, [location, salesInput, cashInput, cardInput]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!parseLocalDate(date)) {
      setError('Choose a valid shift date.');
      dateInputRef.current?.focus();
      return;
    }

    const salesParsed = parseDollarAmountToCents(salesInput);
    if (!salesParsed.ok) {
      setError(`Sales: ${salesParsed.error}`);
      return;
    }

    const cashParsed = parseDollarAmountToCents(cashInput);
    if (!cashParsed.ok) {
      setError(`Cash tips: ${cashParsed.error}`);
      return;
    }

    const cardParsed = parseDollarAmountToCents(cardInput);
    if (!cardParsed.ok) {
      setError(`Credit card tips: ${cardParsed.error}`);
      return;
    }

    if (salesParsed.wasEmpty && cashParsed.wasEmpty && cardParsed.wasEmpty) {
      setError('Enter sales, cash tips, or credit card tips (type 0 if one was zero).');
      return;
    }

    onAddShift({
      location,
      date,
      salesCents: salesParsed.cents,
      cashCents: cashParsed.cents,
      cardCents: cardParsed.cents,
    });

    setSalesInput('');
    setCashInput('');
    setCardInput('');
  };

  return (
    <section
      aria-labelledby="log-shift-heading"
      className="rounded-2xl border border-[#222945] bg-[#11152A] p-6"
    >
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="log-shift-heading"
          className="font-display text-lg font-semibold tracking-tight text-white"
        >
          Log a Shift
        </h2>
        <span
          className={`font-mono text-xs font-medium tabular-nums ${
            liveBreakdown.netTipsCents < 0 ? 'text-rose-300' : 'text-[#D4F637]'
          }`}
        >
          Net tips {formatCurrency(liveBreakdown.netTipsCents)}
        </span>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <fieldset>
          <legend className="mb-1.5 block text-sm font-medium text-slate-300">
            Location
          </legend>
          <div
            role="group"
            aria-label="Location tip-out rate"
            className="grid grid-cols-2 gap-2"
          >
            {LOCATION_LIST.map((rule) => {
              const isSelected = location === rule.code;
              return (
                <button
                  key={rule.code}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setLocation(rule.code);
                    if (error) setError(null);
                  }}
                  className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-2 text-left transition-colors focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none ${
                    isSelected
                      ? 'border-[#D4F637] bg-[#D4F637]/12 text-white'
                      : 'border-[#222945] bg-[#0A0D1C] text-slate-300 hover:border-[#394572] hover:text-white'
                  }`}
                >
                  <span
                    className={`block font-display text-sm font-semibold tracking-wide ${
                      isSelected ? 'text-[#D4F637]' : 'text-slate-200'
                    }`}
                  >
                    {rule.code}
                  </span>
                  <span className="block font-mono text-xs text-slate-400 tabular-nums">
                    {rule.ratePercent}% of sales tip-out
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="shift-date"
              className="mb-1.5 block text-sm font-medium text-slate-300"
            >
              Shift Date
            </label>
            <input
              ref={dateInputRef}
              id="shift-date"
              name="shiftDate"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                if (error) setError(null);
              }}
              required
              className="min-h-[44px] w-full rounded-xl border border-[#262E4D] bg-[#0A0D1C] px-3.5 py-2.5 font-mono text-sm text-slate-100 transition-colors focus-visible:border-[#D4F637] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="shift-sales"
              className="mb-1.5 block text-sm font-medium text-slate-300"
            >
              Sales ($)
            </label>
            <input
              id="shift-sales"
              name="sales"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="e.g. 1000.00"
              value={salesInput}
              onChange={(e) => {
                setSalesInput(e.target.value);
                if (error) setError(null);
              }}
              className="min-h-[44px] w-full rounded-xl border border-[#262E4D] bg-[#0A0D1C] px-3.5 py-2.5 font-mono text-sm text-slate-100 tabular-nums placeholder:text-slate-500 transition-colors focus-visible:border-[#D4F637] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="cash-tips"
              className="mb-1.5 block text-sm font-medium text-slate-300"
            >
              Cash Tips ($)
            </label>
            <input
              id="cash-tips"
              name="cashTips"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="e.g. 40.00"
              value={cashInput}
              onChange={(e) => {
                setCashInput(e.target.value);
                if (error) setError(null);
              }}
              className="min-h-[44px] w-full rounded-xl border border-[#262E4D] bg-[#0A0D1C] px-3.5 py-2.5 font-mono text-sm text-slate-100 tabular-nums placeholder:text-slate-500 transition-colors focus-visible:border-[#D4F637] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="card-tips"
              className="mb-1.5 block text-sm font-medium text-slate-300"
            >
              Credit Card Tips ($)
            </label>
            <input
              id="card-tips"
              name="cardTips"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="e.g. 160.00"
              value={cardInput}
              onChange={(e) => {
                setCardInput(e.target.value);
                if (error) setError(null);
              }}
              className="min-h-[44px] w-full rounded-xl border border-[#262E4D] bg-[#0A0D1C] px-3.5 py-2.5 font-mono text-sm text-slate-100 tabular-nums placeholder:text-slate-500 transition-colors focus-visible:border-[#D4F637] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
            />
          </div>
        </div>

        <div className="rounded-xl border border-[#1E2440] bg-[#0A0D1C] px-3.5 py-2.5 font-mono text-xs tabular-nums">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate-300">
              Combined {formatCurrency(liveBreakdown.grossTipsCents)} − Tip-out{' '}
              {formatCurrency(liveBreakdown.tipOutCents)} ({liveBreakdown.ratePercent}%)
            </span>
            <span
              className={`font-semibold ${
                liveBreakdown.netTipsCents < 0 ? 'text-rose-300' : 'text-[#D4F637]'
              }`}
            >
              = {formatCurrency(liveBreakdown.netTipsCents)} net
            </span>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-3.5 py-2.5 text-sm text-rose-200"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D4F637] px-5 py-2.5 text-sm font-semibold text-[#090B17] whitespace-nowrap transition-colors duration-150 hover:bg-[#E2FA6E] active:bg-[#C2E526] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:ring-offset-2 focus-visible:ring-offset-[#11152A] focus-visible:outline-none"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Add Shift</span>
        </button>
      </form>
    </section>
  );
}
