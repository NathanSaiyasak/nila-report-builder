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
  signOut,
  type SavedReport,
} from "@/lib/report-service";
import { isSupabaseConfigured } from "@/lib/supabase/config";

function CreateReportButton() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);

  async function handleCreate() {
    if (creating) return;
    setCreating(true);
    try {
      const report = await createReport();
      router.push(`/reports/new?id=${report.id}`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not create report.";
      alert(message);
    } finally {
      setCreating(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCreate}
      disabled={creating}
      className="inline-flex items-center gap-2 rounded-xl bg-[#0869D8] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0557B8] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {creating ? "Creating…" : "+ Create New Cut & Fill Report"}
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
  const [busy, setBusy] = useState(false);
  const { data } = report;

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
      `Delete "${data.reportTitle}"?\n\nThis cannot be undone.`,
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
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base font-bold text-[#2B2B2B] line-clamp-2">
          {data.reportTitle || "Untitled Report"}
        </h3>
        {report.status === "draft" && (
          <span className="shrink-0 rounded-full bg-[#FEF3C7] px-2 py-0.5 text-xs font-semibold text-[#92400E]">
            Draft
          </span>
        )}
      </div>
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
          disabled={busy}
          className="rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs font-semibold text-[#2B2B2B] hover:bg-[#F3F4F6] disabled:opacity-50"
        >
          Duplicate
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={busy}
          className="rounded-lg border border-[#EF4B4D]/30 px-3 py-1.5 text-xs font-semibold text-[#EF4B4D] hover:bg-[#EF4B4D]/10 disabled:opacity-50"
        >
          Delete
        </button>
      </div>
    </div>
  );
}

export function DashboardReportManager() {
  const router = useRouter();
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [signingOut, setSigningOut] = useState(false);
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
    void refresh();
  }, [refresh]);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  if (!loaded) {
    return <p className="text-sm text-[#6B7280]">Loading reports...</p>;
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <CreateReportButton />
        {supabaseEnabled && (
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-semibold text-[#2B2B2B] hover:bg-[#F3F4F6] disabled:opacity-50"
          >
            {signingOut ? "Signing out…" : "Sign Out"}
          </button>
        )}
      </div>

      <div className="mt-8">
        <h3 className="mb-4 text-lg font-bold text-[#2B2B2B]">Saved Reports</h3>

        {loadError && (
          <div className="mb-4 rounded-lg border border-[#EF4B4D]/30 bg-[#EF4B4D]/10 px-4 py-3 text-sm text-[#EF4B4D]">
            {loadError}
          </div>
        )}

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
          {supabaseEnabled
            ? "Reports are saved to your account and available on any device where you sign in."
            : "Supabase is not configured — reports are saved in this browser only."}
        </p>
      </div>
    </div>
  );
}
