# Tips / Gratuities Tracker

A browser-based shift and tip tracker for tip earners who calculate location-specific tip-outs from sales and want to review **Daily**, **Weekly**, and **Monthly & Yearly** take-home totals—with all records stored locally in the browser (`localStorage`), no account or backend required.

## Purpose & Audience

When tip-out is deducted as a percentage of total sales rather than tips, gross tips alone do not reflect actual take-home earnings. **Tips / Gratuities Tracker** is built for servers, bartenders, or service staff working across two tip-out rates (`SW` at `5.5%` and `MD` at `6.5%`) who want to log shifts quickly, keep an ongoing history, and verify closeout totals across weeks, months, and years.

## Calculation Rules

All dollar calculations run in integer cents using basis-point rounding (`src/lib/tips.ts`) to avoid floating-point drift:

- **SW tip-out**: `Sales × 5.5%` (`550` bps)
- **MD tip-out**: `Sales × 6.5%` (`650` bps)
- **Gross (combined) tips**: `Cash tips + Credit card tips`
- **Net tips kept**: `Cash tips + Credit card tips − Tip-out`
- **Week boundaries**: **Monday–Sunday** weeks (`getWeekStartKey`), with clear date-range headers and relative tags (`This week`, `Last week`, `This month`, `Last month`, `This year`, `Last year`).

## Features Implemented

### Three-Tab Layout (`src/App.tsx`)

All three tabs read from and write to the same saved shift records in `localStorage` (`tips_gratuities_tracker_v1`). Adding, editing, or deleting a shift in any tab updates totals across every view immediately.

1. **Daily Tab (Default)**
   - **Location Quick Bar**: Switch between `SW` (`5.5%`) and `MD` (`6.5%`) or jump directly to today's date and focus the sales field via **Enter Today's Tips**.
   - **Enter Today's Tips (`src/components/ShiftForm.tsx`)**: Log location, shift date (`YYYY-MM-DD`), sales (`$`), cash tips (`$`), and credit card tips (`$`) with a live net-tip preview strip. Unfinished form drafts (location, date, and partial dollar inputs) are retained in app state when switching tabs and clear only upon submitting **Add Shift** or **Start Over**.
   - **Closeout Checklist (`src/components/CloseoutChecklist.tsx`)**: 4-step end-of-shift verification checklist with live progress counter and completion banner.
   - **Selected Day's Saved Entries (`src/components/ShiftHistory.tsx`)**: Shows saved shifts matching the currently selected date in the form (plus a quick jump button to the latest saved shift date if the selected day is empty), with inline editing (`Enter` to save, `Escape` to cancel) and deletion.

2. **Weekly Tab**
   - **Weekly Totals & Week Selector (`src/components/TotalsSection.tsx`)**: Step backward/forward across weeks, pick any week from the dropdown (up to 12 recent weeks plus any older logged weeks), or jump to **This week**. Displays period shift count, total sales, gross tips, tip-out, net tips kept, cash tips, credit tips, and an all-time saved summary.
   - **Weekly Sheet (`src/components/WeeklySheet.tsx`)**:
     - **Desktop (`>= md`)**: Monday–Sunday spreadsheet-style grid with editable `Total sales`, `Cash tips`, `Credit card tips`, and `Location` inputs alongside auto-calculated `Gross tips earned`, `Tip-out amount`, and `Net tips kept`, with today's column highlighted.
     - **Mobile (`< md`)**: Collapsible day cards for Monday–Sunday.
     - Days with multiple logged shifts display combined totals and link straight to **Shift History** so individual entries can be edited or removed.
   - **Week Shift History (`src/components/ShiftHistory.tsx`)**: Lists all saved shifts for the selected Monday–Sunday week (with optional single-day filtering when jumping from a multi-shift day in the Weekly Sheet).

3. **Monthly & Yearly Tab (`src/components/MonthlyYearlyView.tsx`)**
   - Switch between **Monthly** and **Yearly** summaries using the same period selector controls (`<`, period dropdown, `>`, and **This month** / **This year**).
   - **Yearly Monthly Breakdown**: In **Yearly** view, displays a 12-month summary table; clicking any month drills directly into that month's **Monthly** view.
   - **Period Shift History**: View, edit, or delete any shift within the selected month or year.

### Data Persistence & Reset (`src/lib/tips.ts`)

- Saves `shifts` (including `tipOutCents` and `netTipsCents`) and `checkedIds` automatically in `window.localStorage` under `tips_gratuities_tracker_v1`.
- Migrates older saved entries cleanly on load and recalculates `tipOutCents` and `netTipsCents` consistently.
- Older records are preserved across new weeks, months, and years until edited, deleted, or cleared via **Start Over**.

## Limitations

- **Browser-local storage only**: Records stay in the current browser on the current device. Opening the app in a different browser, private/incognito session, or another phone/computer will not sync existing shifts, and clearing site data removes them. There is no user authentication, cloud database, or CSV/JSON export.
- **Fixed location codes & rates**: Tip-out rates are hard-coded to `SW` (`5.5%`) and `MD` (`6.5%`).
- **Single-day inline limit in Weekly Sheet**: Days with 2 or more shifts are edited individually in **Shift History** (or on the **Daily** tab) rather than inside a single Weekly Sheet cell.
- **No automated test suite**: `package.json` includes TypeScript type-checking (`npm run lint`) and Vite production builds (`npm run build`), but no automated unit or end-to-end test runner is configured.

## Setup & Available Commands

### Prerequisites

- Node.js and `npm`

### Install & Run

```bash
npm install
npm run dev
```

| Script | Command | Description |
| --- | --- | --- |
| `npm run dev` | `vite --port=3000 --host=0.0.0.0` | Starts the Vite dev server on port `3000` |
| `npm run lint` | `tsc --noEmit` | Runs TypeScript type-checking |
| `npm run build` | `vite build` | Builds the production static bundle into `dist/` |
| `npm run preview` | `vite preview` | Previews the production `dist/` bundle locally |
| `npm run clean` | `rm -rf dist server.js` | Removes build output artifacts |

## Verification Status

- **Verified against the latest code**:
  - `npm run lint` (`tsc --noEmit`) passed with zero errors.
  - `npm run build` (`vite build`) succeeded.
  - Dev server on `http://localhost:3000` responded with HTTP `200`.
- **Untested (manual browser verification recommended)**:
  - Interactive browser tests for switching between **Daily**, **Weekly**, and **Monthly & Yearly** tabs while retaining unfinished form drafts, inline editing in `WeeklySheet` on desktop and mobile viewports, multi-shift days, period navigation across weeks/months/years, `localStorage` persistence across browser reloads, and **Start Over** reset behavior.

## Project Structure

- `index.html` — HTML entry point, page metadata, and `Nunito Sans` font import
- `src/index.css` — Tailwind CSS v4 setup, theme font tokens (`Nunito Sans`), and `prefers-reduced-motion` rules
- `src/App.tsx` — Top-level state, 3-tab navigation (`Daily`, `Weekly`, `Monthly & Yearly`), retained form drafts, and `Start Over` action
- `src/components/ShiftForm.tsx` — Daily shift logger with validation and live tip-out preview
- `src/components/CloseoutChecklist.tsx` — 4-step end-of-shift closeout checklist
- `src/components/TotalsSection.tsx` — Shared summary cards and period selector for Weekly, Monthly, and Yearly views
- `src/components/WeeklySheet.tsx` — Monday–Sunday editable weekly table (desktop) and expandable day cards (mobile)
- `src/components/MonthlyYearlyView.tsx` — Monthly & Yearly summary view with drill-down 12-month table
- `src/components/ShiftHistory.tsx` — Reusable shift list with inline edit/delete and selected-day or period filtering
- `src/lib/tips.ts` — Tip-out calculations, date/period utilities, `localStorage` persistence, and migration helpers
- `vite.config.ts` — Vite, React, and Tailwind CSS configuration
