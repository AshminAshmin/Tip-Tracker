# Tips / Gratuities Tracker

A single-page browser tool that helps tip earners organize shift earnings, automatically calculate location-based tip-out from sales, track weekly net take-home totals, and verify end-of-shift closeout steps—with no sign-in, account, or backend required.

## Purpose

When tip-out is deducted as a percentage of total sales, gross tips alone do not reflect what you actually take home. Tips / Gratuities Tracker calculates tip-out for each shift, deducts it from your combined cash and credit card tips, and organizes your net pay into weekly summaries saved directly on your device.

## Implemented Features

- **Location-Based Tip-Out Rules**
  - **SW**: `Sales × 5.5%` tip-out
  - **MD**: `Sales × 6.5%` tip-out
  - **Net tips formula**: `Net tips earned = Cash tips + Credit card tips − Tip-out`
  - Uses integer-cent basis-point math (`src/lib/tips.ts`) to avoid floating-point rounding drift.
- **Shift Logger with Live Preview (`src/components/ShiftForm.tsx`)**
  - Select location (`SW` or `MD`), shift date (`YYYY-MM-DD`, defaulting to today), sales (`$`), cash tips (`$`), and credit card tips (`$`).
  - Live breakdown strip updates as you type to preview combined tips, tip-out amount, and net tips before saving.
  - Input validation accepts optional `$` signs and commas, limits values to two decimal places (up to `$1,000,000.00`), rejects negative inputs, and requires at least one dollar field to be filled.
- **Weekly Summary & Shift Management (`src/components/WeeklyDisplay.tsx`)**
  - Automatically groups shifts into **Monday–Sunday** weeks (newest week first), with week tabs when multiple weeks are logged.
  - Displays weekly net take-home pay, combined tips (cash + card breakdown), total tip-out deducted from sales, take-home vs. tip-out percentages, and a visual share bar.
  - Supports inline shift editing (`Enter` to save, `Escape` to cancel) and individual shift removal.
  - Highlights shortfalls if a shift's tip-out exceeds combined tips.
  - Includes a helpful empty state with a fictional two-shift example (`$1,000` sales, `$40` cash, `$160` card tips).
- **4-Step Closeout Checklist (`src/components/CloseoutChecklist.tsx`)**
  - Interactive checklist covering shift entry, physical cash jar count, POS card/sales cross-check, and weekly net verification.
  - Live progress counter (`X of 4 complete (%)`), progress bar, and completion banner once all 4 items are checked.
- **Local Browser Persistence & Reset (`src/App.tsx`, `src/lib/tips.ts`)**
  - Automatically saves shifts and checklist state to `localStorage` under `tips_gratuities_tracker_v1`.
  - **Start Over** button in the header clears saved shifts and checklist progress, resets the form, and returns focus to the shift date field.
- **Mobile & Keyboard Accessibility**
  - Responsive layout, minimum `44px` interactive targets (`48px` checklist rows), native form controls, visible keyboard focus rings, and `prefers-reduced-motion` support.

## How to Use

1. **Choose Location & Date**: Pick **SW (5.5%)** or **MD (6.5%)** and confirm the shift date.
2. **Enter Shift Amounts**: Type your sales, cash tips, and credit card tips. Check the live calculation strip at the bottom of the form to verify the net amount.
3. **Log the Shift**: Select **Add Shift** to add the shift to its Monday–Sunday week in the weekly summary panel.
4. **Review & Adjust**: Switch between logged weeks using the week tabs (when multiple weeks exist), or use the pencil and trash buttons on any shift row to edit or remove an entry.
5. **Complete the Checklist**: Check off each closeout step as you verify your cash jar, POS slip, and weekly total.
6. **Start Over (Optional)**: Select **Start Over** in the top header to clear all saved shifts and checklist items from the browser.

## How to Run

### Prerequisites

- Node.js and `npm`

### Install Dependencies

```bash
npm install
```

### Available Commands (`package.json`)

- **Start the development server** (runs Vite on port `3000`, bound to `0.0.0.0`):
  ```bash
  npm run dev
  ```
- **Type-check the codebase** (runs `tsc --noEmit`):
  ```bash
  npm run lint
  ```
- **Build for production** (outputs static bundle to `dist/`):
  ```bash
  npm run build
  ```
- **Preview the production build locally**:
  ```bash
  npm run preview
  ```
- **Clean build artifacts** (removes `dist` and `server.js` if present):
  ```bash
  npm run clean
  ```

## Project Structure

- `index.html` — HTML entry point, metadata, and typography links (`Plus Jakarta Sans` and `JetBrains Mono`)
- `src/App.tsx` — Top-level state management, persistence wiring, header with **Start Over**, and instructions card
- `src/components/ShiftForm.tsx` — Location toggle, shift entry inputs, validation, and live tip-out preview
- `src/components/CloseoutChecklist.tsx` — 4-step interactive closeout checklist and progress bar
- `src/components/WeeklyDisplay.tsx` — Weekly summary metrics, week switcher, inline shift editor, and empty state
- `src/lib/tips.ts` — Tip-out math, currency/date helpers, weekly grouping, and `localStorage` persistence
- `src/index.css` — Tailwind CSS v4 configuration and reduced-motion rules
- `vite.config.ts` — Vite, React, and Tailwind configuration
