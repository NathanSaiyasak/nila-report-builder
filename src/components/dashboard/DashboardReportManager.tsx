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
import { isSupabaseConfigured } from "@/lib/supabase/config";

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

function CreateReportActions() {
  const router = useRouter();
  const [creatingType, setCreatingType] = useState<NormalizedReportType | null>(
    null,
  );

  async function handleCreate(type: NormalizedReportType) {
    if (creatingType) return;
    setCreatingType(type);
    try {
      const report = await createReport(type);
      router.push(getReportEditPath(report));
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not create report.";
      alert(message);
    } finally {
      setCreatingType(null);
    }
  }

  const busy = creatingType !== null;

  return (
    <div id="create-report" className="grid gap-3 md:grid-cols-2">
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
  const card = getReportCardCopy(report);
  const typeLabel = getReportTypeLabel(report);
  const editHref = getReportEditPath(report);
  const previewHref = getReportPreviewPath(report);
  const statusCopy = reportStatusCopy[report.status];

  async function handleDuplicate() {
    if (busy) return;
    setBusy(true);
    try {
      const copy = await duplicateReport(report.id);
      if (copy) {
        onRefresh();
      } else {
        alert("Could not duplicate report.");
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not duplicate report.";
      alert(message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    const confirmed = window.confirm(
      `Delete "${card.title}"?\n\nThis cannot be undone.`,
    );
    if (!confirmed) return;

    if (busy) return;
    setBusy(true);
    try {
      const ok = await deleteReport(report.id);
      if (ok) {
        onRefresh();
      } else {
        alert("Could not delete report.");
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not delete report.";
      alert(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="rounded-xl border border-[#D9E3EF] bg-white p-5 transition hover:border-[#ABCDEB]">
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
  const fullCount = reports.filter(isFullCutFillReport).length;
  const draftCount = reports.filter((report) => report.status === "draft").length;
  const readyCount = reports.filter(
    (report) => report.status === "ready" || report.status === "exported",
  ).length;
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
          ["รายงานทั้งหมด", String(reports.length), "All saved reports", "#1B4F8A", "#EEF4FB"],
          ["Full Cut & Fill", String(fullCount), "Measured A4 reports", "#1D5630", "#EDFAF3"],
          ["พร้อมใช้งาน", String(readyCount), "Ready or exported", "#047857", "#ECFDF5"],
          ["ฉบับร่าง", String(draftCount), "Reports in progress", "#B45309", "#FFFBEB"],
          ["Storage", supabaseEnabled ? "Cloud" : "Local", supabaseEnabled ? "Synced to account" : "This browser only", "#475569", "#F1F5F9"],
        ].map(([label, value, detail, color, background]) => (
          <div
            key={label}
            className="rounded-xl border border-[#D9E3EF] bg-white p-4"
          >
            <div
              className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg text-sm font-black"
              style={{ color, background }}
            >
              {label === "รายงานทั้งหมด" ? "▤" : label === "พร้อมใช้งาน" ? "✓" : label === "ฉบับร่าง" ? "◷" : "◆"}
            </div>
            <p className="text-xl font-extrabold tabular-nums" style={{ color }}>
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
