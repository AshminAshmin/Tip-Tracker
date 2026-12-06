import React, { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  formatRatePercent,
  parseTipOutRatePercent,
  type Workplace,
} from '../lib/tips';

interface ManageWorkplacesProps {
  workplaces: Workplace[];
  selectedWorkplaceId: string;
  nameInputRef?: React.RefObject<HTMLInputElement | null>;
  onSelectWorkplace: (id: string) => void;
  onAddWorkplace: (input: { name: string; ratePercent: number }) => void;
  onUpdateWorkplace: (
    id: string,
    next: { name: string; ratePercent: number },
  ) => void;
  onRemoveWorkplace: (id: string) => void;
}

export function ManageWorkplaces({
  workplaces,
  selectedWorkplaceId,
  nameInputRef,
  onSelectWorkplace,
  onAddWorkplace,
  onUpdateWorkplace,
  onRemoveWorkplace,
}: ManageWorkplacesProps) {
  const [newName, setNewName] = useState<string>('');
  const [newRate, setNewRate] = useState<string>('');
  const [addError, setAddError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState<string>('');
  const [editRate, setEditRate] = useState<string>('');
  const [editError, setEditError] = useState<string | null>(null);

  const handleAddSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAddError(null);

    const trimmedName = newName.trim();
    if (!trimmedName) {
      setAddError('Enter a workplace name.');
      nameInputRef?.current?.focus();
      return;
    }

    const duplicate = workplaces.some(
      (w) => w.name.toLowerCase() === trimmedName.toLowerCase(),
    );
    if (duplicate) {
      setAddError(`"${trimmedName}" already exists.`);
      return;
    }

    const parsedRate = parseTipOutRatePercent(newRate);
    if (!parsedRate.ok) {
      setAddError(parsedRate.error);
      return;
    }

    onAddWorkplace({
      name: trimmedName,
      ratePercent: parsedRate.ratePercent,
    });
    setNewName('');
    setNewRate('');
  };

  const startEditing = (wp: Workplace) => {
    setEditingId(wp.id);
    setEditName(wp.name);
    setEditRate(formatRatePercent(wp.ratePercent));
    setEditError(null);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditError(null);
  };

  const saveEditing = (id: string) => {
    setEditError(null);
    const trimmedName = editName.trim();
    if (!trimmedName) {
      setEditError('Enter a workplace name.');
      return;
    }

    const duplicate = workplaces.some(
      (w) => w.id !== id && w.name.toLowerCase() === trimmedName.toLowerCase(),
    );
    if (duplicate) {
      setEditError(`"${trimmedName}" already exists.`);
      return;
    }

    const parsedRate = parseTipOutRatePercent(editRate);
    if (!parsedRate.ok) {
      setEditError(parsedRate.error);
      return;
    }

    onUpdateWorkplace(id, {
      name: trimmedName,
      ratePercent: parsedRate.ratePercent,
    });
    setEditingId(null);
  };

  return (
    <section
      id="manage-workplaces-section"
      aria-labelledby="manage-workplaces-heading"
      className="rounded-2xl border border-[#222945] bg-[#11152A] p-5 sm:p-6"
    >
      <div className="mb-4">
        <h2
          id="manage-workplaces-heading"
          className="font-display text-lg font-semibold tracking-tight text-white sm:text-xl"
        >
          Manage Workplaces
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-400 sm:text-sm">
          Add or edit workplaces and set each location&apos;s{' '}
          <span className="font-semibold text-slate-200">
            Tip-out (% of sales)
          </span>
          . Updating a rate only affects future shifts—saved historical shifts
          keep the rate recorded when they were logged.
        </p>
      </div>

      <ul className="divide-y divide-[#1E2440] rounded-xl border border-[#222945] bg-[#0A0D1C]">
        {workplaces.map((wp) => {
          const isEditing = editingId === wp.id;
          const isSelected = selectedWorkplaceId === wp.id;

          if (isEditing) {
            return (
              <li key={wp.id} className="p-3.5 sm:p-4">
                <div
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.preventDefault();
                      cancelEditing();
                    } else if (e.key === 'Enter') {
                      e.preventDefault();
                      saveEditing(wp.id);
                    }
                  }}
                  className="space-y-3"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`edit-wp-name-${wp.id}`}
                        className="mb-1 block text-xs font-medium text-slate-300"
                      >
                        Workplace name
                      </label>
                      <input
                        id={`edit-wp-name-${wp.id}`}
                        type="text"
                        value={editName}
                        onChange={(e) => {
                          setEditName(e.target.value);
                          if (editError) setEditError(null);
                        }}
                        className="min-h-[44px] w-full rounded-xl border border-[#262E4D] bg-[#11152A] px-3 py-2 text-sm text-slate-100 focus-visible:border-[#D4F637] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`edit-wp-rate-${wp.id}`}
                        className="mb-1 block text-xs font-medium text-slate-300"
                      >
                        Tip-out (% of sales)
                      </label>
                      <input
                        id={`edit-wp-rate-${wp.id}`}
                        type="text"
                        inputMode="decimal"
                        value={editRate}
                        onChange={(e) => {
                          setEditRate(e.target.value);
                          if (editError) setEditError(null);
                        }}
                        className="min-h-[44px] w-full rounded-xl border border-[#262E4D] bg-[#11152A] px-3 py-2 font-mono text-sm text-slate-100 tabular-nums focus-visible:border-[#D4F637] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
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
                      className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#262E4D] px-3.5 py-2 text-xs font-medium text-slate-300 whitespace-nowrap hover:bg-[#171C36] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Cancel</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => saveEditing(wp.id)}
                      className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#D4F637] px-4 py-2 text-xs font-semibold text-[#090B17] whitespace-nowrap hover:bg-[#E2FA6E] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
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
              key={wp.id}
              className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">
                  <span>{wp.name}</span>
                  {isSelected && (
                    <span className="ml-2 text-xs font-medium text-[#D4F637]">
                      · Selected
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Tip-out (% of sales):{' '}
                  <span className="font-mono font-semibold text-slate-200 tabular-nums">
                    {formatRatePercent(wp.ratePercent)}%
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                {!isSelected && (
                  <button
                    type="button"
                    onClick={() => onSelectWorkplace(wp.id)}
                    className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center rounded-xl border border-[#262E4D] bg-[#11152A] px-3.5 py-2 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors hover:border-[#D4F637]/60 hover:text-white focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                  >
                    Use Workplace
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => startEditing(wp)}
                  aria-label={`Edit ${wp.name}`}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#262E4D] bg-[#11152A] px-3 py-2 text-xs font-medium text-slate-300 whitespace-nowrap transition-colors hover:border-[#D4F637]/60 hover:text-white focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>

                <button
                  type="button"
                  onClick={() => onRemoveWorkplace(wp.id)}
                  disabled={workplaces.length <= 1}
                  aria-label={`Remove ${wp.name}`}
                  title={
                    workplaces.length <= 1
                      ? 'Keep at least one workplace'
                      : `Remove ${wp.name}`
                  }
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#262E4D] bg-[#11152A] text-slate-400 transition-colors hover:border-rose-500/50 hover:bg-rose-950/60 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <form
        onSubmit={handleAddSubmit}
        noValidate
        className="mt-4 border-t border-[#1E2440] pt-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-5">
            <label
              htmlFor="new-workplace-name"
              className="mb-1.5 block text-xs font-medium text-slate-300 sm:text-sm"
            >
              Workplace name
            </label>
            <input
              ref={nameInputRef}
              id="new-workplace-name"
              name="workplaceName"
              type="text"
              autoComplete="off"
              placeholder="e.g., Patio Bar"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                if (addError) setAddError(null);
              }}
              className="min-h-[44px] w-full rounded-xl border border-[#262E4D] bg-[#0A0D1C] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus-visible:border-[#D4F637] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="new-workplace-rate"
              className="mb-1.5 block text-xs font-medium text-slate-300 sm:text-sm"
            >
              Tip-out (% of sales)
            </label>
            <input
              id="new-workplace-rate"
              name="tipOutRatePercent"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="e.g., 5.5"
              value={newRate}
              onChange={(e) => {
                setNewRate(e.target.value);
                if (addError) setAddError(null);
              }}
              className="min-h-[44px] w-full rounded-xl border border-[#262E4D] bg-[#0A0D1C] px-3.5 py-2 font-mono text-sm text-slate-100 tabular-nums placeholder:text-slate-500 transition-colors focus-visible:border-[#D4F637] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D4F637] px-4 py-2 text-sm font-semibold text-[#090B17] whitespace-nowrap transition-colors hover:bg-[#E2FA6E] active:bg-[#C2E526] focus-visible:ring-2 focus-visible:ring-[#D4F637] focus-visible:ring-offset-2 focus-visible:ring-offset-[#11152A] focus-visible:outline-none"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Add Workplace</span>
            </button>
          </div>
        </div>

        {addError && (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-rose-500/40 bg-rose-950/30 px-3.5 py-2.5 text-sm text-rose-200"
          >
            {addError}
          </p>
        )}
      </form>
    </section>
  );
}
