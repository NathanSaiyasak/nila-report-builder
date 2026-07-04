# NILA Report Builder — Project Brief

## Overview

NILA Report Builder is an internal web application for NILA Solutions. It allows admins to enter project data, preview engineering reports as landscape slides, and export them as PDF using the browser's print function.

## MVP Scope (Current)

- **Dashboard** — landing page with report type cards
- **Report Form** — input project and financial data
- **Report Preview** — 6-slide landscape report with print-to-PDF
- **First report type** — Cut & Fill Pre-Analysis Report

## Out of Scope (For Now)

- Backend / API
- Database (Supabase or otherwise)
- Authentication / login
- Server-side PDF generation
- Excel upload
- Payment, teams, roles, permissions
- Playwright / automated testing

## Tech Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Data storage | React state + localStorage |
| PDF export | Browser print (landscape, one slide per page) |

## Report Types

### Cut & Fill Pre-Analysis Report (6 slides)

1. **Cover** — project title, route, owner, contractor, date
2. **Value Proposition** — project value, earthwork value, main earthwork metrics
3. **Earthwork Detail** — BoQ table with 9 default earthwork items
4. **Risk Analysis** — risk saving (10%), risk:cost ratio
5. **Deliverables** — 6 deliverable items
6. **Competitor Comparison** — NILA vs 2 competitors

## Design System

| Token | Value |
|-------|-------|
| Primary blue | `#0869D8` |
| Dark blue | `#0557B8` |
| Green | `#008542` |
| Brown | `#7C522C` |
| Red | `#EF4B4D` |
| Light gray bg | `#F3F4F6` |
| Dark text | `#2B2B2B` |

- Slide format: 16:9 landscape (simulated 1920×1080)
- Typography: Noto Sans Thai (Thai + English)
- Style: clean corporate engineering report

## Data Fields

See `src/lib/report-data.ts` for the full schema including project info, financial values, and earthwork table rows.

## Calculations

See `src/lib/report-calculations.ts`:

- Earthwork % of total project
- Main earthwork % of earthwork
- Risk saving value (10% of main earthwork)
- Risk : Cost ratio
- Competitor price differences vs NILA

## Pages

| Route | Purpose |
|-------|---------|
| `/` | Redirects to `/dashboard` |
| `/dashboard` | Admin dashboard |
| `/reports/new` | Report data entry form |
| `/reports/preview` | Slide preview + print |
