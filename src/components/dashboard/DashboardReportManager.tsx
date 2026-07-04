"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  createReport,
  deleteReport,
  duplicateReport,
  formatReportDate,
  getAllReports,
  type SavedReport,
} from "@/lib/report-storage";

function CreateReportButton() {
  const router = useRouter();

  function handleCreate() {
    const report = createReport();
    router.push(`/reports/new?id=${report.id}`);
  }

  return (
    <button
      type="button"
      onClick={handleCreate}
      className="inline-flex items-center gap-2 rounded-xl bg-[#0869D8] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0557B8]"
    >
      + Create New Cut & Fill Report
    </button>
  );
}

function ReportCard({
  report,
  onRefresh,
}: {
  report: SavedReport;
  onRefresh: () => void;
}) {
  const router = useRouter();
  const { data } = report;

  function handleDuplicate() {
    const copy = duplicateReport(report.id);
    if (copy) {
      onRefresh();
    } else {
      alert("Could not duplicate report. Storage may be full.");
    }
  }

  function handleDelete() {
    const confirmed = window.confirm(
      `Delete "${data.reportTitle}"?\n\nThis cannot be undone.`,
    );
    if (!confirmed) return;

    if (deleteReport(report.id)) {
      onRefresh();
    } else {
      alert("Could not delete report.");
    }
  }

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
      <h3 className="text-base font-bold text-[#2B2B2B] line-clamp-2">
        {data.reportTitle || "Untitled Report"}
      </h3>
      <p className="mt-1 text-sm text-[#0869D8]">
        {data.highwayNumber} — {data.routeName}
      </p>
      <p className="mt-1 text-sm text-[#6B7280]">{data.contractorName}</p>
      <p className="mt-2 text-xs text-[#9CA3AF]">
        Updated {formatReportDate(report.updatedAt)}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          href={`/reports/new?id=${report.id}`}
          className="rounded-lg bg-[#0869D8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0557B8]"
        >
          Edit
        </Link>
        <Link
          href={`/reports/preview?id=${report.id}`}
          className="rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs font-semibold text-[#2B2B2B] hover:bg-[#F3F4F6]"
        >
          Preview
        </Link>
        <button
          type="button"
          onClick={handleDuplicate}
          className="rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs font-semibold text-[#2B2B2B] hover:bg-[#F3F4F6]"
        >
          Duplicate
        </button>
        <button
          type="button"
          onClick={handleDelete}
          className="rounded-lg border border-[#EF4B4D]/30 px-3 py-1.5 text-xs font-semibold text-[#EF4B4D] hover:bg-[#EF4B4D]/10"
        >
          Delete
        </button>
      </div>
    </div>
  );
}

export function DashboardReportManager() {
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(() => {
    setReports(getAllReports());
    setLoaded(true);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (!loaded) {
    return <p className="text-sm text-[#6B7280]">Loading reports...</p>;
  }

  return (
    <div>
      <CreateReportButton />

      <div className="mt-8">
        <h3 className="mb-4 text-lg font-bold text-[#2B2B2B]">Saved Reports</h3>

        {reports.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D1D5DB] bg-white p-8 text-center">
            <p className="text-sm text-[#6B7280]">
              No saved reports yet. Click the button above to create your first
              report.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {reports.map((report) => (
              <ReportCard key={report.id} report={report} onRefresh={refresh} />
            ))}
          </div>
        )}

        <p className="mt-6 text-xs text-[#9CA3AF]">
          Reports are saved in this browser only. They will not appear on other
          computers or browsers.
        </p>
      </div>
    </div>
  );
}
