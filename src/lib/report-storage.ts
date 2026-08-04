import { createDefaultFullCutFillData } from "./full-cut-fill/defaults";
import { normalizeFullCutFillData } from "./full-cut-fill/normalize";
import type { FullCutFillReportData } from "./full-cut-fill/types";
import {
  DEFAULT_REPORT_DATA,
  mergeReportData,
  type ReportData,
} from "./report-data";
import {
  isPersistedReportType,
  toPersistedReportType,
  type NormalizedReportType,
  type PersistedReportType,
} from "./report-types";

/** @deprecated Prefer PersistedReportType; kept as alias for existing imports. */
export type ReportType = PersistedReportType;

export type ReportStatus = "draft" | "ready" | "exported" | "needs_review";

export interface SavedReportBase {
  id: string;
  status: ReportStatus;
  deadlineAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PreAnalysisSavedReport extends SavedReportBase {
  reportType: "cut-fill";
  data: ReportData;
}

export interface FullCutFillSavedReport extends SavedReportBase {
  reportType: "full_cut_fill";
  data: FullCutFillReportData;
}

export type SavedReport = PreAnalysisSavedReport | FullCutFillSavedReport;

export function isPreAnalysisReport(
  report: SavedReport,
): report is PreAnalysisSavedReport {
  return report.reportType === "cut-fill";
}

export function isFullCutFillReport(
  report: SavedReport,
): report is FullCutFillSavedReport {
  return report.reportType === "full_cut_fill";
}

const REPORTS_STORAGE_KEY = "nila-reports";
const LEGACY_STORAGE_KEY = "nila-report-data";

function generateId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `report-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

interface StoredReportRecord {
  id?: unknown;
  reportType?: unknown;
  status?: unknown;
  deadlineAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
  data?: unknown;
}

function normalizeReportStatus(status: unknown): ReportStatus {
  if (
    status === "draft" ||
    status === "ready" ||
    status === "exported" ||
    status === "needs_review"
  ) {
    return status;
  }
  if (status === "final") {
    return "ready";
  }
  return "draft";
}

/**
 * Maps a persisted record into a typed SavedReport.
 * Returns null for unknown report types (does not fall back to Pre-Analysis).
 */
export function mapStoredReport(raw: StoredReportRecord): SavedReport | null {
  if (typeof raw.id !== "string" || !raw.id) {
    return null;
  }

  const reportType = raw.reportType;
  if (!isPersistedReportType(reportType)) {
    return null;
  }

  const status = normalizeReportStatus(raw.status);
  const createdAt =
    typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString();
  const updatedAt =
    typeof raw.updatedAt === "string" ? raw.updatedAt : createdAt;
  const deadlineAt = typeof raw.deadlineAt === "string" ? raw.deadlineAt : null;

  if (reportType === "cut-fill") {
    return {
      id: raw.id,
      reportType: "cut-fill",
      status,
      deadlineAt,
      createdAt,
      updatedAt,
      data: mergeReportData(
        (raw.data && typeof raw.data === "object"
          ? raw.data
          : {}) as Partial<ReportData>,
      ),
    };
  }

  return {
    id: raw.id,
    reportType: "full_cut_fill",
    status,
    deadlineAt,
    createdAt,
    updatedAt,
    data: normalizeFullCutFillData(raw.data),
  };
}

function readReportsRaw(): StoredReportRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(REPORTS_STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored) as unknown;
    return Array.isArray(parsed) ? (parsed as StoredReportRecord[]) : [];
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

function readMappedReports(): SavedReport[] {
  const mapped: SavedReport[] = [];
  for (const raw of readReportsRaw()) {
    const report = mapStoredReport(raw);
    if (!report) {
      console.warn(
        "[nila-reports] Skipping stored report with unknown or invalid reportType:",
        raw.id,
        raw.reportType,
      );
      continue;
    }
    mapped.push(report);
  }
  return mapped;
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
    const migrated: PreAnalysisSavedReport = {
      id: generateId(),
      reportType: "cut-fill",
      status: "draft",
      deadlineAt: null,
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
  return readMappedReports().sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export function getReportById(id: string): SavedReport | null {
  migrateLegacyReport();
  const raw = readReportsRaw().find((r) => r.id === id);
  if (!raw) return null;

  const mapped = mapStoredReport(raw);
  if (!mapped) {
    console.warn(
      "[nila-reports] Report has unknown reportType and cannot be loaded:",
      id,
      raw.reportType,
    );
    return null;
  }
  return mapped;
}

export function createReport(
  type: NormalizedReportType = "pre_analysis",
): SavedReport {
  migrateLegacyReport();
  const now = new Date().toISOString();
  const persisted = toPersistedReportType(type);

  const report: SavedReport =
    persisted === "full_cut_fill"
      ? {
          id: generateId(),
          reportType: "full_cut_fill",
          status: "draft",
          deadlineAt: null,
          createdAt: now,
          updatedAt: now,
          data: createDefaultFullCutFillData(),
        }
      : {
          id: generateId(),
          reportType: "cut-fill",
          status: "draft",
          deadlineAt: null,
          createdAt: now,
          updatedAt: now,
          data: { ...DEFAULT_REPORT_DATA },
        };

  const reports = readMappedReports();
  reports.push(report);
  writeReports(reports);
  return report;
}

/** Pre-Analysis only — Full Cut & Fill updates use updateFullCutFillReport. */
export function updateReport(
  id: string,
  data: ReportData,
  status?: ReportStatus,
): boolean {
  migrateLegacyReport();
  const reports = readMappedReports();
  const index = reports.findIndex((r) => r.id === id);
  if (index === -1) return false;

  const existing = reports[index];
  if (!isPreAnalysisReport(existing)) {
    return false;
  }

  reports[index] = {
    ...existing,
    status: status ?? existing.status,
    updatedAt: new Date().toISOString(),
    data: mergeReportData(data),
  };

  return writeReports(reports);
}

/** Full Cut & Fill only — never routes through Pre-Analysis merge/enrich. */
export function updateFullCutFillReport(
  id: string,
  data: FullCutFillReportData,
  status?: ReportStatus,
): boolean {
  migrateLegacyReport();
  const reports = readMappedReports();
  const index = reports.findIndex((r) => r.id === id);
  if (index === -1) return false;

  const existing = reports[index];
  if (!isFullCutFillReport(existing)) {
    return false;
  }

  const normalized = normalizeFullCutFillData(data);

  reports[index] = {
    ...existing,
    reportType: "full_cut_fill",
    status: status ?? existing.status,
    updatedAt: new Date().toISOString(),
    data: normalized,
  };

  return writeReports(reports);
}

export function updateReportStatus(id: string, status: ReportStatus): boolean {
  migrateLegacyReport();
  const reports = readMappedReports();
  const index = reports.findIndex((r) => r.id === id);
  if (index === -1) return false;

  reports[index] = {
    ...reports[index],
    status,
    updatedAt: new Date().toISOString(),
  } as SavedReport;

  return writeReports(reports);
}

export function updateReportDeadline(
  id: string,
  deadlineAt: string | null,
): boolean {
  migrateLegacyReport();
  const reports = readMappedReports();
  const index = reports.findIndex((r) => r.id === id);
  if (index === -1) return false;

  reports[index] = {
    ...reports[index],
    deadlineAt,
    updatedAt: new Date().toISOString(),
  } as SavedReport;

  return writeReports(reports);
}

export function duplicateReport(id: string): SavedReport | null {
  migrateLegacyReport();
  const original = getReportById(id);
  if (!original) return null;

  const now = new Date().toISOString();

  let copy: SavedReport;

  if (isPreAnalysisReport(original)) {
    const copiedData = mergeReportData(
      JSON.parse(JSON.stringify(original.data)) as Partial<ReportData>,
    );
    copiedData.reportTitle = `${copiedData.reportTitle} (Copy)`;
    copy = {
      id: generateId(),
      reportType: "cut-fill",
      status: "draft",
      deadlineAt: original.deadlineAt,
      createdAt: now,
      updatedAt: now,
      data: copiedData,
    };
  } else {
    const copiedData = normalizeFullCutFillData(
      JSON.parse(JSON.stringify(original.data)),
    );
    const title = copiedData.facts.project.reportTitle.trim();
    copiedData.facts.project.reportTitle = title
      ? `${title} (Copy)`
      : "Full Cut & Fill Report (Copy)";
    copy = {
      id: generateId(),
      reportType: "full_cut_fill",
      status: "draft",
      deadlineAt: original.deadlineAt,
      createdAt: now,
      updatedAt: now,
      data: copiedData,
    };
  }

  const reports = readMappedReports();
  reports.push(copy);
  if (!writeReports(reports)) return null;
  return copy;
}

export function deleteReport(id: string): boolean {
  migrateLegacyReport();
  const before = readMappedReports();
  const reports = before.filter((r) => r.id !== id);
  if (reports.length === before.length) return false;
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
