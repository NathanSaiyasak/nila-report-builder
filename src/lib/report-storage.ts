import {
  DEFAULT_REPORT_DATA,
  mergeReportData,
  type ReportData,
} from "./report-data";

export type ReportType = "cut-fill";
export type ReportStatus = "draft" | "final";

export interface SavedReport {
  id: string;
  reportType: ReportType;
  status: ReportStatus;
  createdAt: string;
  updatedAt: string;
  data: ReportData;
}

const REPORTS_STORAGE_KEY = "nila-reports";
const LEGACY_STORAGE_KEY = "nila-report-data";

function generateId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `report-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function readReportsRaw(): SavedReport[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(REPORTS_STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored) as SavedReport[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeReports(reports: SavedReport[]): boolean {
  if (typeof window === "undefined") return false;
  try {
    localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(reports));
    return true;
  } catch {
    return false;
  }
}

function migrateLegacyReport(): void {
  if (typeof window === "undefined") return;
  const existing = readReportsRaw();
  if (existing.length > 0) return;

  try {
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!legacy) return;

    const data = mergeReportData(JSON.parse(legacy));
    const now = new Date().toISOString();
    const migrated: SavedReport = {
      id: generateId(),
      reportType: "cut-fill",
      status: "draft",
      createdAt: now,
      updatedAt: now,
      data,
    };

    writeReports([migrated]);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // ignore corrupt legacy data
  }
}

export function getAllReports(): SavedReport[] {
  migrateLegacyReport();
  return readReportsRaw().sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export function getReportById(id: string): SavedReport | null {
  migrateLegacyReport();
  const report = readReportsRaw().find((r) => r.id === id);
  if (!report) return null;

  return {
    ...report,
    status: report.status ?? "draft",
    data: mergeReportData(report.data),
  };
}

export function createReport(): SavedReport {
  migrateLegacyReport();
  const now = new Date().toISOString();
  const report: SavedReport = {
    id: generateId(),
    reportType: "cut-fill",
    status: "draft",
    createdAt: now,
    updatedAt: now,
    data: { ...DEFAULT_REPORT_DATA },
  };

  const reports = readReportsRaw();
  reports.push(report);
  writeReports(reports);
  return report;
}

export function updateReport(id: string, data: ReportData): boolean {
  migrateLegacyReport();
  const reports = readReportsRaw();
  const index = reports.findIndex((r) => r.id === id);
  if (index === -1) return false;

  reports[index] = {
    ...reports[index],
    updatedAt: new Date().toISOString(),
    data: mergeReportData(data),
  };

  return writeReports(reports);
}

export function duplicateReport(id: string): SavedReport | null {
  migrateLegacyReport();
  const original = getReportById(id);
  if (!original) return null;

  const now = new Date().toISOString();
  const copiedData = mergeReportData(
    JSON.parse(JSON.stringify(original.data)) as Partial<ReportData>,
  );
  copiedData.reportTitle = `${copiedData.reportTitle} (Copy)`;

  const copy: SavedReport = {
    id: generateId(),
    reportType: original.reportType,
    status: "draft",
    createdAt: now,
    updatedAt: now,
    data: copiedData,
  };

  const reports = readReportsRaw();
  reports.push(copy);
  if (!writeReports(reports)) return null;
  return copy;
}

export function deleteReport(id: string): boolean {
  migrateLegacyReport();
  const reports = readReportsRaw().filter((r) => r.id !== id);
  if (reports.length === readReportsRaw().length) return false;
  return writeReports(reports);
}

export function formatReportDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("th-TH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
