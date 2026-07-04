# NILA Report Builder — Implementation Plan

## Phase 1: MVP ✅

Core app built — dashboard, form, preview, 6-slide report, browser PDF export.

## Phase 1.5: Stabilization & Polish ✅

### Print / PDF export
- [x] Each slide prints as exactly one landscape page
- [x] Toolbar and buttons hidden during print (`.no-print`)
- [x] Zero page margins via `@page { margin: 0 }`
- [x] Reliable page breaks on each `.report-slide`
- [x] Print tip shown near Print button

### Preview page
- [x] Top toolbar with Back to Edit + Print / Save as PDF
- [x] Toolbar excluded from printed output

### Form usability
- [x] Fields grouped: Project Information, Financial Values, Competitor Pricing, Earthwork Items
- [x] Earthwork table rows editable (BoQ, item name, value)

### Calculation safety
- [x] Division-by-zero protection
- [x] NaN / Infinity never shown in UI (shows "—" instead)

### Code cleanup
- [x] Removed unused imports
- [x] Moved duplicate `formatDifference` into formatters
- [x] Centralized numeric field list in form

---

## Phase 2: Future (Not Started)

These require explicit approval before building:

| Feature | Notes |
|---------|-------|
| Authentication | Login for admin users |
| Database | Persist reports in Supabase or similar |
| Server PDF | Generate PDF on server (Puppeteer, etc.) |
| Excel upload | Import BoQ data from spreadsheet |
| Multiple report types | Add more templates beyond Cut & Fill |
| Report history | List, edit, duplicate past reports |
| NILA logo asset | Replace text placeholder with real logo |

---

## How to Test Print / PDF Export

1. Open **http://localhost:3000/dashboard**
2. Click **Create Cut & Fill Report**
3. Click **Preview Report** (sample data is fine)
4. Click **Print / Save as PDF**
5. In the print dialog:
   - Destination: **Save as PDF**
   - Layout: **Landscape**
   - Margins: **None** (or Minimum)
6. Save and open the PDF
7. Confirm:
   - Exactly **6 pages** (one per slide)
   - No toolbar or buttons visible
   - Colors and Thai text render correctly

---

## File Structure

```
src/
├── app/
│   ├── dashboard/page.tsx
│   ├── reports/
│   │   ├── new/page.tsx
│   │   └── preview/page.tsx
│   ├── globals.css          ← print CSS lives here
│   ├── layout.tsx
│   └── page.tsx
├── components/report/
│   ├── CutFillReport.tsx
│   ├── MetricCard.tsx
│   ├── ReportHeader.tsx
│   ├── Slide.tsx
│   └── slides/ (6 slide components)
└── lib/
    ├── formatters.ts        ← safeNumber, formatDifference
    ├── report-calculations.ts
    └── report-data.ts
docs/
├── PROJECT_BRIEF.md
├── IMPLEMENTATION_PLAN.md
└── DEV_LOG.md
```
