import { Check } from 'lucide-react';
import { CLOSEOUT_CHECKLIST } from '../lib/tips';

interface CloseoutChecklistProps {
  checkedIds: string[];
  onToggleItem: (id: string) => void;
}

export function CloseoutChecklist({
  checkedIds,
  onToggleItem,
}: CloseoutChecklistProps) {
  const totalCount = CLOSEOUT_CHECKLIST.length;
  const completedCount = checkedIds.length;
  const allComplete = completedCount === totalCount;
  const progressPercent = Math.round((completedCount / totalCount) * 100);

  return (
    <section
      aria-labelledby="checklist-heading"
      className="rounded-2xl border border-[#222945] bg-[#11152A] p-6"
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="checklist-heading"
          className="font-display text-lg font-semibold tracking-tight text-white"
        >
          Closeout Checklist
        </h2>
        <span
          className={`font-mono text-xs font-medium tabular-nums ${
            allComplete ? 'text-[#D4F637]' : 'text-slate-400'
          }`}
        >
          {completedCount} of {totalCount} complete ({progressPercent}%)
        </span>
      </div>

      <div
        role="progressbar"
        aria-valuenow={completedCount}
        aria-valuemin={0}
        aria-valuemax={totalCount}
        aria-label="Simple closeout progress"
        className="mb-4 h-2 w-full overflow-hidden rounded-full bg-[#1B213B]"
      >
        <div
          className="h-full bg-[#D4F637] transition-all duration-200"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <ul className="space-y-2.5">
        {CLOSEOUT_CHECKLIST.map((item, index) => {
          const isChecked = checkedIds.includes(item.id);
          return (
            <li key={item.id}>
              <label
                className={`group flex min-h-[48px] cursor-pointer items-start gap-3.5 rounded-xl border px-3.5 py-3 transition-colors duration-150 focus-within:ring-2 focus-within:ring-[#D4F637] focus-within:ring-offset-2 focus-within:ring-offset-[#11152A] ${
                  isChecked
                    ? 'border-[#D4F637]/45 bg-[#D4F637]/[0.07]'
                    : 'border-[#222945] bg-[#0A0D1C] hover:border-[#D4F637]/50'
                }`}
              >
                <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => onToggleItem(item.id)}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 items-center justify-center rounded border-2 transition-colors ${
                      isChecked
                        ? 'border-[#D4F637] bg-[#D4F637] text-[#090B17]'
                        : 'border-slate-500 bg-[#11152A] text-transparent group-hover:border-[#D4F637]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </span>
                </span>

                <span className="min-w-0 flex-1">
                  <span
                    className={`block text-sm font-medium leading-snug ${
                      isChecked ? 'text-[#E6FA7A]' : 'text-slate-100'
                    }`}
                  >
                    <span className="mr-1.5 font-mono text-xs text-slate-400 tabular-nums">
                      0{index + 1}.
                    </span>
                    {item.label}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-slate-400">
                    {item.hint}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      {allComplete && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-xl border border-[#D4F637]/40 bg-[#D4F637]/10 px-3.5 py-2.5 text-sm font-medium text-[#E6FA7A]"
        >
          <Check className="h-4 w-4 shrink-0 text-[#D4F637]" aria-hidden="true" />
          <span>Checklist complete — all 4 closeout checks verified.</span>
        </div>
      )}
    </section>
  );
}
