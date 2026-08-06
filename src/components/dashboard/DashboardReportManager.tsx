"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import {
  createReport,
  deleteReport,
  duplicateReport,
  formatReportDate,
  getAllReports,
  isFullCutFillReport,
  isPreAnalysisReport,
  type NormalizedReportType,
  type ReportStatus,
  type SavedReport,
} from "@/lib/report-service";
import {
  getReportEditPath,
  getReportPreviewPath,
  getReportTypeLabel,
} from "@/lib/report-routes";
import { createDefaultFullCutFillData } from "@/lib/full-cut-fill/defaults";
import { normalizeFullCutFillData } from "@/lib/full-cut-fill/normalize";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AppAlertDialog, AppConfirmDialog } from "@/components/ui/AppDialog";

const reportActionButtonStyle: CSSProperties = {
  fontFamily: "inherit",
  fontSize: 13,
  fontWeight: 700,
  lineHeight: 1,
};

const REPORTS_PER_PAGE = 15;
const EMPTY_FULL_CUT_FILL_DRAFT_SIGNATURE = JSON.stringify(
  normalizeFullCutFillData(createDefaultFullCutFillData()),
);

const reportStatusCopy: Record<
  ReportStatus,
  { label: string; className: string }
> = {
  draft: {
    label: "Draft",
    className: "bg-[#FEF3C7] text-[#92400E]",
  },
  ready: {
    label: "Ready for review",
    className: "bg-[#ECFDF5] text-[#047857]",
  },
  exported: {
    label: "Exported",
    className: "bg-[#EEF4FB] text-[#1B4F8A]",
  },
  needs_review: {
    label: "Needs review",
    className: "bg-[#FFF7ED] text-[#C2410C]",
  },
};

function getReportCardCopy(report: SavedReport): {
  title: string;
  subtitle: string;
  detail: string;
} {
  if (isPreAnalysisReport(report)) {
    return {
      title: report.data.reportTitle || "Untitled Report",
      subtitle: `${report.data.highwayNumber} — ${report.data.routeName}`,
      detail: report.data.contractorName,
    };
  }

  const project = report.data.facts.project;
  const highway = project.highwayNumber.trim();
  const route = project.routeName.trim();
  return {
    title: project.reportTitle.trim() || "Untitled Full Cut & Fill Report",
    subtitle:
      [highway, route].filter(Boolean).join(" — ") || "Full Cut & Fill",
    detail: project.preparedBy.trim(),
  };
}

function isUntouchedFullCutFillDraft(report: SavedReport): boolean {
  return (
    report.status === "draft" &&
    isFullCutFillReport(report) &&
    JSON.stringify(normalizeFullCutFillData(report.data)) ===
      EMPTY_FULL_CUT_FILL_DRAFT_SIGNATURE
  );
}

function dateOnly(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

function formatDeadline(deadlineAt: string | null): string {
  if (!deadlineAt) return "No deadline";
  const date = new Date(deadlineAt);
  if (Number.isNaN(date.getTime())) return "No deadline";
  return date.toLocaleDateString("th-TH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getDeadlineState(deadlineAt: string | null): {
  label: string;
  className: string;
} {
  if (!deadlineAt) {
    return {
      label: "No deadline",
      className: "bg-[#F1F5F9] text-[#64748B]",
    };
  }
  const today = dateOnly(new Date());
  const dueDate = dateOnly(new Date(deadlineAt));
  const diffDays = Math.ceil(
    (dueDate.getTime() - today.getTime()) / (24 * 60 * 60 * 1000),
  );
  if (diffDays < 0) {
    return { label: "Overdue", className: "bg-[#FEF2F2] text-[#C2414B]" };
  }
  if (diffDays === 0) {
    return { label: "Due today", className: "bg-[#FFF7ED] text-[#C2410C]" };
  }
  if (diffDays <= 7) {
    return { label: `${diffDays} days`, className: "bg-[#FFFBEB] text-[#A16207]" };
  }
  return { label: "Scheduled", className: "bg-[#ECFDF5] text-[#047857]" };
}

function CreateReportActions() {
  const router = useRouter();
  const [creatingType, setCreatingType] = useState<NormalizedReportType | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState("");

  async function handleCreate(type: NormalizedReportType) {
    if (creatingType) return;
    setCreatingType(type);
    try {
      const report = await createReport(type);
      router.push(getReportEditPath(report));
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not create report.";
      setErrorMessage(message);
    } finally {
      setCreatingType(null);
    }
  }

  const busy = creatingType !== null;

  return (
    <div id="create-report" className="grid gap-3 md:grid-cols-2">
      <AppAlertDialog
        open={errorMessage.length > 0}
        title="Could not create report"
        message={errorMessage}
        onClose={() => setErrorMessage("")}
      />
      <button
        type="button"
        onClick={() => void handleCreate("pre_analysis")}
        disabled={busy}
        className="group flex min-h-[128px] items-center gap-5 rounded-xl border border-[#D5E6F5] bg-white p-5 text-left transition hover:border-[#7FB5DF] hover:bg-[#F8FBFF] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="flex h-[72px] w-[112px] shrink-0 items-center justify-center rounded-lg bg-[#EEF4FB]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/dashboard-pre-analysis.svg"
            alt=""
            className="h-[55px] w-[112px] object-contain"
          />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-bold text-[#172033]">
            {creatingType === "pre_analysis"
              ? "Creating…"
              : "Cut & Fill Pre-Analysis"}
          </span>
          <span className="mt-1 block text-sm text-[#64748B]">
            Quick summary to evaluate cut-fill feasibility.
          </span>
        </span>
        <span className="text-lg text-[#2A6BB5] transition group-hover:translate-x-1">→</span>
      </button>
      <button
        type="button"
        onClick={() => void handleCreate("full_cut_fill")}
        disabled={busy}
        className="group flex min-h-[128px] items-center gap-5 rounded-xl border border-[#0064E0] bg-[#0064E0] p-5 text-left transition hover:bg-[#0056C2] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="flex h-[72px] w-[112px] shrink-0 items-center justify-center rounded-lg bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/dashboard-full-cut-fill.svg"
            alt=""
            className="h-[55px] w-[81px] object-contain"
          />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-bold text-white">
            {creatingType === "full_cut_fill"
              ? "Creating…"
              : "Full Cut & Fill Report"}
          </span>
          <span className="mt-1 block text-sm text-[#DCEBFF]">
            Complete measured report for review and export.
          </span>
        </span>
        <span className="text-lg text-white transition group-hover:translate-x-1">→</span>
      </button>
    </div>
  );
}

function getReportCustomer(report: SavedReport): string {
  if (isPreAnalysisReport(report)) {
    return report.data.ownerName.trim() || report.data.contractorName.trim();
  }
  const project = report.data.facts.project;
  return project.clientName.trim() || project.preparedBy.trim();
}

function ReportTableRow({
  report,
  onRefresh,
}: {
  report: SavedReport;
  onRefresh: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const reportCopy = getReportCardCopy(report);
  const typeLabel = getReportTypeLabel(report);
  const editHref = getReportEditPath(report);
  const previewHref = getReportPreviewPath(report);
  const canPreview =
    isPreAnalysisReport(report) || report.data.document.canvasInitialized;
  const statusCopy = reportStatusCopy[report.status];
  const deadlineState = getDeadlineState(report.deadlineAt);

  async function handleDuplicate() {
    if (busy) return;
    setBusy(true);
    try {
      const copy = await duplicateReport(report.id);
      if (copy) {
        onRefresh();
      } else {
        setErrorMessage("Could not duplicate report.");
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not duplicate report.";
      setErrorMessage(message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setDeleteDialogOpen(true);
  }

  async function confirmDelete() {
    if (busy) return;
    setDeleteDialogOpen(false);
    setBusy(true);
    try {
      const ok = await deleteReport(report.id);
      if (ok) {
        onRefresh();
      } else {
        setErrorMessage("Could not delete report.");
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not delete report.";
      setErrorMessage(message);
    } finally {
      setBusy(false);
    }
  }

  return (
      <tr className="border-b border-[#E8EEF5] align-middle last:border-b-0 hover:bg-[#F8FBFF]">
        <td className="min-w-[280px] px-4 py-4">
          <AppAlertDialog
            open={errorMessage.length > 0}
            title="Report action failed"
            message={errorMessage}
            onClose={() => setErrorMessage("")}
          />
          <AppConfirmDialog
            open={deleteDialogOpen}
            title="Delete report"
            message={`Delete "${reportCopy.title}"?\n\nThis cannot be undone.`}
            confirmLabel="Delete"
            danger
            onCancel={() => setDeleteDialogOpen(false)}
            onConfirm={() => void confirmDelete()}
          />
          <div className="flex flex-wrap items-start gap-2">
            <span
              className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isFullCutFillReport(report)
                  ? "bg-[#EEF4FB] text-[#1B4F8A]"
                  : "bg-[#F1F5F9] text-[#475569]"
              }`}
            >
              {typeLabel}
            </span>
            <div className="min-w-0 flex-1">
              <h4 className="line-clamp-2 text-sm font-extrabold leading-snug text-[#172033]">
                {reportCopy.title}
              </h4>
              <p className="mt-1 line-clamp-2 text-xs font-semibold text-[#2A6BB5]">
                {reportCopy.subtitle}
              </p>
            </div>
          </div>
        </td>
        <td className="min-w-[130px] px-4 py-4">
          <span
            className={`whitespace-nowrap rounded-full px-3 py-0.5 text-xs font-semibold ${statusCopy.className}`}
          >
            {statusCopy.label}
          </span>
        </td>
        <td className="min-w-[150px] px-4 py-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#334155]">
            <span>{formatDeadline(report.deadlineAt)}</span>
            {report.deadlineAt && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${deadlineState.className}`}
              >
                {deadlineState.label}
              </span>
            )}
          </div>
        </td>
        <td className="whitespace-nowrap px-4 py-4 text-xs font-medium text-[#64748B]">
          {formatReportDate(report.updatedAt)}
        </td>
        <td className="min-w-[190px] px-4 py-4">
          <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            <Link
              href={editHref}
              className="inline-flex h-8 min-w-[52px] items-center justify-center rounded-lg bg-[#1B4F8A] px-2.5 pt-px text-center text-white hover:bg-[#153C6A]"
              style={reportActionButtonStyle}
            >
              Edit
            </Link>
            {canPreview ? (
              <Link
                href={previewHref}
                title={`Preview ${reportCopy.title}`}
                aria-label={`Preview ${reportCopy.title}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]"
              >
                <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                  <path
                    d="M2 8C3.4 5.6 5.4 4.4 8 4.4S12.6 5.6 14 8c-1.4 2.4-3.4 3.6-6 3.6S3.4 10.4 2 8Z"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M8 9.7A1.7 1.7 0 1 0 8 6.3a1.7 1.7 0 0 0 0 3.4Z"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  />
                </svg>
              </Link>
            ) : null}
            <button
              type="button"
              onClick={handleDuplicate}
              disabled={busy}
              title={`Duplicate ${reportCopy.title}`}
              aria-label={`Duplicate ${reportCopy.title}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#2B2B2B] hover:bg-[#F3F4F6] disabled:opacity-50"
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                <path
                  d="M5.5 5.5V3.75A1.25 1.25 0 0 1 6.75 2.5h5.5a1.25 1.25 0 0 1 1.25 1.25v5.5a1.25 1.25 0 0 1-1.25 1.25H10.5"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <path
                  d="M3.75 5.5h5.5a1.25 1.25 0 0 1 1.25 1.25v5.5a1.25 1.25 0 0 1-1.25 1.25h-5.5a1.25 1.25 0 0 1-1.25-1.25v-5.5A1.25 1.25 0 0 1 3.75 5.5Z"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={busy}
              title={`Delete ${reportCopy.title}`}
              aria-label={`Delete ${reportCopy.title}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#EF4B4D]/30 text-[#EF4B4D] hover:bg-[#EF4B4D]/10 disabled:opacity-50"
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                <path
                  d="M3.5 4.5H12.5M6.5 2.5H9.5M5 4.5L5.5 13H10.5L11 4.5"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M7 7V10.5M9 7V10.5"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </td>
      </tr>
  );
}

export function DashboardReportManager() {
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | NormalizedReportType>(
    "all",
  );
  const [page, setPage] = useState(1);
  const supabaseEnabled = isSupabaseConfigured();

  const refresh = useCallback(async () => {
    try {
      setLoadError("");
      const list = await getAllReports();
      setReports(list);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not load reports.";
      setLoadError(message);
      setReports([]);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    const bootstrap = Promise.resolve().then(refresh);
    void bootstrap;
  }, [refresh]);

  if (!loaded) {
    return (
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
        Loading reports...
      </div>
    );
  }

  const visibleSavedReports = reports.filter(
    (report) => !isUntouchedFullCutFillDraft(report),
  );
  const filteredReports = visibleSavedReports.filter((report) => {
    const typeMatches =
      typeFilter === "all" ||
      (typeFilter === "full_cut_fill"
        ? isFullCutFillReport(report)
        : isPreAnalysisReport(report));
    if (!typeMatches) return false;
    const card = getReportCardCopy(report);
    const haystack = `${card.title} ${card.subtitle} ${card.detail}`.toLowerCase();
    return haystack.includes(search.trim().toLowerCase());
  });
  const totalPages = Math.max(1, Math.ceil(filteredReports.length / REPORTS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const pageStartIndex = (currentPage - 1) * REPORTS_PER_PAGE;
  const visibleReports = filteredReports.slice(
    pageStartIndex,
    pageStartIndex + REPORTS_PER_PAGE,
  );
  const showingStart = filteredReports.length === 0 ? 0 : pageStartIndex + 1;
  const showingEnd = Math.min(pageStartIndex + REPORTS_PER_PAGE, filteredReports.length);
  const activeReports = visibleSavedReports.filter((report) => report.status !== "exported");
  const today = dateOnly(new Date());
  const inSevenDays = new Date(today);
  inSevenDays.setDate(inSevenDays.getDate() + 7);
  const overdueCount = activeReports.filter((report) => {
    if (!report.deadlineAt) return false;
    return dateOnly(new Date(report.deadlineAt)).getTime() < today.getTime();
  }).length;
  const dueSoonCount = activeReports.filter((report) => {
    if (!report.deadlineAt) return false;
    const deadline = dateOnly(new Date(report.deadlineAt));
    return deadline.getTime() >= today.getTime() && deadline.getTime() <= inSevenDays.getTime();
  }).length;
  const noDeadlineCount = activeReports.filter((report) => !report.deadlineAt).length;
  const customerCount = new Set(
    visibleSavedReports.map(getReportCustomer).filter((customer) => customer.length > 0),
  ).size;
  const nextDeadlineReport = activeReports
    .filter((report) => report.deadlineAt)
    .sort(
      (a, b) =>
        new Date(a.deadlineAt ?? 0).getTime() -
        new Date(b.deadlineAt ?? 0).getTime(),
    )[0];
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          ["เลยกำหนด", String(overdueCount), "Active reports past deadline", "#C2414B", "#FEF2F2", "!"],
          ["ครบกำหนด 7 วัน", String(dueSoonCount), "Due today through next 7 days", "#A16207", "#FFFBEB", "7"],
          ["ยังไม่กำหนดวัน", String(noDeadlineCount), "Active reports without deadline", "#475569", "#F1F5F9", "—"],
          ["จำนวนลูกค้าทั้งหมด", String(customerCount), "Unique customers across reports", "#1D5630", "#EDFAF3", "☷"],
          [
            "Deadline ถัดไป",
            nextDeadlineReport ? formatDeadline(nextDeadlineReport.deadlineAt) : "—",
            nextDeadlineReport ? getReportCardCopy(nextDeadlineReport).title : "No scheduled reports",
            "#1B4F8A",
            "#EEF4FB",
            "→",
          ],
        ].map(([label, value, detail, color, background, icon]) => (
          <div
            key={label}
            className="rounded-[10px] border border-[#D9E3EF] bg-white p-4"
          >
            <div
              className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg text-sm font-black"
              style={{ color, background }}
            >
              {icon}
            </div>
            <p className="text-lg font-bold tabular-nums" style={{ color }}>
              {value}
            </p>
            <p className="mt-0.5 text-xs font-semibold text-[#334155]">{label}</p>
            <p className="mt-1 text-[11px] text-[#94A3B8]">{detail}</p>
          </div>
        ))}
      </div>

      <section className="mt-8 rounded-xl border border-[#D9E3EF] bg-white p-5">
        <div className="mb-4">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-normal text-[#2A6BB5]">
            <span
              aria-hidden="true"
              className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#EEF4FB] text-[#1B4F8A]"
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                <path
                  d="M4.5 2.5H11L13.5 5V13.5H4.5V2.5Z"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <path
                  d="M10.75 2.75V5.25H13.25M6.5 8H11.5M6.5 10.5H10"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            Start a report
          </p>
          <h2 className="mt-1 text-base font-bold text-[#172033]">
            เลือกรูปแบบรายงาน
          </h2>
        </div>
        <CreateReportActions />
      </section>

      <section className="mt-9 border-t border-[#D4DEE9] pt-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#172033]">All Reports</h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Showing {showingStart}-{showingEnd} of {filteredReports.length} reports
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search reports..."
              className="h-9 w-48 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs outline-none focus:border-[#2A6BB5] focus:ring-2 focus:ring-[#D5E6F5]"
              style={{ fontSize: 12 }}
            />
            <div className="relative">
              <select
                value={typeFilter}
                onChange={(event) => {
                  setTypeFilter(event.target.value as "all" | NormalizedReportType);
                  setPage(1);
                }}
                className="h-9 appearance-none rounded-[8px] border border-[#CBD5E1] bg-white pl-3 pr-10 text-xs text-[#475569] outline-none focus:border-[#2A6BB5]"
                style={{ fontSize: 13 }}
              >
                <option value="all">All types</option>
                <option value="full_cut_fill">Full Cut & Fill</option>
                <option value="pre_analysis">Pre-Analysis</option>
              </select>
              <span className="pointer-events-none absolute right-3 top-1/2 flex h-3.5 w-3.5 -translate-y-1/2 items-center justify-center text-[#64748B]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  className="h-3.5 w-3.5"
                  fill="none"
                >
                  <path
                    d="M4 6L8 10L12 6"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </div>
          </div>
        </div>

        {loadError && (
          <div className="mb-4 rounded-lg border border-[#EF4B4D]/30 bg-[#EF4B4D]/10 px-4 py-3 text-sm text-[#EF4B4D]">
            {loadError}
          </div>
        )}

        {filteredReports.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F1F5F9] text-xl text-[#94A3B8]">
              ▤
            </div>
            <p className="mt-4 text-sm font-bold text-[#334155]">
              {visibleSavedReports.length === 0 ? "No saved reports yet" : "No matching reports"}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              {visibleSavedReports.length === 0
                ? "Choose a report type above to create the first draft."
                : "Try a different search term or report type."}
            </p>
          </div>
        ) : (
          <div className="mt-5">
            <div className="overflow-x-auto rounded-[10px] border border-[#D9E3EF] bg-white">
              <table className="w-full border-collapse text-left">
                <thead className="bg-[#F8FAFC] text-[11px] font-extrabold uppercase text-[#64748B]">
                  <tr>
                    <th className="px-4 py-3">Report</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Deadline</th>
                    <th className="px-4 py-3">Updated</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleReports.map((report) => (
                    <ReportTableRow
                      key={report.id}
                      report={report}
                      onRefresh={refresh}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            {filteredReports.length > REPORTS_PER_PAGE && (
              <div className="mt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  disabled={currentPage === 1}
                  className="h-8 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-bold text-[#475569] disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-xs font-semibold text-[#64748B]">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                  disabled={currentPage === totalPages}
                  className="h-8 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs font-bold text-[#475569] disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}

        <p className="mt-6 text-xs text-[#9CA3AF]">
          {supabaseEnabled
            ? "Reports are saved to your account and available on any device where you sign in."
            : "Supabase is not configured — reports are saved in this browser only."}
        </p>
      </section>
    </div>
  );
}
