export type LocationCode = 'SW' | 'MD';

export interface LocationRule {
  code: LocationCode;
  label: string;
  ratePercent: number;
  rateBps: number; // Basis points out of 10,000 for exact integer-cent math
}

export const LOCATION_RULES: Record<LocationCode, LocationRule> = {
  SW: {
    code: 'SW',
    label: 'SW (5.5% tip-out)',
    ratePercent: 5.5,
    rateBps: 550,
  },
  MD: {
    code: 'MD',
    label: 'MD (6.5% tip-out)',
    ratePercent: 6.5,
    rateBps: 650,
  },
};

export const LOCATION_LIST: LocationRule[] = [LOCATION_RULES.SW, LOCATION_RULES.MD];

export interface ShiftEntry {
  id: string;
  location: LocationCode;
  date: string; // YYYY-MM-DD
  salesCents: number;
  cashCents: number;
  cardCents: number;
  tipOutCents: number;
  netTipsCents: number;
}

export interface ShiftBreakdown {
  grossTipsCents: number;
  tipOutCents: number;
  netTipsCents: number;
  ratePercent: number;
}

export interface ChecklistItem {
  id: string;
  label: string;
  hint: string;
}

export interface TrackerState {
  shifts: ShiftEntry[];
  checkedIds: string[];
}

export type PeriodGranularity = 'week' | 'month' | 'year';

export interface PeriodOption {
  key: string;
  label: string;
  rangeLabel: string;
  relativeTag?: string;
  shiftCount: number;
}

export interface PeriodSummary {
  granularity: PeriodGranularity;
  periodKey: string;
  label: string;
  rangeLabel: string;
  relativeTag?: string;
  shifts: ShiftEntry[];
  salesCents: number;
  cashCents: number;
  cardCents: number;
  grossTipsCents: number;
  tipOutCents: number;
  netTipsCents: number;
}

export interface WeekSummary {
  weekKey: string; // Monday YYYY-MM-DD
  label: string;
  shifts: ShiftEntry[];
  salesCents: number;
  cashCents: number;
  cardCents: number;
  grossTipsCents: number;
  tipOutCents: number;
  netTipsCents: number;
}

export const CLOSEOUT_CHECKLIST: ChecklistItem[] = [
  {
    id: 'enter-shifts',
    label: 'Enter location, shift date, sales, cash tips, and card tips',
    hint: 'Pick SW (5.5%) or MD (6.5%) so the right tip-out rate applies.',
  },
  {
    id: 'count-cash',
    label: 'Count physical cash jar and match cash entry',
    hint: 'Spot missing bills or miscounted change right away.',
  },
  {
    id: 'match-card',
    label: 'Cross-check credit card tips and sales against POS slip',
    hint: 'Verify total sales because tip-out is calculated from sales.',
  },
  {
    id: 'confirm-week',
    label: 'Verify net take-home tips after tip-out for the period',
    hint: 'Confirm combined tips minus tip-out equals your take-home total.',
  },
];

const STORAGE_KEY = 'tips_gratuities_tracker_v1';

export function calculateTipOutCents(
  salesCents: number,
  location: LocationCode,
): number {
  const { rateBps } = LOCATION_RULES[location];
  return Math.round((salesCents * rateBps) / 10_000);
}

export function getShiftBreakdown(
  shift: Pick<ShiftEntry, 'location' | 'salesCents' | 'cashCents' | 'cardCents'>,
): ShiftBreakdown {
  const grossTipsCents = shift.cashCents + shift.cardCents;
  const tipOutCents = calculateTipOutCents(shift.salesCents, shift.location);
  const netTipsCents = grossTipsCents - tipOutCents;
  return {
    grossTipsCents,
    tipOutCents,
    netTipsCents,
    ratePercent: LOCATION_RULES[shift.location].ratePercent,
  };
}

export function buildShiftEntry(
  id: string,
  input: {
    location: LocationCode;
    date: string;
    salesCents: number;
    cashCents: number;
    cardCents: number;
  },
): ShiftEntry {
  const breakdown = getShiftBreakdown(input);
  return {
    id,
    location: input.location,
    date: input.date,
    salesCents: input.salesCents,
    cashCents: input.cashCents,
    cardCents: input.cardCents,
    tipOutCents: breakdown.tipOutCents,
    netTipsCents: breakdown.netTipsCents,
  };
}

export function getTodayDateString(): string {
  const now = new Date();
  return toDateString(now);
}

export function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(year, month - 1, day);
  if (
    dt.getFullYear() !== year ||
    dt.getMonth() !== month - 1 ||
    dt.getDate() !== day
  ) {
    return null;
  }
  return dt;
}

export function getWeekStartKey(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  if (!dt) return dateStr;
  // Monday as start of week (0 = Sun -> shift back 6 days; 1 = Mon -> 0 days)
  const dayOfWeek = dt.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + diffToMonday);
  return toDateString(monday);
}

export function getWeekDates(weekKey: string): string[] {
  const monday = parseLocalDate(weekKey);
  if (!monday) return [];
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const dt = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + i,
    );
    dates.push(toDateString(dt));
  }
  return dates;
}

export function getMonthKey(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  if (!dt) return dateStr;
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getYearKey(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  if (!dt) return dateStr;
  return String(dt.getFullYear());
}

export function getPeriodKeyForDate(
  dateStr: string,
  granularity: PeriodGranularity,
): string {
  if (granularity === 'week') return getWeekStartKey(dateStr);
  if (granularity === 'month') return getMonthKey(dateStr);
  return getYearKey(dateStr);
}

export function shiftPeriodKey(
  periodKey: string,
  granularity: PeriodGranularity,
  delta: number,
): string {
  if (granularity === 'week') {
    const monday = parseLocalDate(periodKey);
    if (!monday) return periodKey;
    const shifted = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + delta * 7,
    );
    return toDateString(shifted);
  }

  if (granularity === 'month') {
    const match = /^(\d{4})-(\d{2})$/.exec(periodKey);
    if (!match) return periodKey;
    const year = Number(match[1]);
    const monthIndex = Number(match[2]) - 1;
    const dt = new Date(year, monthIndex + delta, 1);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
  }

  const yearNum = Number(periodKey);
  if (!Number.isInteger(yearNum)) return periodKey;
  return String(yearNum + delta);
}

export function formatWeekRange(weekKey: string): string {
  const monday = parseLocalDate(weekKey);
  if (!monday) return weekKey;
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);

  const sameYear = monday.getFullYear() === sunday.getFullYear();
  const sameMonth = sameYear && monday.getMonth() === sunday.getMonth();

  if (sameMonth) {
    const startMonthDay = monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const endDay = sunday.getDate();
    return `${startMonthDay} – ${endDay}, ${sunday.getFullYear()}`;
  }

  if (sameYear) {
    const start = monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const end = sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${start} – ${end}, ${sunday.getFullYear()}`;
  }

  const startFull = monday.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const endFull = sunday.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `${startFull} – ${endFull}`;
}

export function formatPeriodDisplay(
  periodKey: string,
  granularity: PeriodGranularity,
): { label: string; rangeLabel: string } {
  if (granularity === 'week') {
    const monday = parseLocalDate(periodKey);
    if (!monday) return { label: periodKey, rangeLabel: periodKey };
    const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
    const startWithDay = monday.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: monday.getFullYear() !== sunday.getFullYear() ? 'numeric' : undefined,
    });
    const endWithDay = sunday.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    return {
      label: formatWeekRange(periodKey),
      rangeLabel: `${startWithDay} – ${endWithDay}`,
    };
  }

  if (granularity === 'month') {
    const match = /^(\d{4})-(\d{2})$/.exec(periodKey);
    if (!match) return { label: periodKey, rangeLabel: periodKey };
    const year = Number(match[1]);
    const monthIndex = Number(match[2]) - 1;
    const start = new Date(year, monthIndex, 1);
    const end = new Date(year, monthIndex + 1, 0);
    const label = start.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
    const startShort = start.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    const endShort = end.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    return {
      label,
      rangeLabel: `${startShort} – ${endShort}`,
    };
  }

  const yearNum = Number(periodKey);
  if (!Number.isInteger(yearNum)) return { label: periodKey, rangeLabel: periodKey };
  return {
    label: periodKey,
    rangeLabel: `Jan 1 – Dec 31, ${periodKey}`,
  };
}

export function getRelativePeriodTag(
  periodKey: string,
  granularity: PeriodGranularity,
  referenceDateStr: string = getTodayDateString(),
): string | undefined {
  const currentKey = getPeriodKeyForDate(referenceDateStr, granularity);
  if (periodKey === currentKey) {
    if (granularity === 'week') return 'This week';
    if (granularity === 'month') return 'This month';
    return 'This year';
  }
  const lastKey = shiftPeriodKey(currentKey, granularity, -1);
  if (periodKey === lastKey) {
    if (granularity === 'week') return 'Last week';
    if (granularity === 'month') return 'Last month';
    return 'Last year';
  }
  return undefined;
}

export function getPeriodOptions(
  shifts: ShiftEntry[],
  granularity: PeriodGranularity,
  selectedPeriodKey?: string | null,
  referenceDateStr: string = getTodayDateString(),
): PeriodOption[] {
  const currentKey = getPeriodKeyForDate(referenceDateStr, granularity);
  const counts = new Map<string, number>();

  for (const shift of shifts) {
    const key = getPeriodKeyForDate(shift.date, granularity);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const keySet = new Set<string>(counts.keys());
  const windowDepth = granularity === 'week' ? 12 : granularity === 'month' ? 12 : 3;
  for (let i = 0; i < windowDepth; i++) {
    keySet.add(shiftPeriodKey(currentKey, granularity, -i));
  }

  if (selectedPeriodKey) {
    keySet.add(selectedPeriodKey);
  }

  const sortedKeys = Array.from(keySet).sort((a, b) => b.localeCompare(a));

  return sortedKeys.map((key) => {
    const { label, rangeLabel } = formatPeriodDisplay(key, granularity);
    return {
      key,
      label,
      rangeLabel,
      relativeTag: getRelativePeriodTag(key, granularity, referenceDateStr),
      shiftCount: counts.get(key) ?? 0,
    };
  });
}

export function summarizePeriod(
  shifts: ShiftEntry[],
  granularity: PeriodGranularity,
  periodKey: string,
  referenceDateStr: string = getTodayDateString(),
): PeriodSummary {
  const matching = shifts
    .filter((shift) => getPeriodKeyForDate(shift.date, granularity) === periodKey)
    .sort((a, b) => b.date.localeCompare(a.date));

  let salesCents = 0;
  let cashCents = 0;
  let cardCents = 0;
  let grossTipsCents = 0;
  let tipOutCents = 0;
  let netTipsCents = 0;

  for (const item of matching) {
    const breakdown = getShiftBreakdown(item);
    salesCents += item.salesCents;
    cashCents += item.cashCents;
    cardCents += item.cardCents;
    grossTipsCents += breakdown.grossTipsCents;
    tipOutCents += breakdown.tipOutCents;
    netTipsCents += breakdown.netTipsCents;
  }

  const { label, rangeLabel } = formatPeriodDisplay(periodKey, granularity);

  return {
    granularity,
    periodKey,
    label,
    rangeLabel,
    relativeTag: getRelativePeriodTag(periodKey, granularity, referenceDateStr),
    shifts: matching,
    salesCents,
    cashCents,
    cardCents,
    grossTipsCents,
    tipOutCents,
    netTipsCents,
  };
}

export interface YearMonthRow {
  monthKey: string; // YYYY-MM
  label: string;
  shiftCount: number;
  salesCents: number;
  grossTipsCents: number;
  tipOutCents: number;
  netTipsCents: number;
}

export function getYearMonthBreakdown(
  shifts: ShiftEntry[],
  yearKey: string,
): YearMonthRow[] {
  const yearNum = Number(yearKey);
  if (!Number.isInteger(yearNum)) return [];

  const rows: YearMonthRow[] = [];
  for (let m = 1; m <= 12; m++) {
    const monthKey = `${yearKey}-${String(m).padStart(2, '0')}`;
    const matching = shifts.filter((s) => getMonthKey(s.date) === monthKey);
    let salesCents = 0;
    let grossTipsCents = 0;
    let tipOutCents = 0;
    let netTipsCents = 0;

    for (const item of matching) {
      const breakdown = getShiftBreakdown(item);
      salesCents += item.salesCents;
      grossTipsCents += breakdown.grossTipsCents;
      tipOutCents += breakdown.tipOutCents;
      netTipsCents += breakdown.netTipsCents;
    }

    const label = new Date(yearNum, m - 1, 1).toLocaleDateString('en-US', {
      month: 'long',
    });

    rows.push({
      monthKey,
      label,
      shiftCount: matching.length,
      salesCents,
      grossTipsCents,
      tipOutCents,
      netTipsCents,
    });
  }

  return rows;
}

export function formatShiftDate(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  if (!dt) return dateStr;
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCurrency(cents: number): string {
  return currencyFormatter.format(cents / 100);
}

export type ParseAmountResult =
  | { ok: true; cents: number; wasEmpty: boolean }
  | { ok: false; error: string };

export function parseDollarAmountToCents(raw: string): ParseAmountResult {
  const cleaned = raw.trim().replace(/^\$/, '').replace(/,/g, '');
  if (cleaned === '') {
    return { ok: true, cents: 0, wasEmpty: true };
  }
  if (cleaned.startsWith('-')) {
    return { ok: false, error: 'Amounts cannot be negative.' };
  }
  if (!/^\d+(\.\d+)?$/.test(cleaned)) {
    return { ok: false, error: 'Enter a valid dollar amount (for example, 42.50).' };
  }
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return { ok: false, error: 'Use up to two decimal places (for example, 42.50).' };
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num > 1_000_000) {
    return { ok: false, error: 'Enter an amount under $1,000,000.00.' };
  }
  return { ok: true, cents: Math.round(num * 100), wasEmpty: false };
}

export function groupShiftsByWeek(shifts: ShiftEntry[]): WeekSummary[] {
  const map = new Map<string, ShiftEntry[]>();
  for (const shift of shifts) {
    const key = getWeekStartKey(shift.date);
    const list = map.get(key) ?? [];
    list.push(shift);
    map.set(key, list);
  }

  const summaries: WeekSummary[] = [];
  for (const [weekKey, list] of map.entries()) {
    const sorted = [...list].sort((a, b) => b.date.localeCompare(a.date));
    let salesCents = 0;
    let cashCents = 0;
    let cardCents = 0;
    let grossTipsCents = 0;
    let tipOutCents = 0;
    let netTipsCents = 0;

    for (const item of sorted) {
      const breakdown = getShiftBreakdown(item);
      salesCents += item.salesCents;
      cashCents += item.cashCents;
      cardCents += item.cardCents;
      grossTipsCents += breakdown.grossTipsCents;
      tipOutCents += breakdown.tipOutCents;
      netTipsCents += breakdown.netTipsCents;
    }

    summaries.push({
      weekKey,
      label: formatWeekRange(weekKey),
      shifts: sorted,
      salesCents,
      cashCents,
      cardCents,
      grossTipsCents,
      tipOutCents,
      netTipsCents,
    });
  }

  // Newest week first
  summaries.sort((a, b) => b.weekKey.localeCompare(a.weekKey));
  return summaries;
}

export function createShiftId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `shift_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function isLocationCode(value: unknown): value is LocationCode {
  return value === 'SW' || value === 'MD';
}

export function loadTrackerState(): TrackerState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { shifts: [], checkedIds: [] };
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return { shifts: [], checkedIds: [] };
    }
    const record = parsed as Record<string, unknown>;
    const validChecklistIds = new Set(CLOSEOUT_CHECKLIST.map((item) => item.id));

    const shifts: ShiftEntry[] = [];
    if (Array.isArray(record.shifts)) {
      for (const item of record.shifts) {
        if (!item || typeof item !== 'object') continue;
        const s = item as Record<string, unknown>;
        if (
          typeof s.id === 'string' &&
          typeof s.date === 'string' &&
          parseLocalDate(s.date) !== null &&
          typeof s.cashCents === 'number' &&
          Number.isInteger(s.cashCents) &&
          s.cashCents >= 0 &&
          typeof s.cardCents === 'number' &&
          Number.isInteger(s.cardCents) &&
          s.cardCents >= 0
        ) {
          const location: LocationCode = isLocationCode(s.location) ? s.location : 'SW';
          const salesCents =
            typeof s.salesCents === 'number' &&
            Number.isInteger(s.salesCents) &&
            s.salesCents >= 0
              ? s.salesCents
              : 0;
          shifts.push(
            buildShiftEntry(s.id, {
              location,
              date: s.date,
              salesCents,
              cashCents: s.cashCents,
              cardCents: s.cardCents,
            }),
          );
        }
      }
    }

    const checkedIds: string[] = Array.isArray(record.checkedIds)
      ? record.checkedIds.filter(
          (id): id is string => typeof id === 'string' && validChecklistIds.has(id),
        )
      : [];

    return { shifts, checkedIds };
  } catch {
    return { shifts: [], checkedIds: [] };
  }
}

export function saveTrackerState(state: TrackerState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-browsing write errors cleanly
  }
}

export function clearTrackerState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors cleanly
  }
}
