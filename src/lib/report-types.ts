/**
 * Application-facing report type discriminator.
 * Persisted Pre-Analysis rows remain "cut-fill"; never write "pre_analysis" to the DB.
 */

export type NormalizedReportType = "pre_analysis" | "full_cut_fill";

export type PersistedReportType = "cut-fill" | "full_cut_fill";

export function normalizeReportType(
  value: unknown,
): NormalizedReportType | null {
  if (value === "cut-fill" || value === "pre_analysis") {
    return "pre_analysis";
  }
  if (value === "full_cut_fill") {
    return "full_cut_fill";
  }
  return null;
}

export function toPersistedReportType(
  value: NormalizedReportType,
): PersistedReportType {
  if (value === "pre_analysis") {
    return "cut-fill";
  }
  return "full_cut_fill";
}

export function isPersistedReportType(
  value: unknown,
): value is PersistedReportType {
  return value === "cut-fill" || value === "full_cut_fill";
}
