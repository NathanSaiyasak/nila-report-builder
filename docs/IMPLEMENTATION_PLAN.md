# NILA Report Builder — Implementation Plan

## Phase 1: MVP (Current) ✅

### Step 1 — Project foundation
- [x] Next.js App Router + TypeScript + Tailwind CSS
- [x] Noto Sans Thai font for Thai text
- [x] NILA color tokens in globals.css
- [x] Print CSS for landscape PDF export

### Step 2 — Data layer
- [x] `report-data.ts` — types, defaults, localStorage helpers
- [x] `report-calculations.ts` — derived metrics
- [x] `formatters.ts` — Baht, percent, ratio formatting

### Step 3 — Report components
- [x] `Slide.tsx` — 16:9 slide wrapper
- [x] `ReportHeader.tsx` — title + NILA logo placeholder
- [x] `MetricCard.tsx` — metric display card
- [x] 6 slide components (Cover, Value, Earthwork, Risk, Deliverables, Comparison)
- [x] `CutFillReport.tsx` — assembles all slides

### Step 4 — Pages
- [x] `/dashboard` — dashboard with create button
- [x] `/reports/new` — data entry form
- [x] `/reports/preview` — preview + print button
- [x] `/` redirects to dashboard

### Step 5 — Documentation
- [x] PROJECT_BRIEF.md
- [x] IMPLEMENTATION_PLAN.md
- [x] DEV_LOG.md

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

## File Structure

```
src/
├── app/
│   ├── dashboard/page.tsx
│   ├── reports/
│   │   ├── new/page.tsx
│   │   └── preview/page.tsx
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/report/
│   ├── CutFillReport.tsx
│   ├── MetricCard.tsx
│   ├── ReportHeader.tsx
│   ├── Slide.tsx
│   └── slides/
│       ├── CoverSlide.tsx
│       ├── ValueSlide.tsx
│       ├── EarthworkSlide.tsx
│       ├── RiskSlide.tsx
│       ├── DeliverablesSlide.tsx
│       └── ComparisonSlide.tsx
└── lib/
    ├── formatters.ts
    ├── report-calculations.ts
    └── report-data.ts
docs/
├── PROJECT_BRIEF.md
├── IMPLEMENTATION_PLAN.md
└── DEV_LOG.md
```
