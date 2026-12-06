# Tips / Gratuities Tracker

A customizable browser-based shift and tip tracker for tip earners who calculate workplace tip-outs as a percentage of sales and want to review **Daily**, **Weekly**, and **Monthly & Yearly** take-home totals—with all settings and shift records stored locally in the browser (`localStorage`), no account or backend required.

## Purpose & Audience

When tip-out is deducted as a percentage of total sales rather than tips, gross tips alone do not reflect actual take-home earnings. **Tips / Gratuities Tracker** is built for servers, bartenders, and other tipped staff—whether working one job or multiple venues—who want to set each workplace's **Tip-out (% of sales)** rate, log shifts quickly, and review net pay across days, Monday–Sunday weeks, months, and years.

## Calculation Rules

All dollar calculations run in integer cents (`src/lib/tips.ts`) to prevent floating-point rounding drift:

- **Tip-out**: `Sales × (Tip-out (% of sales) / 100)`
- **Gross (combined) tips**: `Cash tips + Credit card tips`
- **Net tips kept**: `Cash tips + Credit card tips − Tip-out`
- **Historical rate snapshot**: Each saved shift stores its `workplaceId`, `workplaceName`, `tipOutRatePercent`, `tipOutCents`, and `netTipsCents`, so changing or deleting a workplace's rate later does not alter historical earnings.
- **Week boundaries**: **Monday–Sunday** weeks (`getWeekStartKey`), with clear date-range headers and relative tags (`This week`, `Last week`, `This month`, `Last month`, `This year`, `Last year`).

## Features Implemented

### Customizable Workplaces (`src/components/ManageWorkplaces.tsx`)

- **Manage Workplaces** section on the **Daily** tab lets users create new workplaces, edit workplace names and **Tip-out (% of sales)** rates (`0%`–`100%`), switch the active workplace, or delete workplaces (keeping at least one saved workplace).
- Includes default **SW (`5.5%`)** and **MD (`6.5%`)** workplaces for existing and first-time users, and migrates older saved shifts in `localStorage` without losing data.
- Updating a workplace's **Tip-out (% of sales)** rate applies to new shifts automatically while preserving rates already recorded on saved shifts.

### Three-Tab Layout (`src/App.tsx`)

All three tabs read from and write to the same saved records in `localStorage` (`tips_gratuities_tracker_v1`). Adding, editing, or deleting a shift in any tab updates summaries across every view automatically.

1. **Daily Tab (Default)**
   - **Workplace Quick Bar**: Displays the active workplace and its tip-out rate, provides quick-switch buttons for every saved workplace, and offers shortcuts to **Manage Workplaces** and **Enter Today's Tips**.
   - **Enter Today's Tips (`src/components/ShiftForm.tsx`)**: Select any saved workplace (which automatically applies its rate), shift date (`YYYY-MM-DD`), sales (`$`), cash tips (`$`), and credit card tips (`$`) with a live net-tip preview strip. Unfinished form drafts are retained when switching tabs and clear only on **Add Shift** or **Start Over**.
   - **Closeout Checklist (`src/components/CloseoutChecklist.tsx`)**: 4-step closeout verification checklist with live progress counter and completion banner.
   - **Manage Workplaces (`src/components/ManageWorkplaces.tsx`)**: Create, edit, select, and remove workplaces and **Tip-out (% of sales)** rates.
   - **Selected Day's Saved Entries (`src/components/ShiftHistory.tsx`)**: Lists saved shifts matching the currently selected date in the form (with a jump button to the latest saved date when the selected day has no entries), supporting inline edits (`Enter` to save, `Escape` to cancel) and deletion. When editing a shift whose workplace rate has since changed, it preserves the shift's saved rate unless you choose to switch workplaces or click to apply the new rate.

2. **Weekly Tab**
   - **Weekly Totals & Week Selector (`src/components/TotalsSection.tsx`)**: Step backward/forward across weeks, pick a week from the dropdown (12 recent weeks plus any older logged weeks), or jump to **This week**. Shows shift count, total sales, gross tips, tip-out, net tips kept, cash tips, credit tips, and all-time saved totals.
   - **Weekly Sheet (`src/components/WeeklySheet.tsx`)**:
     - **Desktop (`>= md`)**: Monday–Sunday grid with editable `Total sales`, `Cash tips`, `Credit card tips`, and `Workplace` inputs plus auto-calculated `Gross tips earned`, `Tip-out amount`, and `Net tips kept`, highlighting today's column.
     - **Mobile (`< md`)**: Collapsible Monday–Sunday day cards.
     - Days with multiple logged shifts show combined totals and link directly to **Shift History** to edit individual entries.
   - **Week Shift History (`src/components/ShiftHistory.tsx`)**: Shows all shifts in the selected Monday–Sunday week (or filters to a single day when clicked from a multi-shift cell).

3. **Monthly & Yearly Tab (`src/components/MonthlyYearlyView.tsx`)**
   - Toggle between **Monthly** and **Yearly** summaries with period navigation (`<`, dropdown, `>`, and **This month** / **This year**).
   - **Yearly Monthly Breakdown**: Displays a 12-month summary table in **Yearly** view; clicking any month drills straight into that month's **Monthly** view.
   - **Period Shift History**: View, edit, or delete shifts inside the selected month or year.

### Data Persistence & Reset (`src/lib/tips.ts`)

- Saves `workplaces`, `shifts`, and `checkedIds` automatically in `window.localStorage` under `tips_gratuities_tracker_v1`.
- **Start Over** clears logged shifts, checklist progress, and form drafts while keeping saved workplace settings intact.

## Limitations

- **Browser-local storage only**: Settings and shift records stay in the current browser on the current device. Opening the app in another browser, private window, or device will not sync data, and clearing site data deletes saved records. There is no user login, cloud database, or CSV/JSON export.
- **Multi-shift day editing in Weekly Sheet**: Days with 2 or more shifts display combined totals in the Weekly Sheet; individual shifts are edited on the **Daily** tab or in **Shift History**.
- **No automated test suite**: `package.json` includes TypeScript type-checking (`npm run lint`) and Vite production builds (`npm run build`), with no unit or end-to-end test runner configured.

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
  - Interactive browser testing for adding, editing, and deleting custom workplaces in **Manage Workplaces**, confirming historical shift earnings remain unchanged after editing a workplace rate, switching tabs while retaining unfinished form drafts, inline editing in `WeeklySheet` on desktop and mobile viewports, multi-shift days, `localStorage` persistence across reloads, and **Start Over**.

## Project Structure

- `index.html` — HTML entry point, page metadata, and `Nunito Sans` font import
- `src/index.css` — Tailwind CSS v4 setup, theme font tokens (`Nunito Sans`), and `prefers-reduced-motion` rules
- `src/App.tsx` — Top-level state, 3-tab navigation (`Daily`, `Weekly`, `Monthly & Yearly`), retained form drafts, and `Start Over` action
- `src/components/ManageWorkplaces.tsx` — Create, edit, select, and delete workplaces and **Tip-out (% of sales)** rates
- `src/components/ShiftForm.tsx` — Daily shift logger with workplace selector, validation, and live tip-out preview
- `src/components/CloseoutChecklist.tsx` — 4-step end-of-shift closeout checklist
- `src/components/TotalsSection.tsx` — Shared summary cards and period selector for Weekly, Monthly, and Yearly views
- `src/components/WeeklySheet.tsx` — Monday–Sunday editable weekly table (desktop) and expandable day cards (mobile)
- `src/components/MonthlyYearlyView.tsx` — Monthly & Yearly summary view with drill-down 12-month table
- `src/components/ShiftHistory.tsx` — Reusable shift list with inline edit/delete, historical rate preservation, and selected-day or period filtering
- `src/lib/tips.ts` — Integer-cent tip-out calculations, rate parsing, date/period utilities, `localStorage` persistence, and legacy migration
- `vite.config.ts` — Vite, React, and Tailwind CSS configuration
