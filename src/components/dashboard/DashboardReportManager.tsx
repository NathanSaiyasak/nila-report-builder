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
  updateReportDeadline,
  type NormalizedReportType,
  type ReportStatus,
  type SavedReport,
} from "@/lib/report-service";
import {
  getReportEditPath,
  getReportPreviewPath,
  getReportTypeLabel,
} from "@/lib/report-routes";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AppAlertDialog, AppConfirmDialog } from "@/components/ui/AppDialog";

const reportActionButtonStyle: CSSProperties = {
  fontFamily: "inherit",
  fontSize: 13,
  fontWeight: 700,
  lineHeight: 1.1,
};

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

function dateOnly(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

function deadlineToInputValue(deadlineAt: string | null): string {
  if (!deadlineAt) return "";
  const date = new Date(deadlineAt);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function inputValueToDeadline(value: string): string | null {
  if (!value) return null;
  return new Date(`${value}T17:00:00+07:00`).toISOString();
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
            Fixed six-slide project assessment
          </span>
        </span>
        <span className="text-lg text-[#2A6BB5] transition group-hover:translate-x-1">→</span>
      </button>
      <button
        type="button"
        onClick={() => void handleCreate("full_cut_fill")}
        disabled={busy}
        className="group flex min-h-[128px] items-center gap-5 rounded-xl border border-[#1B4F8A] bg-[#0D2E52] p-5 text-left transition hover:bg-[#153C6A] disabled:cursor-not-allowed disabled:opacity-60"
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
          <span className="mt-1 block text-sm text-[#ABCDEB]">
            Detailed measured technical report
          </span>
        </span>
        <span className="text-lg text-[#7FB5DF] transition group-hover:translate-x-1">→</span>
      </button>
    </div>
  );
}

function ReportCard({
  report,
  onRefresh,
}: {
  report: SavedReport;
  onRefresh: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const card = getReportCardCopy(report);
  const typeLabel = getReportTypeLabel(report);
  const editHref = getReportEditPath(report);
  const previewHref = getReportPreviewPath(report);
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

  async function handleDeadlineChange(value: string) {
    if (busy) return;
    setBusy(true);
    try {
      const ok = await updateReportDeadline(report.id, inputValueToDeadline(value));
      if (ok) {
        onRefresh();
      } else {
        setErrorMessage("Could not update deadline.");
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not update deadline.";
      setErrorMessage(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="rounded-xl border border-[#D9E3EF] bg-white p-5 transition hover:border-[#ABCDEB]">
      <AppAlertDialog
        open={errorMessage.length > 0}
        title="Report action failed"
        message={errorMessage}
        onClose={() => setErrorMessage("")}
      />
      <AppConfirmDialog
        open={deleteDialogOpen}
        title="Delete report"
        message={`Delete "${card.title}"?\n\nThis cannot be undone.`}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleteDialogOpen(false)}
        onConfirm={() => void confirmDelete()}
      />
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-lg font-bold leading-tight text-[#172033]">
            {card.title}
          </h3>
          <p className="mt-3 line-clamp-2 text-sm font-medium text-[#2A6BB5]">
            {card.subtitle}
          </p>
          <p className="mt-1 text-sm text-[#64748B]">{card.detail || "—"}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
              isFullCutFillReport(report)
                ? "bg-[#EEF4FB] text-[#1B4F8A]"
                : "bg-[#F1F5F9] text-[#475569]"
            }`}
          >
            {typeLabel}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusCopy.className}`}
          >
            {statusCopy.label}
          </span>
        </div>
      </div>
      <p className="mt-4 border-t border-[#E8EEF5] pt-3 text-xs text-[#94A3B8]">
        Updated {formatReportDate(report.updatedAt)}
      </p>

      <dl className="mt-3 divide-y divide-[#E8EEF5] border-y border-[#E8EEF5] text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 py-2">
          <dt className="font-bold uppercase text-[#64748B]">Report deadline</dt>
          <dd className="flex items-center gap-2 font-semibold text-[#334155]">
            <span>{formatDeadline(report.deadlineAt)}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${deadlineState.className}`}
            >
              {deadlineState.label}
            </span>
          </dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 py-2">
          <dt className="font-bold uppercase text-[#64748B]">Edit deadline</dt>
          <dd className="flex min-w-[220px] flex-1 items-center gap-2 sm:max-w-[320px]">
            <input
              type="date"
              value={deadlineToInputValue(report.deadlineAt)}
              onChange={(event) => void handleDeadlineChange(event.target.value)}
              disabled={busy}
              aria-label={`Deadline for ${card.title}`}
              className="h-8 min-w-0 flex-1 rounded-md border border-[#CBD5E1] bg-white px-2 text-xs font-semibold text-[#334155] outline-none focus:border-[#2A6BB5]"
            />
            <button
              type="button"
              onClick={() => void handleDeadlineChange("")}
              disabled={busy || !report.deadlineAt}
              className="h-8 rounded-md border border-[#D9E3EF] px-2 text-xs font-bold text-[#64748B] hover:bg-white disabled:opacity-40"
            >
              Clear
            </button>
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Link
          href={editHref}
          className="inline-flex h-8 min-w-[52px] items-center justify-center rounded-lg bg-[#1B4F8A] px-2.5 text-center text-white hover:bg-[#153C6A]"
          style={reportActionButtonStyle}
        >
          Edit
        </Link>
        <Link
          href={previewHref}
          className="inline-flex h-8 min-w-[70px] items-center justify-center rounded-lg border border-[#CBD5E1] px-2.5 text-center text-[#334155] hover:bg-[#F8FAFC]"
          style={reportActionButtonStyle}
        >
          Preview
        </Link>
        <button
          type="button"
          onClick={handleDuplicate}
          disabled={busy}
          className="inline-flex h-8 min-w-[94px] items-center justify-center rounded-lg border border-[#E5E7EB] px-2.5 text-[#2B2B2B] hover:bg-[#F3F4F6] disabled:opacity-50"
          style={reportActionButtonStyle}
        >
          Duplicate
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={busy}
          className="inline-flex h-8 min-w-[72px] items-center justify-center rounded-lg border border-[#EF4B4D]/30 px-2.5 text-[#EF4B4D] hover:bg-[#EF4B4D]/10 disabled:opacity-50"
          style={reportActionButtonStyle}
        >
          Delete
        </button>
      </div>
    </article>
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

  const filteredReports = reports.filter((report) => {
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
  const activeReports = reports.filter((report) => report.status !== "exported");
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
  const nextDeadlineReport = activeReports
    .filter((report) => report.deadlineAt)
    .sort(
      (a, b) =>
        new Date(a.deadlineAt ?? 0).getTime() -
        new Date(b.deadlineAt ?? 0).getTime(),
    )[0];
  const reportGroups: Array<{
    key: string;
    title: string;
    description: string;
    reports: SavedReport[];
  }> = [
    {
      key: "draft",
      title: "Draft",
      description: "Reports still being written or assembled.",
      reports: filteredReports.filter((report) => report.status === "draft"),
    },
    {
      key: "review",
      title: "Ready for review",
      description: "Reports ready to check before export, including items needing review.",
      reports: filteredReports.filter(
        (report) =>
          report.status === "ready" || report.status === "needs_review",
      ),
    },
    {
      key: "history",
      title: "History",
      description: "Reports that have already been exported.",
      reports: filteredReports.filter((report) => report.status === "exported"),
    },
  ];

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["เลยกำหนด", String(overdueCount), "Active reports past deadline", "#C2414B", "#FEF2F2", "!"],
          ["ครบกำหนด 7 วัน", String(dueSoonCount), "Due today through next 7 days", "#A16207", "#FFFBEB", "7"],
          ["ยังไม่กำหนดวัน", String(noDeadlineCount), "Active reports without deadline", "#475569", "#F1F5F9", "—"],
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
            className="rounded-xl border border-[#D9E3EF] bg-white p-4"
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
          <p className="text-xs font-bold uppercase tracking-normal text-[#2A6BB5]">
            Start a report
          </p>
          <h2 className="mt-1 text-base font-bold text-[#172033]">
            เลือกรูปแบบรายงาน
          </h2>
        </div>
        <CreateReportActions />
      </section>

      <section className="mt-9 border-t border-[#D4DEE9] pt-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#172033]">Saved Reports</h2>
            <p className="mt-1 text-xs text-[#64748B]">
              {filteredReports.length} of {reports.length} reports shown
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search reports..."
              className="h-10 w-52 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm outline-none focus:border-[#2A6BB5] focus:ring-2 focus:ring-[#D5E6F5]"
            />
            <div className="relative">
              <select
                value={typeFilter}
                onChange={(event) =>
                  setTypeFilter(event.target.value as "all" | NormalizedReportType)
                }
                className="h-10 appearance-none rounded-lg border border-[#CBD5E1] bg-white pl-3 pr-12 text-sm text-[#475569] outline-none focus:border-[#2A6BB5]"
              >
                <option value="all">All types</option>
                <option value="full_cut_fill">Full Cut & Fill</option>
                <option value="pre_analysis">Pre-Analysis</option>
              </select>
              <span className="pointer-events-none absolute right-4 top-1/2 flex h-4 w-4 -translate-y-1/2 items-center justify-center text-[#64748B]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  className="h-4 w-4"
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
              {reports.length === 0 ? "No saved reports yet" : "No matching reports"}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              {reports.length === 0
                ? "Choose a report type above to create the first draft."
                : "Try a different search term or report type."}
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-7">
            {reportGroups
              .filter((group) => group.reports.length > 0)
              .map((group) => (
                <div key={group.key}>
                  <div className="mb-3 flex flex-wrap items-end justify-between gap-2 border-b border-[#D9E3EF] pb-2">
                    <div>
                      <h3 className="text-base font-bold text-[#172033]">
                        {group.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        {group.description}
                      </p>
                    </div>
                    <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-[#64748B] ring-1 ring-[#D9E3EF]">
                      {group.reports.length}
                    </span>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {group.reports.map((report) => (
                      <ReportCard
                        key={report.id}
                        report={report}
                        onRefresh={refresh}
                      />
                    ))}
                  </div>
                </div>
              ))}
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
