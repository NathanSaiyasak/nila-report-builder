# DEV_LOG — NILA Report Builder MVP

## Session: MVP Build (2026-07-04)

### Created — Library files

| File | Why |
|------|-----|
| `src/lib/report-data.ts` | Defines `ReportData` and `EarthworkRow` types, default sample data, and localStorage save/load helpers |
| `src/lib/report-calculations.ts` | Computes earthwork %, risk saving, risk:cost ratio, and competitor differences from form data |
| `src/lib/formatters.ts` | Formats Thai Baht with commas, percentages (2 decimals), ratios (e.g. 10 : 1), dates, and km ranges |

### Created — Report components

| File | Why |
|------|-----|
| `src/components/report/Slide.tsx` | Reusable 16:9 slide wrapper with print-friendly page-break styles |
| `src/components/report/ReportHeader.tsx` | Consistent slide header with title on left and NILA logo placeholder on right |
| `src/components/report/MetricCard.tsx` | Rounded card for displaying large bold metric numbers with accent colors |
| `src/components/report/CutFillReport.tsx` | Assembles all 6 slides and runs calculations |
| `src/components/report/slides/CoverSlide.tsx` | Slide 1 — blue gradient cover with project info |
| `src/components/report/slides/ValueSlide.tsx` | Slide 2 — project value metrics and value proposition bullets |
| `src/components/report/slides/EarthworkSlide.tsx` | Slide 3 — BoQ earthwork table with 9 default rows |
| `src/components/report/slides/RiskSlide.tsx` | Slide 4 — risk saving and risk:cost ratio analysis |
| `src/components/report/slides/DeliverablesSlide.tsx` | Slide 5 — 6 deliverable items in a grid |
| `src/components/report/slides/ComparisonSlide.tsx` | Slide 6 — NILA vs competitor price comparison table |

### Created — Pages

| File | Why |
|------|-----|
| `src/app/dashboard/page.tsx` | Dashboard with "Create Cut & Fill Report" button and report type card |
| `src/app/reports/new/page.tsx` | Client-side form for all project/financial/earthwork fields; saves to localStorage on preview |
| `src/app/reports/preview/page.tsx` | Renders CutFillReport from localStorage; "Print / Save as PDF" button triggers window.print() |

### Modified — Existing files

| File | Why |
|------|-----|
| `src/app/layout.tsx` | Switched to Noto Sans Thai font; updated metadata title to "NILA Report Builder" |
| `src/app/globals.css` | Added NILA color tokens and print CSS (@page landscape, page-break per slide, hide .no-print) |
| `src/app/page.tsx` | Replaced default Next.js starter with redirect to `/dashboard` |

### Created — Documentation

| File | Why |
|------|-----|
| `docs/PROJECT_BRIEF.md` | Project overview, scope, design system, and data schema reference |
| `docs/IMPLEMENTATION_PLAN.md` | Phase 1 checklist (done) and Phase 2 future items |
| `docs/DEV_LOG.md` | This file — records every change and reason |

### Not changed

- `package.json` — no new dependencies needed
- No backend, database, auth, or external UI libraries added

---

## Session: Stabilization & Polish (2026-07-04)

### Modified — Print / PDF export

| File | Why |
|------|-----|
| `src/app/globals.css` | Stronger print CSS: zero margins, full-viewport slides, `.print-area` wrapper, reliable page breaks |
| `src/components/report/Slide.tsx` | Print-specific sizing (`print:h-screen print:w-screen`) for one-slide-per-page |

### Modified — Preview page

| File | Why |
|------|-----|
| `src/app/reports/preview/page.tsx` | Cleaner toolbar with "Back to Edit" and "Print / Save as PDF" buttons; print tip text; removed unused import; toolbar uses `.no-print` |

### Modified — Form page

| File | Why |
|------|-----|
| `src/app/reports/new/page.tsx` | Split form into 4 sections (Project, Financial, Competitor Pricing, Earthwork Items); shared input styles; helper text on earthwork table |

### Modified — Calculation safety

| File | Why |
|------|-----|
| `src/lib/formatters.ts` | Added `safeNumber()` and `formatDifference()`; invalid numbers show "—" instead of NaN |
| `src/lib/report-calculations.ts` | All inputs sanitized via `safeNumber()`; division-by-zero returns 0; added precomputed competitor totals |
| `src/components/report/slides/ComparisonSlide.tsx` | Uses shared `formatDifference()` and precomputed totals (removed inline duplicate) |

### Modified — Documentation

| File | Why |
|------|-----|
| `docs/IMPLEMENTATION_PLAN.md` | Added Phase 1.5 checklist and print/PDF testing steps |
| `docs/DEV_LOG.md` | This update — records stabilization changes |

### Intentionally not included yet

- Supabase / database
- Login / authentication
- Excel upload
- Server-side PDF generation
- Additional report types
- Report history / saved reports list

---

## Session: Brand & Visual Polish (2026-07-04)

### Created — Brand components

| File | Why |
|------|-----|
| `src/components/report/NilaLogo.tsx` | Loads `/brand/nila-logo.svg` with text fallback "NILA Solutions" if missing |
| `src/components/report/RiskCard.tsx` | Reusable risk card with Problem / Solution / Impact sections |

### Modified — Shared report styling

| File | Why |
|------|-----|
| `src/components/report/ReportHeader.tsx` | NILA logo top-right, blue accent bar left of title, larger typography |
| `src/components/report/MetricCard.tsx` | White cards with accent top bar, optional "Best" highlight, large size variant |
| `src/components/report/Slide.tsx` | Added `noPadding` option for full-bleed cover slide |

### Modified — Slide designs

| File | Why |
|------|-----|
| `src/components/report/slides/CoverSlide.tsx` | Blue left panel + map placeholder right, project info blocks, real logo |
| `src/components/report/slides/ValueSlide.tsx` | Larger total project card, 3 bottom VP metric cards, summary bar |
| `src/components/report/slides/EarthworkSlide.tsx` | Table + CSS donut chart, main earthwork row highlighted |
| `src/components/report/slides/RiskSlide.tsx` | 3 structured risk cards (volume, cost, schedule) |
| `src/components/report/slides/DeliverablesSlide.tsx` | Two columns: included vs optional add-ons, preview placeholders |
| `src/components/report/slides/ComparisonSlide.tsx` | Table left + NILA highlight cards right, "Recommended" badge |

### How to add/replace the NILA logo

1. Place your logo file at: `public/brand/nila-logo.svg`
2. Recommended: SVG format, transparent background
3. The app loads it automatically in report headers and cover slide
4. If the file is missing or broken, it shows **"NILA Solutions"** as text instead
5. No code changes needed — just replace the file and refresh the preview

### What to test

1. Open preview and check all 6 slides look consistent
2. Confirm NILA logo appears in header and cover (or text fallback)
3. Print / Save as PDF — still 6 clean landscape pages, no toolbar
4. Edit form data and preview — numbers and highlighting still update correctly
5. Set main earthwork name to match a table row — that row should highlight on slide 3
