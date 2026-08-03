# DEV_LOG — NILA Report Builder MVP

## Session: Full Cut & Fill Stabilization, Starter Template, and Truck Trips (2026-07-25)

### Completed

- Fixed three `react-hooks/set-state-in-effect` lint errors without disabling
  the rule, and removed the unused `mergeArray` helper.
- Standardized net-volume display as a positive magnitude followed by its
  classification (for example `78,997.01 m³ Cut`).
- Replaced the blank new-report body with a seven-section starter structure
  modeled on the reference A4 report. Empty engineering content remains
  editable and is never fabricated.
- Added the typed `truck_trip_table` component with editable truck type,
  capacity, and calculation-method source.
- Truck trips use the confirmed formula `ceil(abs(volume) / capacity)` for cut
  and fill rows; missing volume or invalid capacity renders as empty.
- Added normalization and mutation coverage so older reports remain readable
  and the new component persists through localStorage/Supabase JSON.
- Made production builds network-independent by using the bundled LINE Seed
  Sans TH font instead of fetching a Google font during compilation.
- Configured the project as Turbopack's explicit root; the unrelated external
  lockfile remains untouched.
- Completed the Stage 1 interval-source model and CSV mapping for interval cut
  and fill, with running cumulative cut/fill/net calculations.
- Added editable method-selection, method variance, BOQ difference/variance,
  ranked intervals, and cut/fill timeline automation.
- Completed the component palette: Markdown free text, project/spec tables,
  KPI cards/groups, sortable generic tables, charts, timelines, process flows,
  single/pair images, approval rows, deliverables with thumbnails, and page
  breaks.
- Added native drag-and-drop for palette insertion, component movement within
  and across sections, section reordering/renumbering, and a live 210×297 mm
  canvas beside the palette.
- Added debounced autosave while retaining explicit Save, plus editable
  header/footer/page-number settings.
- Extended Supabase asset persistence to image pairs and deliverable
  thumbnails.
- Browser-tested report creation, default population, autosave, CSV column
  mapping/preview/import, station automation, measured A4 pagination, and test
  cleanup in localStorage fallback mode.

### Verification

- `npm run lint`
- `npx tsc --noEmit --incremental false`
- `npm run build`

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

---

## Session: Direct A4 Widget Editing and Reference Visual System (2026-07-25)

### Problems fixed

- Dropped components were rendered as read-only output while their inputs were
  hidden in a separate editor below the paper.
- Existing components could not be arranged from the A4 workspace.
- The final report used generic application cards instead of the supplied
  NILA technical-report visual language.

### Interaction changes

- The A4 canvas is now the primary body-building workspace.
- Clicking a palette item adds it to the active section; native drag-and-drop
  remains available for precise placement.
- Newly added widgets are selected automatically.
- The sticky widget inspector exposes every type-specific field, including the
  Free Text Markdown textarea.
- Selected widgets have visible drag, move-up, and move-down controls.
- Dropping on a widget inserts before it; the final drop slot appends.
- Full, half, and third widths use an ordered six-column widget grid.
- Section configuration is retained under collapsed advanced settings instead
  of duplicating the main component editor below the paper.

### Report design changes

- Large green section numerals and titles with technical divider rules.
- Dense two-column project facts with ruled rows.
- Pale-green method panels with cut, fill, and net KPI cards.
- Red cut and green fill emphasis.
- Matching BOQ comparison panels, callouts, and technical table headers.
- The measured A4 renderer and body canvas share the same component design
  system, including the new section opening style.

### Validation

- `npm run lint -- --max-warnings=0`
- `npx tsc --noEmit`
- `npm run build`
- Browser-tested localStorage fallback flow:
  - created a Full Cut & Fill report;
  - added and auto-selected a Free Text widget;
  - edited Markdown and confirmed live canvas rendering;
  - moved the widget up and confirmed the reverse control became available;
  - changed the widget to half width and confirmed the six-column span;
  - opened measured A4 preview and confirmed persisted content and new visuals;
  - confirmed no browser runtime errors.

---

## Session: Stable Development Runner (2026-07-25)

### Runtime failure

The Turbopack development cache contained mixed project roots and referenced a
generated `@swc/helpers-*` external that no longer existed. Rebuilding the
cache exposed a second macOS watcher failure (`EMFILE`), which prevented route
compilation and returned 404 pages.

### Fix

- `npm run dev` now uses Next.js Webpack mode with Watchpack polling.
- Development output is isolated in `.next-dev` so production builds in
  `.next` cannot invalidate a running development bundle.
- `.next-dev` is ignored by Git and included in TypeScript's generated-type
  paths.
- `next.config.ts` reads the development output directory from
  `NEXT_DIST_DIR`; normal production builds still use `.next`.

### Validation

- Clean development compilation served `/dashboard` and the Full Cut & Fill
  editor successfully.
- Browser rendering completed without the SWC runtime exception.
- Browser console contained no errors.

---

## Session: Figma System Integration and A4 Template Refresh (2026-07-26)

### Integrated product shell

- Rebuilt the sign-in screen as the supplied split NILA engineering layout,
  using the project route map and local brand assets.
- Added the dark-blue dashboard navigation, report statistics, search/filter
  tools, and differentiated Pre-Analysis and Full A4 creation cards.
- Reworked the Full Cut & Fill editor header and sticky Facts/Body workflow
  controls to match the Figma application shell.
- Added a report-validation drawer for missing identity, station, volume, and
  visible-layout data.

### Builder usability

- Preserved the structured Facts plus direct-on-paper Body concept.
- Reduced Body chrome, widened the workspace, made the palette collapsible,
  and kept the selected-widget inspector visible on large screens.
- Kept click-to-add, exact-position drag/drop, automatic selection, editable
  Free Text Markdown, width controls, and both canvas and inspector move
  controls.
- Styled the live editor canvas as a focused technical document workspace.

### Report design

- Rebuilt the cover around the supplied template: grayscale route map,
  green title field, bilingual title, route chips, station range, survey
  distance/date, and prepared-by metadata.
- Added the dark preview viewer with section navigation and print readiness.
- Updated project summaries, technical tables, KPI panels, and cut/fill
  semantics to the reference green/orange report language.
- Refined running headers and section openings while retaining measured A4
  pagination and browser-native PDF printing.

### Runtime and validation

- Production builds now use the stable Webpack path, matching the isolated
  Webpack development runner and avoiding the stale Turbopack SWC helper issue.
- `npm run lint -- --max-warnings=0`
- `npx tsc --noEmit`
- `npm run build` (`next build --webpack`)
- Reference PDF pages rendered successfully with Poppler for visual comparison.

### Body builder correction

- Replaced the breakpoint-dependent three-column layout with a stable,
  canvas-dominant two-column builder.
- The left rail now contains Components and Properties tabs in one sticky tool
  panel; selecting or adding a widget opens its editable properties.
- The right workspace owns the layout controls and full A4 canvas, preventing
  the collapsed palette from becoming a blank full-width row.
- Added a shared NILA running page header to both editable A4 sheets and final
  measured pages, including project/route text, divider, and page number.

### Canvas editing and visual cleanup

- Added 50%–140% canvas zoom with increment, decrement, and 100% reset controls.
- Text-based widgets can now be edited directly on the selected A4 canvas:
  Heading, Free Text, Note, Finding, and Recommendation.
- Changed editable and measured A4 content padding to 30px.
- Section openings now stack the bold section number above the bold title.
- Removed component corner rounding and capped builder/editor surface rounding
  at 5px; removed editor and paper drop shadows.
- Removed the running header's horizontal rule and set 10px spacing on both
  sides of the metadata/page-number divider.
- Simplified Builder Tools with search, collapsible semantic groups, item
  counts, compact drag rows, and a separate Properties mode.

### Selection and editable pagination refinement

- Selected widgets keep their report appearance; text is edited with in-place
  content-editable regions instead of replacement form boxes.
- The selected-widget drag handle now remains draggable, while move-up and
  move-down controls continue to reorder across page boundaries.
- Clicking paper, headers, drop zones, or the canvas background clears the
  current component selection.
- The editable canvas now creates continuation A4 sheets and moves whole
  components forward when the current page capacity is exhausted.
- Section number/title typography is 35px/25px, bold, with 30px line height.
- The section divider is 2px with 30% green opacity.
- Added compact semantic icons to every Builder Tools component row.

### Editing focus, gesture zoom, and safe keyboard deletion

- Content-editable widgets now receive a blue editing outline distinct from
  the green selected state, and the outline clears when editing ends.
- Trackpad pinch gestures use the same bounded 50%–140% canvas zoom state;
  ordinary two-finger scrolling remains unchanged.
- Backspace on a selected component opens a compact warning dialog rather than
  deleting immediately.
- Backspace remains native while focus is inside content-editable text, inputs,
  textareas, or selects.
- The dialog supports backdrop cancellation and explicit Cancel or light-red
  Delete actions; confirmed deletion clears selection and editing state.

### Thai component specification pass

- Added Regular, Medium, Semi bold, and Bold controls to Heading properties;
  the chosen weight is preserved in direct-on-canvas editing and final output.
- Rebuilt Project Info as a Thai, heading-inclusive component with no legacy
  top rule, English title, or source label.
- Added three selectable Project Info layouts: project overview, survey scope,
  and cut/fill distribution. Each layout uses a purpose-specific Thai fact
  table and the linked project route visual.
- Restyled the existing Volume KPI widget as the supplied Thai Average End
  Area panel with cut, fill, and net cards, plus its explanatory note.
- Increased Project Info pagination estimates by layout so taller survey and
  distribution variants advance to continuation pages cleanly.
- Validation: strict ESLint, TypeScript, production Webpack build, and
  `git diff --check` all pass.

### Canvas density and pagination calibration

- Dampened trackpad pinch zoom by accumulating small gesture deltas and applying
  capped 2.5% adjustments instead of changing zoom by 5% for every wheel event.
- Removed the editable widget wrapper's 8px padding and layout-affecting border;
  selection and editing now use non-layout outlines around the report content.
- Recalibrated Project Info heights by layout and survey-segment count, reduced
  the single-method Volume KPI estimate, and aligned first-page capacity with
  the actual 30px A4 content area.
- This prevents the survey-scope variant from prematurely moving every
  following component to a continuation page while visible space remains.

### Facts intake workflow derived from reference reports

- Reviewed all 45 pages across the completed Ubon report and reusable report
  template, including calculation setup, station tables, QA and deliverables.
- Set trackpad pinch zoom to the midpoint between the original and damped
  behavior: 2.5% per gesture event.
- Added client, flight-restriction and factual project-note fields.
- Added a raw Source Data Register with report-derived source categories,
  expected formats and expected/received/imported/reviewed statuses.
- Added Survey & Calculation Setup for surfaces, software, coordinate system,
  vertical datum, AEA interval and volume unit.
- Added objective Survey Quality Control fields for RMSE Z, check points,
  accuracy class, standard and review status.
- Preserved CSV station import as the directly structured import path while
  tracking DWG, TIF, LAS/LAZ, SHP, PDF, BOQ and media sources for traceability.
- Documented the authoritative Facts, automated derivations and analyst-authored
  Body boundary in `docs/FACTS_DATA_WORKFLOW.md`.

### Thai Facts UX and hierarchy pass

- Translated the Facts tab, validation messages, autosave actions, field labels,
  helper text, CSV import flow, source statuses, station tables and QA controls
  into Thai while retaining established technical terms where useful.
- Added a six-item in-page navigation strip for project, source files,
  calculation setup, survey ranges, results and quality control.
- Added a consistent inline SVG icon system for workflow, section context,
  source files, survey ranges, calculations and QA without adding a dependency.
- Consolidated Survey Scope and Survey Segments into one task-oriented section.
- Consolidated volume methods and BOQ comparison into one results section.
- Collapsed source-file records and survey-segment details by default to reduce
  initial cognitive load while keeping status and key context visible.
- Removed competing panel treatments in favor of one section hierarchy,
  restrained borders and contextual color reserved for status and meaning.

### A4 bottom inset and Project Info typography

- Reduced the first editable A4 page capacity to preserve the full 30px bottom
  inset after the running header and section opening.
- Recalibrated the survey-scope Project Info estimate so a following Heading
  advances to a continuation page instead of entering the protected margin.
- Set the Project Info heading to 16pt bold with 20pt line height.
- Set Project Info table labels and values to 12pt with 16pt line height in
  both the editable canvas and final shared renderer.

### Project Info table emphasis and proportion

- Bolded structural value lines such as `ช่วงที่ 1`, `เริ่มต้น` and `สิ้นสุด`
  while keeping measurement values at regular weight.
- Changed coordinate display to a compact single-line
  `Latitude: … | Longitude: …` format.
- Changed the Project Info table/image split from 50/50 to 56/44 so the table
  has more reading width and coordinate pairs are less likely to wrap.
- Reduced detailed segment start/end blocks to 9pt with 12pt line height while
  retaining 12pt typography for the main table.
- Removed the blank line between consecutive survey-range summaries so
  `ช่วงที่ 1` and `ช่วงที่ 2` remain visually grouped without excess space.
- Applied the compact 9pt/12pt-line-height treatment to the combined
  `ช่วงสำรวจ` summary as well as the individual start/end detail rows.
- Rendered survey groups as structured blocks with an exact 10px gap before
  each subsequent `ช่วงที่` or `สิ้นสุด` group.
- Set the A4 section title to 25pt with 30pt line height across the Body
  Builder, measured preview/export, and continuous rendering paths. The
  editable title field continues to auto-grow when the title wraps.
- Applied the Body Builder title typography as an explicit editable-control
  style so the global form-control `font` shorthand cannot reset the canvas
  title to the inherited default size or weight.

### Figma-to-canvas component height alignment

- Replaced fixed Body Builder pagination assumptions with hidden A4-width DOM
  measurements for every visible component. Pagination now uses the component's
  rendered height and falls back to the legacy estimate only during the first
  measurement pass.
- Reduced Project Info table row padding from 10px to 6px per side while
  retaining the requested 10px separation between structural survey groups.
- Kept start/end detail copy at 9pt and rendered coordinate pairs at a compact
  8pt/10pt on one line, matching the Figma hierarchy and preventing four
  avoidable wrapped lines from lengthening the component.

### Facts-linked component automation and safe customization

- Added an additive component Facts-binding model with `linked`, `customized`
  and `manual` states, a stable preset identifier, and granular field
  overrides. Existing schema-version-1 reports are normalized into the model
  without discarding authored component content.
- Added a component binding registry that exposes contextual source presets in
  Properties. Volume Summary now supports method plus cut/fill/net/all presets;
  BOQ supports combined, cut, fill, difference and variance views; Project
  Summary, Station Table, charts, rankings, timelines and truck trips expose
  their applicable Facts scopes.
- Added Facts-backed KPI presets for project metrics, survey quality and source
  dataset workflow status, while retaining a manual KPI mode.
- Added a compact Content Source panel with Linked/Customized/Manual status,
  an explicit Apply action, missing-Facts guidance, generated-value inspection,
  per-field Restore and Restore All actions.
- Added a gentle customization modal before the first edit to a generated
  value. Customization creates a field-level override so all untouched values
  continue updating from Facts.
- Project, Volume and BOQ renderers resolve field overrides consistently in the
  Body Builder, measured Preview A4 and export paths.
- Improved Builder/Preview parity by excluding hidden widgets from Builder page
  packing, keeping headings with their following component, using measured
  component heights, and moving builder-only drop targets out of report flow.

### Generic component library and direct canvas editing

- Mapped the supplied `Components.pdf` reference library to the report
  builder's reusable primitives and added ready-to-use palette presets for
  survey setup, calculation summary, segment summary, method comparison,
  earthwork distribution, cut/fill classification, highest cut/fill, mass
  balance, quality summary, truck-trip rationale and area overview.
- Kept every preset as native editable report data. Admins can change table
  headings, columns, rows, totals, KPI labels/values/units, and narrative or
  callout copy from Properties instead of receiving flattened artwork.
- Refined data tables, stat cards, timelines, process flows, image pairs,
  callouts and deliverables to match the supplied square-cornered component
  language, restrained pastel fills, colored header bands and report-safe
  typography.
- Changed canvas interaction to a two-stage model: single-click selects without
  changing the component's appearance; double-click enters direct editing for
  headings, free text, notes, findings, recommendations, table titles/headers/
  cells/totals, KPI labels/values/units/tags, process-step labels/descriptions,
  and deliverable title/description/link labels.
- Preserved the selected component's drag handle and Properties workflow while
  showing a blue editing outline during in-canvas text editing.

### In-canvas editing interaction hardening

- Removed forced focus on the first editable field. Initial caret placement now
  resolves from the user's exact double-click coordinates, including separate
  title and body regions inside findings, recommendations and notes.
- Persisted heading, narrative and callout edits continuously during input so
  clicking outside cannot restore placeholder/default content before blur.
- Protected text-selection gestures that begin inside a component: releasing
  the pointer outside the component no longer deselects it or exits editing.
- Added heading-scoped automatic numbering for findings and recommendations.
  Sequences reset at each Heading component and section boundary, while an
  optional Properties override supports authored labels.
- Applied resolved callout numbering consistently to Body Builder, continuous
  preview and measured A4 preview.
- Added the Delete key as a component-removal shortcut and moved confirmation
  autofocus to the destructive Delete action, so Enter confirms deletion while
  Escape still cancels.

### Empty in-canvas text runtime fix

- Fixed the React DOM `removeChild` `NotFoundError` triggered when an admin
  deleted every character from a canvas-editable field.
- Replaced React-managed text children inside every `contentEditable` element
  with a shared browser-owned editable surface. React receives live value
  updates but no longer reconciles text nodes that the browser mutates.
- Applied the safe editing surface to headings, narratives, callouts, KPI
  fields, table titles/headers/cells/totals, process-flow copy and deliverable
  copy so empty-to-new-text editing behaves consistently across components.

### Continuation, both-method volume and Finding visual alignment

- Removed the `Continued · …` strip, its horizontal rule and its reserved
  vertical space from continuation pages in both Body Builder and measured A4
  preview.
- Replaced the two stacked summaries used by Volume Summary's `Both methods`
  option with a single comparison composition. Cut, fill and net now render as
  equation-style Average End Area minus Surface to Surface rows with a
  calculated absolute difference and a contextual comparison note.
- Preserved the existing single-method KPI summary when Average End Area or
  Surface to Surface is selected independently.
- Restyled Finding as the compact reference component: pale-green surface,
  small numbered green square, title on the same row and tighter narrative
  spacing.
- Changed generated finding/recommendation sequence labels from zero-padded
  values to `1`, `2`, and so on while continuing to respect authored overrides.

### Finding placeholders, editing lock and modifier-drag duplication

- Reduced the Finding number badge to a compact 20px square, set its title to
  13px and body to 12px, and tightened body line height to 1.4.
- Replaced clean Finding/Recommendation fallback copy with non-persisted
  `Title` and `Body` placeholders using italic placeholder color.
- Added field-level canvas placeholder behavior: focusing one empty field hides
  only that placeholder while other empty fields remain visible.
- Locked component movement while in-canvas editing is active. Root dragging,
  the drag handle, and move-up/move-down controls are all disabled until
  editing ends.
- Added component duplication via Option-drag on macOS and Alt/Ctrl-drag on
  Windows/Linux. Copies receive a new component ID while preserving authored
  content and presentation settings.
- Added text-selection cursors during editing and copy cursors/native copy drag
  feedback while a duplication modifier is held.

### Editing-state drag lock, cut/fill-only volume and inline bold

- Kept the component editing state active across internal field blur. Clicking
  blank space beside editable text no longer remounts the component as
  draggable; editing ends only through an explicit outside selection.
- Applied a 1px corner radius to the compact Finding number badge.
- Added the `ทั้งสองวิธี ตัด ถม` Facts preset to Volume Summary. It compares
  both methods while omitting the net-volume row and net override fields.
- Added Cmd+B on macOS and Ctrl+B on Windows/Linux for selected canvas text.
  Bold is stored as portable Markdown, displayed as live `<strong>` formatting
  while editing, and rendered consistently in headings, narratives, callouts,
  KPI cards, generic tables, process flows and deliverables.

### Recommendation alignment, pagination backfill and automatic bullets

- Removed the visible `Drop here to place before the next page` overlay. The A4
  paper remains a drop target without adding builder UI to the report surface.
- Increased continuation-page packing from the earlier conservative 900px
  budget to the measured 945px content region, allowing compact Findings to use
  visibly available paper before a following heading/component group advances.
- Rebuilt Recommendation to match the supplied reference: muted mint title
  band, compact green numbered badge, dark 13px title and pale-green 12px body
  band with clean `Title`/`Body` placeholders.
- Normalized numeric callout labels at render time so legacy/manual `01` values
  display as `1` while non-numeric authored labels remain unchanged.
- Added automatic bullet creation in canvas rich text. Typing `-` + Space or
  `•` + Space at the beginning of a line starts a visible unordered list and
  persists it as portable Markdown bullet syntax.

## Session: Component Library Hierarchy Refresh (2026-07-28)

### Builder Tools component tab

- Reorganized the 33-component palette into two clear libraries: `General`
  building blocks and components generated `From Facts`.
- Replaced the oversized Facts & Analysis bucket with task-based subsections:
  Project & methodology, Volumes & comparisons, Earthwork insights, and
  Station & logistics.
- Grouped general components into Text & callouts, Tables & metrics, Images &
  media, Workflow & sign-off, and Page structure.
- Added Figma-inspired section headers with contextual icons, descriptions,
  item counts, and compact disclosure controls.
- Added visible per-component descriptions and Facts badges without changing
  existing click-to-add or drag-to-place behavior.
- Made search global across both component libraries and added a clearer empty
  state and result count.
- Kept the search, source switcher, and usage guidance sticky while the
  component list scrolls.

### Verification

- Confirmed every palette item is assigned to exactly one discoverable
  subsection.
- `npm run lint` passes.
- `npm run build` passes with the existing Next.js middleware deprecation
  warning only.

## Session: Resizable Builder Tools (2026-07-28)

### Adjustable, responsive sidebar

- Made the complete Builder Tools column resizable from 240px to 520px using a
  visible right-edge drag handle.
- Added keyboard resizing with Left/Right arrows, Home/End limits, and
  double-click reset to the 270px default.
- Kept the mobile layout single-column and hid the desktop resize control below
  the tablet breakpoint.
- Added container-responsive component rows: the palette changes from one
  column to two columns when the widened tools panel has enough usable space.

### Unified scrolling

- Removed the component-list and properties-panel height caps and nested
  overflow regions.
- Removed the wheel-event interception that redirected scrolling into the
  Builder Tools panel.
- The complete editor now follows the page's primary scroll instead of creating
  a second scroll context inside the sidebar.

## Session: Bounded Builder Workspace and Sidebar Polish (2026-07-28)

### Builder Tools hierarchy

- Simplified the panel header to one bold, zero-tracking `Builder Tools` label
  and removed the secondary `Add and edit` heading.
- Added an 8px tab-group treatment for Components and Properties with
  proportionate inner corners.
- Replaced the undersized search glyph with an 18px magnifying-glass icon and
  reduced the search placeholder size.
- Removed the default click/drag guidance, parent-group item-count bubbles, and
  added clearer left indentation to child components.
- Darkened parent-group hover feedback while preserving the existing component
  library hierarchy and responsive columns.

### Fixed-height editing workspace

- Moved Layout Workspace into the left column directly below Builder Tools and
  removed its heading letter spacing.
- Bounded the body-builder height to the remaining viewport and assigned
  independent overflow behavior to the complete left workspace and A4 canvas.
- Enabled two-axis canvas scrolling with overscroll containment so wheel and
  trackpad movement no longer scroll the document or hide the tools panel.
- Kept the zoom control anchored inside the visible canvas corner while pages
  move beneath it.
- Preserved sidebar width resizing across Builder Tools and Layout Workspace.

### Warning dialog

- Added consistent 8px corner radii to the delete dialog, warning icon, Cancel
  button, and Delete button.

### Verification

- `npm run lint` passes.
- `npm run build` passes with the existing Next.js middleware deprecation
  warning only.
- Browser verification reached the local authentication boundary; the
  authenticated builder route was not available in the in-app browser session.

## Session: Unified Editor Header and Full-Height Workspace (2026-07-28)

- Consolidated the project identity, Facts/Builder tabs, save state,
  validation, manual save, and A4 preview into the dark application header.
- Removed the duplicate white navigation/action bar and the bottom autosave
  guidance strip.
- Converted the editor shell to a viewport-height flex layout so the active
  editor uses all remaining space beneath the header.
- Rebuilt the body builder as one independently scrolling left workspace for
  Builder Tools and Layout Workspace, plus one full-height right canvas
  workspace.
- Removed the grid-row sizing conflict that could collapse Builder Tools and
  excessively narrow Layout Workspace content.
- Added narrow-sidebar responsive rules so Layout Workspace actions stack
  cleanly when the user reduces the tool-panel width.

## Session: Bounded Canvas Navigation and Advanced Settings Modal (2026-07-28)

- Removed the NILA logo and secondary structured-report label from the editor
  navigation, leaving the report title and Draft status.
- Reduced the Facts and Builder navigation controls.
- Moved validation and manual-save actions into compact controls at the
  top-right of the live canvas, matching the zoom control height and type size.
- Removed the instructional paragraph from the canvas header.
- Extended canvas zoom down to 10%.
- Added finite invisible margins around the report pages so users can pan in
  every direction without creating an infinite workspace.
- Added one-time canvas centering when the hidden Builder tab first becomes
  visible.
- Hid canvas and left-workspace scrollbars while retaining wheel, trackpad, and
  keyboard scrolling.
- Removed horizontal overflow from Builder Tools and moved its resize handle
  inside the panel boundary.
- Replaced the space-consuming Advanced Section Settings panel with a compact
  bottom-left canvas button and scrollable modal.
- Separated the Builder Tools resize handle from the scrolling content layer,
  removed its full-height vertical rail, and positioned the three-dot handle
  halfway across the sidebar boundary without restoring horizontal overflow.

## Session: Consolidated Advanced Layout Controls (2026-07-28)

- Removed the separate Layout Workspace card from the Builder Tools column.
- Moved section creation and page header, footer, and number visibility
  controls into the Advanced Settings modal.
- Moved the Advanced Settings trigger into the canvas toolbar beside
  validation and save.
- Forced all canvas toolbar controls to render at a true 12px type size.
- Hardened Builder Tools resizing so cursor and text-selection state are
  restored after pointer cancel, window blur, tab visibility changes, and
  component unmount.

## Session: Compact Full-Height Builder Tools (2026-07-28)

- Reduced and force-normalized typography for Components, Properties, General,
  From Facts, Facts, and Report Builder navigation controls.
- Removed component totals from the General and From Facts source tabs.
- Made Builder Tools fill its complete column and own a single vertical,
  scrollbar-free scroll region.
- Changed palette categories to load collapsed unless a search query needs to
  reveal matching components.
- Rebalanced the component search field with a larger icon, compact true-size
  text, and consistent control padding.
- Standardized Builder Tools and the canvas workspace to 5px corner radii.

## Session: Palette Polish and Stateful Autosave Control (2026-07-28)

- Removed the component-library search-result sentence and tightened the gap
  between the search icon and its placeholder.
- Removed the extra left indentation from expanded component groups, enlarged
  their disclosure arrows, and added breathing room below Page Structure.
- Preserved each source component's corner radius in both palette and canvas
  drag previews.
- Replaced the separate save-status sentence and manual-save text button with
  one icon control that communicates unsaved, saving, saved, and failed states.
- Kept the existing 900 ms autosave debounce and made the icon button available
  for an immediate manual save or retry.
- Replaced the editor back arrow with a Home icon linked to the dashboard.

## Session: Navbar Cloud Save and Properties Hierarchy (2026-07-28)

- Moved the save control from the canvas toolbar into the navbar beside the A4
  preview action and redesigned it as a cloud-status button.
- Kept distinct unsaved, saving, saved, and failed visual states while
  retaining immediate manual save and debounced autosave behavior.
- Added balanced horizontal padding to expanded palette components and reduced
  title-to-description spacing across parent and child entries.
- Simplified the Selected Widget header by removing its enclosing border,
  corner radius, metadata line, and decorative letter spacing.
- Compacted and normalized inspector actions, fields, labels, and responsive
  widths; temporarily hid width and final-report visibility controls.
- Made Delete Widget full width and increased the space beneath Page Structure.

## Session: Properties Panel Consistency Pass (2026-07-28)

- Standardized Move Up and Move Down actions to the same compact, bold type
  scale as the Components and Properties tabs.
- Simplified selected-heading labels to the component type and normalized
  inspector select-arrow spacing.
- Corrected linked-Facts content cards to use the full inspector width,
  removed Content Source letter spacing, and added compact corner radii to
  Apply Content and generated-value Edit actions.
- Made Apply Content contextual: it appears only when the selected Facts
  preset differs from the content already applied to the widget.
- Standardized every Delete Widget action as a full-width sticky inspector
  footer with a pale-red default state, darker hover state, and balanced
  vertical padding.
- Changed the navbar save control to a stable white surface whose cloud icon
  alone communicates unsaved, saving, saved, or failed status.
- Shortened figure-upload guidance and removed internal storage paths from the
  user-facing properties panel.
- Reorganized Generic Data Table properties into a single-column hierarchy and
  clarified that the optional totals field is a manually entered footer row,
  with one pipe-separated value per table column.
