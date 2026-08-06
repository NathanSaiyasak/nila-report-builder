import {
  createReport as createReportLocal,
  deleteReport as deleteReportLocal,
  duplicateReport as duplicateReportLocal,
  formatReportDate,
  getAllReports as getAllReportsLocal,
  getReportById as getReportByIdLocal,
  isFullCutFillReport,
  isPreAnalysisReport,
  mapStoredReport,
  type FullCutFillSavedReport,
  type PreAnalysisSavedReport,
  type ReportStatus,
  type ReportType,
  type SavedReport,
  updateFullCutFillReport as updateFullCutFillReportLocal,
  updateReport as updateReportLocal,
  updateReportStatus as updateReportStatusLocal,
  updateReportDeadline as updateReportDeadlineLocal,
} from "./report-storage";
import type { FullCutFillReportData } from "./full-cut-fill/types";
import { createDefaultFullCutFillData } from "./full-cut-fill/defaults";
import { uploadFullCutFillFigureAssets } from "./full-cut-fill/figure-assets";
import { normalizeFullCutFillData } from "./full-cut-fill/normalize";
import {
  DEFAULT_REPORT_DATA,
  enrichReportData,
  mergeReportData,
  type ReportData,
} from "./report-data";
import { uploadReportAssets } from "./report-assets";
import {
  toPersistedReportType,
  type NormalizedReportType,
} from "./report-types";
import { createClient } from "./supabase/client";
import { isSupabaseConfigured } from "./supabase/config";

export type {
  FullCutFillSavedReport,
  PreAnalysisSavedReport,
  ReportStatus,
  ReportType,
  SavedReport,
};
export type {
  NormalizedReportType,
  PersistedReportType,
} from "./report-types";
export {
  normalizeReportType,
  toPersistedReportType,
} from "./report-types";
export {
  formatReportDate,
  isFullCutFillReport,
  isPreAnalysisReport,
};

interface ReportRow {
  id: string;
  user_id: string;
  report_type: string;
  status: unknown;
  deadline_at: string | null;
  data: unknown;
  created_at: string;
  updated_at: string;
}

function shouldReopenForReview(status: ReportStatus): boolean {
  return status === "ready" || status === "exported";
}

function updateFullCutFillReportLocalFallback(
  id: string,
  data: FullCutFillReportData,
  status?: ReportStatus,
): boolean {
  const existing = getReportByIdLocal(id);
  const nextStatus =
    status ??
    (existing && shouldReopenForReview(existing.status)
      ? "needs_review"
      : existing?.status);
  return updateFullCutFillReportLocal(id, data, nextStatus);
}

function rowToSavedReport(row: ReportRow): SavedReport | null {
  return mapStoredReport({
    id: row.id,
    reportType: row.report_type,
    status: row.status,
    deadlineAt: row.deadline_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    data: row.data,
  });
}

async function requireUser() {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error("You must be signed in.");
  }

  const { data: adminRow, error: adminError } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError) {
    throw new Error(adminError.message);
  }

  if (!adminRow) {
    throw new Error("Your account is not authorized to use this app.");
  }

  return { supabase, user };
}

export async function getAllReports(): Promise<SavedReport[]> {
  if (!isSupabaseConfigured()) {
    return getAllReportsLocal();
  }

  const { supabase, user } = await requireUser();
  const { data, error } = await supabase
    .from("reports")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const reports: SavedReport[] = [];
  for (const row of data as ReportRow[]) {
    const mapped = rowToSavedReport(row);
    if (!mapped) {
      console.warn(
        "[nila-reports] Skipping report with unknown report_type:",
        row.id,
        row.report_type,
      );
      continue;
    }
    reports.push(mapped);
  }
  return reports;
}

export async function getReportById(id: string): Promise<SavedReport | null> {
  if (!isSupabaseConfigured()) {
    return getReportByIdLocal(id);
  }

  const { supabase, user } = await requireUser();
  const { data, error } = await supabase
    .from("reports")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) return null;

  const mapped = rowToSavedReport(data as ReportRow);
  if (!mapped) {
    console.warn(
      "[nila-reports] Report has unknown report_type and cannot be loaded:",
      id,
      (data as ReportRow).report_type,
    );
    return null;
  }
  return mapped;
}

export async function createReport(
  type: NormalizedReportType = "pre_analysis",
): Promise<SavedReport> {
  if (!isSupabaseConfigured()) {
    return createReportLocal(type);
  }

  const { supabase, user } = await requireUser();
  const persisted = toPersistedReportType(type);

  const result =
    persisted === "full_cut_fill"
      ? await supabase
          .from("reports")
          .insert({
            user_id: user.id,
            report_type: "full_cut_fill",
            status: "draft",
            data: createDefaultFullCutFillData(),
          })
          .select("*")
          .single()
      : await supabase
          .from("reports")
          .insert({
            user_id: user.id,
            report_type: "cut-fill",
            status: "draft",
            data: DEFAULT_REPORT_DATA,
          })
          .select("*")
          .single();

  const { data, error } = result;

  if (error || !data) {
    throw new Error(error?.message ?? "Could not create report.");
  }

  const mapped = rowToSavedReport(data as ReportRow);
  if (!mapped) {
    throw new Error("Created report has an unsupported report_type.");
  }
  return mapped;
}

async function persistReport(
  id: string,
  data: ReportData,
  status: ReportStatus,
): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    return updateReportLocal(id, data, status);
  }

  const existing = await getReportById(id);
  if (!existing || !isPreAnalysisReport(existing)) {
    return false;
  }

  const { supabase, user } = await requireUser();
  const enriched = enrichReportData(data);
  const withAssets = await uploadReportAssets(supabase, user.id, id, enriched);

  const { error } = await supabase
    .from("reports")
    .update({
      status,
      data: withAssets,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    throw new Error(error.message);
  }

  return true;
}

export async function updateReport(
  id: string,
  data: ReportData,
  status: ReportStatus = "ready",
): Promise<boolean> {
  try {
    return await persistReport(id, data, status);
  } catch (error) {
    console.error(error);
    return false;
  }
}

export async function saveReportDraft(
  id: string,
  data: ReportData,
): Promise<boolean> {
  try {
    return await persistReport(id, data, "draft");
  } catch (error) {
    console.error(error);
    return false;
  }
}

/** Full Cut & Fill only — never uses Pre-Analysis merge/enrich/assets. */
export async function updateFullCutFillReport(
  id: string,
  data: FullCutFillReportData,
  status?: ReportStatus,
): Promise<boolean> {
  try {
    if (!isSupabaseConfigured()) {
      return updateFullCutFillReportLocalFallback(id, data, status);
    }

    const existing = await getReportById(id);
    if (!existing || !isFullCutFillReport(existing)) {
      return false;
    }

    const { supabase, user } = await requireUser();
    const nextStatus =
      status ??
      (shouldReopenForReview(existing.status)
        ? "needs_review"
        : existing.status);
    const normalized = normalizeFullCutFillData(data);
    // Convert transient figure data URLs into durable Storage references.
    // Durable references pass through unchanged and are never re-uploaded.
    const persisted = await uploadFullCutFillFigureAssets(
      supabase,
      user.id,
      id,
      normalized,
    );

    const { data: updatedRows, error } = await supabase
      .from("reports")
      .update({
        status: nextStatus,
        data: persisted,
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .eq("report_type", "full_cut_fill")
      .select("id");

    if (error) {
      throw new Error(error.message);
    }

    return (
      Array.isArray(updatedRows) &&
      updatedRows.length === 1 &&
      updatedRows[0]?.id === id
    );
  } catch {
    return updateFullCutFillReportLocalFallback(id, data, status);
  }
}

export async function updateReportStatus(
  id: string,
  status: ReportStatus,
): Promise<boolean> {
  try {
    if (!isSupabaseConfigured()) {
      return updateReportStatusLocal(id, status);
    }

    const { supabase, user } = await requireUser();
    const { data, error } = await supabase
      .from("reports")
      .update({ status })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id")
      .single();

    if (error || !data) return false;

    return data.id === id;
  } catch {
    return false;
  }
}

export async function updateReportDeadline(
  id: string,
  deadlineAt: string | null,
): Promise<boolean> {
  try {
    if (!isSupabaseConfigured()) {
      return updateReportDeadlineLocal(id, deadlineAt);
    }

    const { supabase, user } = await requireUser();
    const { data, error } = await supabase
      .from("reports")
      .update({ deadline_at: deadlineAt })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id")
      .single();

    if (error || !data) return false;

    return data.id === id;
  } catch {
    return false;
  }
}

export async function duplicateReport(id: string): Promise<SavedReport | null> {
  if (!isSupabaseConfigured()) {
    return duplicateReportLocal(id);
  }

  const original = await getReportById(id);
  if (!original) return null;

  const { supabase, user } = await requireUser();

  const result = isPreAnalysisReport(original)
    ? await (() => {
        const copiedData = mergeReportData(
          JSON.parse(JSON.stringify(original.data)) as Partial<ReportData>,
        );
        copiedData.reportTitle = `${copiedData.reportTitle} (Copy)`;
        return supabase
          .from("reports")
          .insert({
            user_id: user.id,
            report_type: "cut-fill",
            status: "draft",
            data: copiedData,
          })
          .select("*")
          .single();
      })()
    : await (() => {
        const copiedData = normalizeFullCutFillData(
          JSON.parse(JSON.stringify(original.data)),
        );
        const title = copiedData.facts.project.reportTitle.trim();
        copiedData.facts.project.reportTitle = title
          ? `${title} (Copy)`
          : "Full Cut & Fill Report (Copy)";
        return supabase
          .from("reports")
          .insert({
            user_id: user.id,
            report_type: "full_cut_fill",
            status: "draft",
            data: copiedData,
          })
          .select("*")
          .single();
      })();

  const { data, error } = result;

  if (error || !data) {
    return null;
  }

  return rowToSavedReport(data as ReportRow);
}

export async function deleteReport(id: string): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    return deleteReportLocal(id);
  }

  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("reports")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    throw new Error(error.message);
  }

  return true;
}

export async function signOut(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const supabase = createClient();
  await supabase.auth.signOut();
}
