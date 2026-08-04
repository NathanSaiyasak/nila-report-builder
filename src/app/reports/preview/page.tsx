"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CutFillReport } from "@/components/report/CutFillReport";
import { ReportNotFound } from "@/components/report/ReportNotFound";
import { AppAlertDialog } from "@/components/ui/AppDialog";
import type { ReportData } from "@/lib/report-data";
import { exportReportPdf, getPdfFilename } from "@/lib/export-report-pdf";
import {
  getReportById,
  isPreAnalysisReport,
  updateReportStatus,
} from "@/lib/report-service";

function PreviewReportContent() {
  const searchParams = useSearchParams();
  const reportId = searchParams.get("id");

  const [data, setData] = useState<ReportData | null>(null);
  const [notFound, setNotFound] = useState(!reportId);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!reportId) return;

    const id = reportId;

    let cancelled = false;

    async function loadReport() {
      try {
        const report = await getReportById(id);
        if (cancelled) return;

        if (!report || !isPreAnalysisReport(report)) {
          setNotFound(true);
          if (report && !isPreAnalysisReport(report)) {
            setLoadError(
              "This report type cannot be previewed with the Pre-Analysis slide viewer.",
            );
          }
          return;
        }

        setData(report.data);
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Could not load report.",
          );
          setNotFound(true);
        }
      }
    }

    void loadReport();

    return () => {
      cancelled = true;
    };
  }, [reportId]);

  async function handleDownloadPdf() {
    if (!data || exporting) return;

    setExportError("");
    setExporting(true);

    try {
      await exportReportPdf({
        filename: getPdfFilename(data.reportTitle),
      });
      if (reportId) {
        void updateReportStatus(reportId, "exported");
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "PDF generation failed. Please try again.";
      setExportError(message);
    } finally {
      setExporting(false);
    }
  }

  function handleBrowserPrint() {
    window.print();
    if (reportId) {
      void updateReportStatus(reportId, "exported");
    }
  }

  if (notFound || !reportId) {
    return (
      <ReportNotFound
        message={
          loadError ||
          "No report ID was provided or this report no longer exists."
        }
      />
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F3F4F6]">
        <p className="text-sm text-[#6B7280]">Loading report...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F3F4F6]">
      <AppAlertDialog
        open={exportError.length > 0}
        title="Could not generate PDF"
        message={exportError}
        onClose={() => setExportError("")}
      />
      <div className="no-print sticky top-0 z-10 border-b border-[#E5E7EB] bg-white shadow-sm">
        <div className="mx-auto max-w-[1200px] px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-lg font-bold text-[#2B2B2B]">Report Preview</h1>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/dashboard"
                className="rounded-xl border border-[#E5E7EB] bg-white px-5 py-2.5 text-sm font-semibold text-[#2B2B2B] transition-colors hover:bg-[#F3F4F6]"
              >
                Back to Dashboard
              </Link>
              <Link
                href={`/reports/new?id=${reportId}`}
                className="rounded-xl border border-[#E5E7EB] bg-white px-5 py-2.5 text-sm font-semibold text-[#2B2B2B] transition-colors hover:bg-[#F3F4F6]"
              >
                Back to Edit
              </Link>
              <button
                type="button"
                onClick={handleBrowserPrint}
                className="rounded-xl border border-[#E5E7EB] bg-white px-5 py-2.5 text-sm font-semibold text-[#2B2B2B] transition-colors hover:bg-[#F3F4F6]"
              >
                Browser Print
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={exporting}
                className="rounded-xl bg-[#0869D8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0557B8] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {exporting ? "Generating PDF…" : "Download PDF"}
              </button>
            </div>
          </div>
          {exportError && (
            <p className="mt-2 text-xs text-[#EF4B4D]">{exportError}</p>
          )}
          <p className="mt-2 text-xs text-[#6B7280]">
            Use Download PDF for a 16:9 slide export. Browser Print is a
            fallback only.
          </p>
        </div>
      </div>

      <main className="print-area mx-auto max-w-[1200px] px-6 py-8">
        <CutFillReport data={data} />
      </main>
    </div>
  );
}

export default function PreviewReportPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F3F4F6]">
          <p className="text-sm text-[#6B7280]">Loading report...</p>
        </div>
      }
    >
      <PreviewReportContent />
    </Suspense>
  );
}
