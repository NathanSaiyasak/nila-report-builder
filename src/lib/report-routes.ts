import type { SavedReport } from "./report-storage";

function withReportId(pathname: string, reportId: string): string {
  return `${pathname}?id=${encodeURIComponent(reportId)}`;
}

/** Pre-Analysis edit form (existing URL). */
export function getPreAnalysisEditPath(reportId: string): string {
  return withReportId("/reports/new", reportId);
}

/** Pre-Analysis slide preview (existing URL). */
export function getPreAnalysisPreviewPath(reportId: string): string {
  return withReportId("/reports/preview", reportId);
}

/** Full Cut & Fill edit shell. */
export function getFullCutFillEditPath(reportId: string): string {
  return withReportId("/reports/full-cut-fill/new", reportId);
}

/** Full Cut & Fill preview shell. */
export function getFullCutFillPreviewPath(reportId: string): string {
  return withReportId("/reports/full-cut-fill/preview", reportId);
}

export function getReportEditPath(report: SavedReport): string {
  if (report.reportType === "full_cut_fill") {
    return getFullCutFillEditPath(report.id);
  }
  return getPreAnalysisEditPath(report.id);
}

export function getReportPreviewPath(report: SavedReport): string {
  if (report.reportType === "full_cut_fill") {
    return getFullCutFillPreviewPath(report.id);
  }
  return getPreAnalysisPreviewPath(report.id);
}

export function getReportTypeLabel(report: SavedReport): string {
  return report.reportType === "full_cut_fill"
    ? "Full Cut & Fill"
    : "Pre-Analysis";
}
