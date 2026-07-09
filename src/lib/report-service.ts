import {
  DEFAULT_REPORT_DATA,
  enrichReportData,
  mergeReportData,
  type ReportData,
} from "./report-data";
import { uploadReportAssets } from "./report-assets";
import { createClient } from "./supabase/client";
import { isSupabaseConfigured } from "./supabase/config";
import {
  createReport as createReportLocal,
  deleteReport as deleteReportLocal,
  duplicateReport as duplicateReportLocal,
  formatReportDate,
  getAllReports as getAllReportsLocal,
  getReportById as getReportByIdLocal,
  type ReportStatus,
  type ReportType,
  type SavedReport,
  updateReport as updateReportLocal,
} from "./report-storage";

export type { ReportStatus, ReportType, SavedReport };
export { formatReportDate };

interface ReportRow {
  id: string;
  user_id: string;
  report_type: ReportType;
  status: ReportStatus;
  data: ReportData;
  created_at: string;
  updated_at: string;
}

function rowToSavedReport(row: ReportRow): SavedReport {
  return {
    id: row.id,
    reportType: row.report_type,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    data: mergeReportData(row.data),
  };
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

  return (data as ReportRow[]).map(rowToSavedReport);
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
  return rowToSavedReport(data as ReportRow);
}

export async function createReport(): Promise<SavedReport> {
  if (!isSupabaseConfigured()) {
    return createReportLocal();
  }

  const { supabase, user } = await requireUser();
  const { data, error } = await supabase
    .from("reports")
    .insert({
      user_id: user.id,
      report_type: "cut-fill",
      status: "draft",
      data: DEFAULT_REPORT_DATA,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Could not create report.");
  }

  return rowToSavedReport(data as ReportRow);
}

async function persistReport(
  id: string,
  data: ReportData,
  status: ReportStatus,
): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    return updateReportLocal(id, data);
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
  status: ReportStatus = "final",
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

export async function duplicateReport(id: string): Promise<SavedReport | null> {
  if (!isSupabaseConfigured()) {
    return duplicateReportLocal(id);
  }

  const original = await getReportById(id);
  if (!original) return null;

  const { supabase, user } = await requireUser();
  const copiedData = mergeReportData(
    JSON.parse(JSON.stringify(original.data)) as Partial<ReportData>,
  );
  copiedData.reportTitle = `${copiedData.reportTitle} (Copy)`;

  const { data, error } = await supabase
    .from("reports")
    .insert({
      user_id: user.id,
      report_type: original.reportType,
      status: "draft",
      data: copiedData,
    })
    .select("*")
    .single();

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
