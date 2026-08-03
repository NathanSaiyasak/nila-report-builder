# NILA Report Builder — Implementation Plan

## Full Cut & Fill Report — Complete System

- [x] Two report types share dashboard CRUD and persistence
- [x] Typed facts, ordered sections, and flat ordered components
- [x] CSV station import with mapping, validation, preview, append/replace
- [x] Measured A4 portrait preview and browser print/PDF support
- [x] Default seven-section report template for newly created reports
- [x] Positive net-volume magnitude with Cut/Fill classification
- [x] Editable truck type/capacity and truck-trip table using `ceil(volume / capacity)`
- [x] ESLint, TypeScript, and production-build stabilization
- [x] Station interval cut/fill inputs with cumulative cut/fill/net automation
- [x] Method and BOQ difference/variance population
- [x] Ranked top-five intervals and segmented cut/fill timeline
- [x] Generic sortable data table and independent KPI cards/groups
- [x] Process-flow diagram, image pairs, and deliverable thumbnails
- [x] Markdown rich free-text blocks
- [x] Drag-and-drop palette, cross-section movement, and live A4 canvas
- [x] Automatic section renumbering after reorder
- [x] Debounced autosave with explicit Save fallback
- [x] Durable Supabase uploads for figures, image pairs, and thumbnails

### Calculation rules

- Interval net = interval cut − interval fill.
- Cumulative cut/fill are running sums when both source interval cells exist.
- Cumulative net = cumulative cut − cumulative fill.
- Positive net is Cut; negative net is Fill; output always shows magnitude.
- Method variance = `(comparison − baseline) / abs(baseline) × 100`.
- BOQ difference = calculated LiDAR value − BOQ value.
- Truck trips = `ceil(abs(volume) / capacity)`.
- Missing required inputs remain empty and editable.

## Phase 1: MVP ✅

Core app built — dashboard, form, preview, 6-slide report, browser PDF export.

## Phase 1.5: Stabilization & Polish ✅

(See DEV_LOG.md for details — print CSS, form sections, calculation safety)

## Phase 1.6: Brand & Visual Polish ✅

### Brand assets
- [x] `NilaLogo` component using `public/brand/nila-logo.svg`
- [x] Text fallback: "NILA Solutions" if logo missing

### Slide design improvements
- [x] Consistent report header (blue accent bar + logo)
- [x] Premium cover slide (blue panel + map placeholder)
- [x] Value slide dashboard layout (large total + VP cards)
- [x] Earthwork slide (highlighted main row + CSS donut chart)
- [x] Risk slide (3 structured risk cards)
- [x] Deliverables slide (included vs optional, preview placeholders)
- [x] Comparison slide (NILA highlighted as recommended)

### Logo instructions
Replace `public/brand/nila-logo.svg` with your official logo file. No code changes needed.

## Phase 1.7: Figma-Match Pass ✅

### Font
- [x] LINE Seed Sans TH via `next/font/local`
- [x] Font files in `public/fonts/line-seed-sans-th/`
- [x] Noto Sans Thai fallback

### Canvas system
- [x] Fixed 1920×1080 internal slide size
- [x] Scaled preview in browser
- [x] Full-page landscape print output

### Slide Figma matching
- [x] Cover — blue panel + map placeholder
- [x] Value — solid metric cards + value proposition section
- [x] Earthwork — overview + table + donut + observations
- [x] Risk — 3 red-header problem/solution/result cards
- [x] Deliverables — included vs optional two-column layout
- [x] Comparison — feature table + pricing cards

### Design references
PNG files in `docs/design-reference/` used as visual source of truth.

## Phase 1.8: Client-Ready Editable Content ✅

### Cover image
- [x] Upload map/route image on form
- [x] Stored as data URL in localStorage
- [x] Shown on cover slide (object-fit: cover)

### Editable content
- [x] Earthwork observations (2 cards)
- [x] Risk cards (3 cards, full edit)
- [x] Deliverables — included (3) + optional (6) with preview images

### Image handling
- [x] PNG / JPG / WebP upload
- [x] Preview + remove on form
- [x] Graceful fallbacks if no image

### MVP limitation
Images in localStorage are temporary and limited in size (~5 MB total). Not suitable for many large images. Database storage planned for Phase 2.

## Phase 1.9: Report Manager (localStorage) ✅

### Dashboard
- [x] List all saved reports with title, route, contractor, last updated
- [x] Create New, Edit, Preview, Duplicate, Delete actions
- [x] Delete confirmation dialog

### Multi-report storage
- [x] `report-storage.ts` with full CRUD
- [x] Form and preview use `?id=` query parameter
- [x] Legacy single-report data auto-migrates

### Limitation
Reports saved in browser localStorage only — same computer/browser. Supabase can replace this in Phase 2.

## Phase 1.12: Risk Impact Lines & Dynamic Observations ✅

### Slide 4 — 3-line impact structure
- [x] Risk cards support `impactLine1`, `impactHighlight`, `impactLine3`
- [x] Legacy `impact` field migrates to `impactHighlight`
- [x] Impact highlight remains 36px blue; lines 1 & 3 use body text sizing
- [x] Empty lines hidden without awkward spacing

### Earthwork Observations — dynamic array
- [x] `earthworkObservations: { title, body }[]` replaces fixed form fields
- [x] Add Observation / Delete (minimum 1 required)
- [x] Legacy observation fields migrated on load
- [x] Slide 3 renders all observations; scrollable area for 3+

## Phase 1.11: Admin Form & Connected Report Behavior ✅

### Form improvements
- [x] Removed District / Area input (field kept optional in data model for backward compatibility)
- [x] Kilometer range — single flexible textarea (`kilometerRange`); legacy `startKm`/`endKm` migrated on load
- [x] Financial inputs — text fields with comma parsing (no number spinners)
- [x] Main Earthwork Name/Value — read-only, auto-calculated from largest earthwork row
- [x] Earthwork Items — Add Item / Delete row; variable row count
- [x] Earthwork colors — auto-generate or manual hex per row

### Slide updates
- [x] Cover — displays `kilometerRange` (with legacy fallback)
- [x] Slide 2 — brown metric card `#A1734C` / `#765234`; value prop cards `#F2F2F2` without shadow
- [x] Slide 3 — dynamic donut/legend/highlight colors; BOQ column widened slightly
- [x] Calculations — main earthwork derived from earthwork rows at render time

### Data migration
- [x] `mergeReportData()` provides defaults for new fields on old localStorage reports
- [x] `enrichReportData()` syncs derived main earthwork before save/preview

## Phase 1.10: PDF & Figma Design-Match Pass ✅

### PDF export fixes
- [x] Print scaling decoupled from browser preview (CSS variable for screen only)
- [x] Removed conflicting print CSS that centered slides and broke page fill
- [x] Each slide = exactly one landscape page, top-left scale to fit viewport
- [x] Toolbar hidden via `.no-print`; preview page padding removed in print

### Slide design improvements (vs Figma references)
- [x] Cover — wider blue panel (46%), larger title (64px), darker highway box, rectangular footer pills
- [x] Value — taller metric cards with full-width footer badges, larger numbers (52px)
- [x] Earthwork — larger table (16px), highlighted main row with left border, bigger donut chart
- [x] Risk — larger headers/body text, more padding, clearer problem/solution/result sections
- [x] Deliverables — gray section containers, larger preview boxes, better two-column balance
- [x] Comparison — larger table (16px), stronger NILA column highlight, bigger pricing cards

### Remaining visual differences from Figma
- Map callout boxes on cover (coordinate labels) not implemented — requires custom overlay data
- Figma uses custom icons; app uses emoji placeholders
- Deliverables left column in Figma uses a 2+1 card layout; app uses stacked full-width rows
- Gold medal badge on NILA pricing card is simplified (checkmark circle)
- Exact font weights may differ slightly from Figma export

### How to test PDF accuracy

1. Open **http://localhost:3000/dashboard**
2. Open a saved report → **Preview**
3. Click **Print / Save as PDF**
4. In print dialog: **Landscape**, **No margins** (or Minimum)
5. Confirm: **6 pages**, no toolbar, no blank pages, content not cut off
6. Compare each page side-by-side with `docs/design-reference/slide-0X-*.png`

---

## Phase 1.11: Slide 5 Polish & Editable Comparison Table ✅

### Slide 5 (Deliverables)
- [x] Removed green dot from optional add-on cards; titles aligned flush left
- [x] Optional preview images span full card width (`w-full`, `object-fit: cover`)
- [x] Section headers slightly taller (blue + green, equal height); spacing rebalanced to avoid overflow

### Slide 6 (Comparison)
- [x] `comparisonFeatures` array on `ReportData` with default 10 rows
- [x] Admin form: add/delete rows (min 1), edit feature name, toggle NILA / Competitor #1 / #2 checkmarks
- [x] Slide renders from `data.comparisonFeatures`; rows distribute evenly in table
- [x] Missing competitor checkmarks → red/pink cell; missing NILA checkmark → normal (not red)
- [x] `mergeReportData()` / `enrichReportData()` fallback for old localStorage reports without `comparisonFeatures`

---

## Phase 1.12: Dynamic Risk Cards ✅

### Slide 4 (Risk)
- [x] `riskCards` array supports 1–4 cards (default remains 3 sample cards)
- [x] Admin form: add/delete risk cards with min 1 / max 4 limits
- [x] Slide layout adjusts card width by count (1 centered, 2–4 equal columns)
- [x] Impact section text left-aligned; highlight stays blue 36px (scales down at 4 cards)
- [x] `ensureRiskCards()` migrates old localStorage reports safely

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
| NILA logo asset | ✅ Done — replace `public/brand/nila-logo.svg` to update |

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
│   ├── NilaLogo.tsx         ← brand logo with fallback
│   ├── ReportHeader.tsx
│   ├── RiskCard.tsx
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
