# NILA Report Builder — Implementation Plan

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
