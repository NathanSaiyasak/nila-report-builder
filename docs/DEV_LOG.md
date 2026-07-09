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

---

## Session: Figma-Match Pass (2026-07-05)

### Font — LINE Seed Sans TH

| File | Why |
|------|-----|
| `src/lib/fonts.ts` | Loads LINE Seed Sans TH via `next/font/local` from woff files |
| `src/app/layout.tsx` | Applies font globally; Noto Sans Thai as fallback |
| `src/app/globals.css` | Updated `--font-sans` to use LINE Seed first |

**Font files location:** `public/fonts/line-seed-sans-th/`
- `LINESeedSansTH_W_Th.woff` (Thin)
- `LINESeedSansTH_W_Rg.woff` (Regular)
- `LINESeedSansTH_W_Bd.woff` (Bold)
- `LINESeedSansTH_W_XBd.woff` (Extra Bold)
- `LINESeedSansTH_W_He.woff` (Heavy)

If files are missing, app falls back to Noto Sans Thai automatically.

### 1920×1080 slide canvas

| File | Why |
|------|-----|
| `src/components/report/SlideFrame.tsx` | Fixed 1920×1080 canvas, scales down for browser preview |
| `src/components/report/Slide.tsx` | Wraps SlideFrame |
| `src/lib/report-design.ts` | Canvas constants, subtitle builder, comparison/deliverable content |
| `src/app/globals.css` | Print CSS scales canvas to full landscape page |

### Slide redesigns (matched to Figma references)

| File | Figma match changes |
|------|---------------------|
| `CoverSlide.tsx` | Blue left panel, Thai+English titles, bordered highway box, footer pills, map area |
| `ValueSlide.tsx` | 3 solid color metric cards + value proposition section with 3 inner cards |
| `EarthworkSlide.tsx` | Overview cards, 6-column table, donut chart + key observations |
| `RiskSlide.tsx` | 3 red-header cards with problem/solution/result (Figma layout) |
| `DeliverablesSlide.tsx` | Blue/green section headers, included left + optional grid right |
| `ComparisonSlide.tsx` | 10-row feature table with checkmarks + pricing cards on right |

### New components

| File | Why |
|------|-----|
| `SolidMetricCard.tsx` | Filled-color top metric cards (blue/green/brown) |
| `ValuePropCard.tsx` | White bordered cards in value proposition section |

### Removed

| File | Why |
|------|-----|
| `MetricCard.tsx` | Replaced by SolidMetricCard and ValuePropCard |

### Design references

Figma PNG exports stored at:
`docs/design-reference/slide-01-cover.png` through `slide-06-comparison.png`

### How to test PDF export

1. Dashboard → Create report → Preview
2. Click **Print / Save as PDF**
3. Settings: **Landscape**, **Margins: None**
4. Confirm: 6 full-page slides, no toolbar, no tiny centered card
5. Thai text should render in LINE Seed Sans TH

---

## Session: Client-Ready Editable Content (2026-07-05)

### New editable fields

| Area | Fields |
|------|--------|
| Cover | `coverImageUrl` — map/route image (data URL) |
| Earthwork slide | `observationTitle1`, `observationBody1`, `observationTitle2`, `observationBody2` |
| Risk slide | 3× `riskCards[]` with title, problem, solution, impact |
| Deliverables | 3× included + 6× optional items: title, subtitle, description, previewImageUrl |

### New files

| File | Why |
|------|-----|
| `src/lib/image-upload.ts` | PNG/JPG/WebP validation and FileReader helper |
| `src/components/form/ImageUploadField.tsx` | Reusable upload + preview + remove button |
| `src/components/report/SlideImage.tsx` | Safe image rendering on slides with object-fit |

### Modified files

| File | Why |
|------|-----|
| `src/lib/report-data.ts` | Extended ReportData, defaults, mergeReportData, saveReportData returns boolean |
| `src/app/reports/new/page.tsx` | New form sections: Cover Image, Observations, Risk Cards, Deliverables |
| `src/components/report/slides/CoverSlide.tsx` | Shows uploaded map image or placeholder |
| `src/components/report/slides/EarthworkSlide.tsx` | Uses editable observation fields |
| `src/components/report/slides/RiskSlide.tsx` | Uses editable riskCards array |
| `src/components/report/slides/DeliverablesSlide.tsx` | Uses editable deliverables with preview images |
| `src/components/report/RiskCard.tsx` | Renamed result → impact; problem splits by newline |

### Image upload (MVP limitation)

- Images stored as **data URLs in localStorage**
- Accepts PNG, JPG, WebP
- **Limitation:** localStorage is temporary (~5 MB browser limit). Many large images will fail to save or slow preview.
- Form shows error if save fails; recommends smaller files

### What to test

1. Upload a cover map image → preview cover slide shows it full-bleed
2. Edit observation titles/bodies → see changes on Earthwork slide
3. Edit risk card text → see changes on Risk slide
4. Edit deliverable titles and upload preview images
5. Click Preview → refresh preview page → content persists
6. Print / Save as PDF — images should appear in PDF
7. Remove an image → placeholder returns

---

## Session: Report Manager (localStorage) (2026-07-05)

### New storage system

| File | Why |
|------|-----|
| `src/lib/report-storage.ts` | Multi-report CRUD: getAllReports, getReportById, createReport, updateReport, duplicateReport, deleteReport |
| `src/components/dashboard/DashboardReportManager.tsx` | Dashboard list with Edit, Preview, Duplicate, Delete |
| `src/components/report/ReportNotFound.tsx` | Friendly error when report ID is missing or invalid |

### Modified files

| File | Why |
|------|-----|
| `src/lib/report-data.ts` | Removed single-report load/save; data types unchanged |
| `src/app/dashboard/page.tsx` | Shows saved reports list + Create New button |
| `src/app/reports/new/page.tsx` | Loads/saves by `?id=` query param |
| `src/app/reports/preview/page.tsx` | Loads by `?id=`; Back to Edit preserves report ID |

### How multiple reports are saved

- All reports stored in localStorage under key `nila-reports` as a JSON array
- Each report has: `id`, `reportType`, `createdAt`, `updatedAt`, and full form `data`
- Old single-report data (`nila-report-data`) auto-migrates to one report on first load

### Limitation

- **Same browser/computer only** — reports do not sync across devices
- **Storage limit** ~5 MB total — many large images may fail
- **Future:** Supabase database can replace localStorage

### What to test

1. Dashboard → Create New → fills form → Preview → back to dashboard — report appears in list
2. Create 2+ reports — each keeps its own data
3. Edit / Preview / Duplicate / Delete from dashboard cards
4. Delete asks for confirmation
5. Invalid URL `/reports/new?id=bad` shows friendly not-found page
6. Print / PDF still works with images

---

## Session: PDF & Figma Design-Match Pass (2026-07-05)

### Problem

The report worked in the browser, but exported PDF looked like a scaled-down web page rather than full Figma slides. Print CSS also conflicted with preview scaling (flex centering overrode top-left scale).

### PDF / print fixes

| File | Why |
|------|-----|
| `src/app/globals.css` | Screen uses `--preview-scale` CSS variable; print uses independent `transform: scale(min(vw/1920, vh/1080))` from top-left. Removed duplicate flex-center rules that broke PDF layout. |
| `src/components/report/SlideFrame.tsx` | Preview scale via CSS variable only (no inline transform on canvas). Slide padding 48px. |
| `src/app/reports/preview/page.tsx` | `print:p-0` on main so print has no extra padding |

### Design-match changes (all 6 slides)

| File | Changes |
|------|---------|
| `CoverSlide.tsx` | 46% blue panel, 64px title, darker highway box, rectangular footer pills, larger logo |
| `SolidMetricCard.tsx` | 220px min height, 52px values, full-width footer badge bar |
| `ValuePropCard.tsx` | 42px values, taller cards, larger labels |
| `ValueSlide.tsx` | Tighter spacing, larger value proposition section |
| `ReportHeader.tsx` | Border under header, consistent sizing |
| `EarthworkSlide.tsx` | 16px table, main row highlight, 180px donut, yellow observation dots |
| `RiskCard.tsx` / `RiskSlide.tsx` | Larger text, more padding, clearer sections |
| `DeliverablesSlide.tsx` | Gray containers, larger previews (120×160), better column balance |
| `ComparisonSlide.tsx` | 16px table, NILA column tint, 40px pricing numbers |

### How to test PDF accuracy

1. Dashboard → open saved report → Preview
2. Print / Save as PDF → Landscape, no margins
3. Confirm 6 pages, no toolbar, no cut-off, images still show
4. Compare with PNGs in `docs/design-reference/`

### Remaining Figma gaps

- Cover map coordinate callout boxes (not in form data)
- Custom Figma icons vs emoji placeholders
- Deliverables included section uses stacked cards (Figma has 2+1 grid)
- Simplified gold medal on NILA pricing card

### Not changed

- No Supabase, login, database, Excel upload, or report manager logic
- 1920×1080 canvas preserved

---

## Session: Cover Slide Refinement (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/CoverSlide.tsx` | Blue panel gradient (`#0164E0` → `rgba(17,114,234,0.80)`), larger typography (title 76px, Thai subtitle 32px, info text 35px), route box restyled (2px radius, `#FAFAFA` border, white 20% background), horizontal logo (`/brand/nila-logo-horizon.png`) with SVG fallback, bold project info labels |

### Not changed

- Slides 2–6, report logic, storage, routing, PDF print CSS

---

## Session: Cover Slide Typography Refinement (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/CoverSlide.tsx` | Thai subtitle 38px bold; English title forced to 2 lines (`Cut & Fill` / `Pre-Analysis Report`); route box `w-fit` with `px-[20px] py-[16px]`; project info 28px with bold labels; footer pills 26px bold |

---

## Session: Cover Slide Spacing Refinement (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/CoverSlide.tsx` | Thai subtitle 40px bold; route box text 32px with `py-[12px]`; increased gap below route box to 48px before project info block |

---

## Session: Slide 2 Value Proposition Redesign (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/ValueSlide.tsx` | Full Figma-style layout: white header (~180px), gray content area, larger metric cards with icons, full-width value proposition section |
| `src/components/report/SolidMetricCard.tsx` | Larger typography, split number/unit, image icons, taller blue card, full-width footer badge strips |
| `src/components/report/ValuePropCard.tsx` | Larger cards/icons/typography, split amount/unit, image icons from `public/icons` |

### Icons used

- `/icons/dashboard-icon.svg` — total project value
- `/icons/construction-truck-icon.svg` — earthwork value
- `/icons/wheelbarrow-icon.svg` — main earthwork value
- `/icons/report-warning.png` — risk saving card
- `/icons/weighing-icon.png` — risk:cost ratio card
- `/brand/nila-logo.svg` — NILA service price card

---

## Session: Slide 2 Header Refinement (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/ValueSlide.tsx` | Blue accent line stretches full title+subtitle height; subtext 32px with top margin removed |

---

## Session: Slide 2 Top Metric Cards Refinement (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/SolidMetricCard.tsx` | Figma layout: dark header band + lighter body, 50px icons, centered values, blue tall card vs green/brown stacked boxes |
| `src/components/report/slides/ValueSlide.tsx` | Metric row fixed at 348px height; blue `layout="tall"`, green/brown `layout="stacked"` |

---

## Session: Slide 2 Metric Cards Typography Pass (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/SolidMetricCard.tsx` | Main values 58px; border radius 12px; icons vertically centered in header flex row; heading text extends to 5px before icon; percentage text 24px |

---

## Session: Slide 2 Lower Section Refinement (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/ValueSlide.tsx` | Metric row height 300px; tighter white container padding; section title mb 10px |
| `src/components/report/SolidMetricCard.tsx` | Bold percentage in footer boxes via `badgePercent` + `badgeSuffix` |
| `src/components/report/ValuePropCard.tsx` | Content-hugging cards, bold headings/values, 12px pill margin, more icon spacing, reduced padding |

---

## Session: Slide 2 ValuePropCard Alignment Pass (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/ValueSlide.tsx` | Lower section vertically centered in remaining space via `flex-1 justify-center` |
| `src/components/report/ValuePropCard.tsx` | Extra-bold values; ratio subtext beside value; pill `#D9D9D9` / `#656565`; border `black/30` |

---

## Session: Slide 2 Header Logo Refinement (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/ValueSlide.tsx` | Header logo increased to 76px height; vertically centered with `self-center` in header |

---

## Session: Slide 2 Header Logo Alignment Fix (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/ValueSlide.tsx` | Logo uses top alignment with `pt-[6px]` instead of `self-center`; header padding unchanged |

---

## Session: Slide 3 Earthwork Redesign (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/EarthworkSlide.tsx` | Header matched to Slide 2; Figma layout (~60/40 columns); overview cards with gray headers; icons from `public/icons`; larger typography; improved table/chart/observations |

### Icons used

- `overall-icon.svg` — Earthwork overview section
- `dashboard-icon.svg` — overview metric cards
- `wheelbarrow-icon.svg` — main work card
- `table-icon.svg` — data table section
- `warning-icon.svg` — key observations section

---

## Session: Slide 3 Overview Earthwork Refinement (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/EarthworkSlide.tsx` | Overview icons (`coin`, `percent`, `ranking`); bold headings; centered values; smaller main-work amount; no card shadows; content gradient background |

---

## Session: Slide 3 Overview & Table Refinement (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/EarthworkSlide.tsx` | Taller overview cards; white icons without dark circles; table center-aligned with cell borders; taller header row; body rows fill available table height |

---

## Session: Slide 3 Table Columns & Right Panel Wrappers (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/EarthworkSlide.tsx` | Proportional table column widths; chart and observation sections wrapped in `rgba(250,250,250,0.60)` grouped backgrounds |

---

## Session: Slide 3 Right-Column Shared Background (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/EarthworkSlide.tsx` | Merged chart and observations into one full-height right-column panel with `rgba(250,250,250,0.60)` extending to top, bottom, and right edges |

---

## Session: Slide 3 Chart & Observation Card Refinement (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/EarthworkSlide.tsx` | Tighter legend row spacing; square legend markers; removed donut center label; thicker donut ring; observation cards content-hugging |

---

## Session: Slide 3 Overview Typography & Spacing (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/EarthworkSlide.tsx` | Slightly larger overview card headings/values; increased internal padding; overview icons changed to black |

---

## Session: Slide 3 Mixed Refinements (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/EarthworkSlide.tsx` | Subheader 30px; observation cards shadow removed and accent `#FED338`; table highlight tied to dominant pie segment color; overview cards min-height increased |

---

## Session: Slide 4 Risk Slide Refinement (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/RiskSlide.tsx` | Header aligned to shared slide header pattern (180px, blue accent bar, 44px/30px typography, NILA logo) |
| `src/components/report/RiskCard.tsx` | Four stacked sections with gaps; larger bold centered red header; increased body and outcome typography |

---

## Session: Slide 4 Risk Column Layout Refinement (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/RiskCard.tsx` | Red header min-height normalized with vertical centering; three body boxes equalized via flex; typography increased; border radius limited to top header and bottom outcome box |

---

## Session: Slide 6 Reward Icon Fix (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/ComparisonSlide.tsx` | Reward icon enlarged and moved outside overflow-hidden card wrapper to prevent clipping |

---

## Session: Slide 5 Deliverables Refinement (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/DeliverablesSlide.tsx` | Header aligned to report system; typography increased (min 17px body); preview sizing improved; 10px border radius; section bars refined |

---

## Session: Slide 5 Optional Add-ons & Overflow Fix (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/DeliverablesSlide.tsx` | Optional add-on subtitles hidden; green header single line; tighter spacing to fix bottom overflow |

---

## Session: Slide 5 Typography & Subtitle Cleanup (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/DeliverablesSlide.tsx` | Section bars 30px bold matched height; included/optional subtitles hidden; title/description typography; larger previews |
| `src/app/reports/new/page.tsx` | Removed subtitle inputs for included and optional deliverables |

---

## Session: Admin Form & Report Data Improvements (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/lib/report-data.ts` | `kilometerRange`, `earthworkColorMode`, row `color`; migration + main earthwork derivation |
| `src/lib/earthwork-colors.ts` | Auto/manual earthwork color helpers |
| `src/lib/formatters.ts` | `resolveKilometerRange`, numeric input parse/format |
| `src/lib/report-calculations.ts` | Main earthwork derived from earthwork rows |
| `src/app/reports/new/page.tsx` | Form: km range textarea, currency inputs, earthwork add/delete, color mode |
| `src/components/report/slides/CoverSlide.tsx` | Kilometer range display |
| `src/components/report/slides/EarthworkSlide.tsx` | Dynamic colors; BOQ column width; calculations for main item |
| `src/components/report/slides/ValueSlide.tsx` | Calculated main earthwork fields |
| `src/components/report/SolidMetricCard.tsx` | Brown palette `#A1734C` / `#765234` |
| `src/components/report/ValuePropCard.tsx` | Brown text `#A1734C`; card bg `#F2F2F2`; no shadow |
| `src/components/report/CutFillReport.tsx` | Enriched report data before render |

---

## Session: Risk Impact Lines & Dynamic Observations (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/lib/report-data.ts` | Risk card 3-line impact fields; `earthworkObservations` array; migration helpers |
| `src/components/report/RiskCard.tsx` | 3-line impact rendering in bottom box |
| `src/components/report/slides/RiskSlide.tsx` | Passes new impact fields |
| `src/components/report/slides/EarthworkSlide.tsx` | Dynamic observation cards from array |
| `src/app/reports/new/page.tsx` | Risk impact inputs; observation add/delete UI |

---

## Session: Slide 5 Refinements & Slide 6 Editable Comparison (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/components/report/slides/DeliverablesSlide.tsx` | Removed green dot from optional add-ons; titles/descriptions flush left; optional preview images full card width; section headers slightly taller (`58px`); spacing tuned to prevent bottom overflow |
| `src/lib/report-data.ts` | Added `ComparisonFeature` type and `comparisonFeatures` array; defaults from `COMPARISON_FEATURES`; `normalizeComparisonFeatures` / `ensureComparisonFeatures` migration for old reports |
| `src/components/report/slides/ComparisonSlide.tsx` | Renders dynamic `comparisonFeatures`; competitor missing checkmarks show red cells; NILA missing stays normal; row height scales with row count |
| `src/app/reports/new/page.tsx` | Admin section: add/delete feature rows, edit names, toggle NILA / Competitor #1 / #2 checkmarks (min 1 row) |
| `docs/DEV_LOG.md` | This entry |
| `docs/IMPLEMENTATION_PLAN.md` | Slide 5/6 comparison table checklist items |

---

## Session: Admin Form Reorganized by Slide Order (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/app/reports/new/page.tsx` | Form sections reordered to match slides 1–6; slide-prefixed titles and helper descriptions; no data/calculation/preview logic changed |

### New form section order

1. **Slide 1 — Cover / Project Information** — project fields + cover image upload
2. **Slide 2 — Project Value & Value Proposition** — financial values, NILA/competitor pricing, read-only main earthwork
3. **Slide 3 — Earthwork Detail Analysis** — earthwork items table, color mode, observations
4. **Slide 4 — Risk Analysis** — risk cards with impact lines
5. **Slide 5 — Deliverables** — included deliverables + optional add-ons
6. **Slide 6 — Competitor / Feature Comparison** — comparison feature table (prices cross-referenced to Slide 2)

Report output, calculations, localStorage, and PDF export unchanged.

---

## Session: Dynamic Risk Cards (2026-07-05)

### Modified

| File | Changes |
|------|---------|
| `src/lib/report-data.ts` | `MIN_RISK_CARDS` / `MAX_RISK_CARDS`, `EMPTY_RISK_CARD`, `ensureRiskCards()` for 1–4 cards; old reports migrate via `mergeRiskCards` |
| `src/components/report/RiskCard.tsx` | Left-aligned impact section; typography scales for 1 vs 4 cards |
| `src/components/report/slides/RiskSlide.tsx` | Dynamic column layout (1 centered, 2–4 equal columns); gap adjusts by card count |
| `src/app/reports/new/page.tsx` | Add/delete risk cards (min 1, max 4) in Slide 4 form section |
| `docs/DEV_LOG.md` | This entry |
| `docs/IMPLEMENTATION_PLAN.md` | Dynamic risk cards checklist |

---

## Session: Admin Form Input Focus Fix (2026-07-05)

### Root cause

Earthwork table rows used `key={\`${row.boQ}-${i}\`}`. Typing in the BoQ field changed the React key on every keystroke, remounting the row and blurring the input.

### Fix

| File | Changes |
|------|---------|
| `src/lib/report-data.ts` | Added stable `id` to `EarthworkRow`, `EarthworkObservation`, `RiskCardData`, and `DeliverableItem`; `ensureStableId()` / `createRowId()` helpers; IDs assigned once on load/add/migration |
| `src/app/reports/new/page.tsx` | All dynamic list keys now use `row.id`; new rows get `createRowId()` at add time |

Migration runs in `mergeReportData()` on load/save only — not on each keystroke.

---

## Session: Print/PDF Right-Side Cutoff Fix (2026-07-05)

### Problem

Print used `100vw` / `100vh` scaling, which does not match the printable page area in Chrome — slides were scaled too large and clipped on the right.

### Fix

| File | Changes |
|------|---------|
| `src/app/globals.css` | Print CSS uses `@page { size: A4 landscape; margin: 0 }`, page wrappers sized to `297mm × 210mm`, canvas scaled with `--print-scale: min(297mm/1920px, 210mm/1080px)` centered via flexbox; preserves `print-color-adjust: exact` |

### Recommended print settings

- Layout: **Landscape**
- Margins: **None**
- Background graphics: **On**
- Expected result: **6 pages**, full slide visible, no toolbar

---

## Session: Print/PDF Cutoff Fix — Top-Left Scale (2026-07-05)

### Problem

Center-origin transform scaling inside `overflow: hidden` wrappers still clipped the right edge in Chrome print.

### Fix

| File | Changes |
|------|---------|
| `src/app/globals.css` | Print canvas uses `transform-origin: top left`; scaler sized to `calc(1920px * --print-scale)` × `calc(1080px * --print-scale)`; wrapper centers scaler on A4 page; safer scale `min(287mm/1920px, 200mm/1080px)` with fallback `0.565`; print `overflow: visible` on wrappers |
| `src/components/report/SlideFrame.tsx` | `print:overflow-visible` on scaler (screen still `overflow-hidden`) |

### CSS selectors updated in `@media print`

- `:root` — `--print-scale`, page dimensions
- `html`, `body`
- `.print-area`, `#report-slides`, `.min-h-screen`
- `.report-slide-wrapper`
- `.report-slide-wrapper:last-child`
- `.report-slide-scaler`
- `.report-slide-canvas`

---

## Session: Print Export — True 16:9 Slide Page (2026-07-05)

### Problem

A4 landscape with conservative safe scale (`0.565`) prevented cropping but made slides look tiny with large white margins.

### Fix

| File | Changes |
|------|---------|
| `src/app/globals.css` | `@page { size: 13.333in 7.5in }` (16:9); scaler fixed at `1280px × 720px`; canvas `scale(0.6666667)` from top-left; removed A4/mm safe-scale rules |

### CSS selectors updated in `@media print`

- `@page` — `13.333in × 7.5in`, margin 0
- `:root` — `--print-scale: 0.6666667` only
- `html`, `body`
- `.no-print`
- `.print-area`, `#report-slides`, `.min-h-screen`
- `.report-slide-wrapper` — `13.333in × 7.5in`, fills page
- `.report-slide-wrapper:last-child`
- `.report-slide-scaler` — `1280px × 720px`
- `.report-slide-canvas` — `scale(0.6666667)`, `transform-origin: top left`

### Recommended print settings

- Destination: **Save as PDF**
- Margins: **None** (if available)
- Background graphics: **On**
- Expected: **6 pages**, each 16:9, slide fills page, no crop

---

## Session: Direct Client-Side PDF Export (2026-07-05)

### Problem

Chrome Print / Save as PDF was unreliable — cropping, tiny slides, or broken layout despite multiple print CSS attempts.

### Solution

Primary export now uses client-side capture + jsPDF instead of browser print dialog.

### Packages added

- `jspdf`
- `html-to-image`

### Files changed

| File | Changes |
|------|---------|
| `src/lib/export-report-pdf.ts` | Captures each `.report-slide-canvas` (1920×1080) via html-to-image; builds 16:9 PDF (1920×1080 px pages) with jsPDF |
| `src/app/reports/preview/page.tsx` | **Download PDF** primary button; **Browser Print** fallback; loading/error states |
| `src/app/globals.css` | Removed A4/16:9 print scaling; minimal `.no-print` fallback only |
| `src/components/report/SlideFrame.tsx` | Removed print-specific Tailwind overrides |
| `package.json` / `package-lock.json` | New dependencies |

### How export works

1. Wait for fonts and slide images to load
2. For each `.report-slide-canvas`, temporarily remove preview `transform`, capture at 1920×1080 (`pixelRatio: 1.5`)
3. Add each PNG as one jsPDF page (`1920×1080` px, landscape)
4. Download as `{report title}.pdf` or `nila-cut-fill-report.pdf`

---

## Session: Supabase Integration (2026-07-09)

### Packages added

- `@supabase/supabase-js`
- `@supabase/ssr`

### New files

| File | Purpose |
|------|---------|
| `src/lib/supabase/config.ts` | `isSupabaseConfigured()`, bucket name |
| `src/lib/supabase/client.ts` | Browser Supabase client |
| `src/lib/supabase/server.ts` | Server Supabase client (cookies) |
| `src/lib/supabase/middleware.ts` | Session refresh + auth redirect |
| `src/middleware.ts` | Applies session middleware |
| `src/lib/report-service.ts` | Async report CRUD (Supabase + localStorage fallback) |
| `src/lib/report-assets.ts` | Upload data-URL images to Storage on save |
| `src/app/login/page.tsx` | Email/password sign-in |
| `src/app/auth/callback/route.ts` | OAuth / magic-link code exchange |
| `supabase/schema.sql` | Tables, RLS, storage bucket policies |

### Modified files

| File | Changes |
|------|---------|
| `src/lib/report-storage.ts` | Added `status` field (`draft` \| `final`) |
| `src/components/dashboard/DashboardReportManager.tsx` | Async report-service; draft badge; sign out; cloud sync message |
| `src/app/reports/new/page.tsx` | Async load/save; **Save Draft** button |
| `src/app/reports/preview/page.tsx` | Async load from Supabase |
| `src/components/report/SlideImage.tsx` | `crossOrigin` for remote URLs (PDF export) |
| `src/lib/export-report-pdf.ts` | Unchanged (remote images use `crossOrigin` on `SlideImage`) |

### Auth & data model

- Middleware redirects unauthenticated users to `/login`
- Only users listed in `admin_users` can read/write reports (RLS via `is_admin()`)
- Reports stored in `reports` table (`data` jsonb, `status` draft/final)
- Images uploaded to `report-assets` Storage bucket on save; public URLs in jsonb
- Falls back to localStorage when env vars are missing

### Setup (Supabase Dashboard)

1. Run `supabase/schema.sql` in SQL Editor
2. Enable Email auth (Authentication → Providers)
3. Create a user (Authentication → Users)
4. Whitelist admin:
   ```sql
   insert into public.admin_users (user_id, email)
   select id, email from auth.users where email = 'your@email.com';
   ```

### Env vars (`.env.local`)

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

No service role key in the app.
