"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { FullCutFillReportEditor } from "@/components/full-cut-fill/FullCutFillReportEditor";
import { ReportNotFound } from "@/components/report/ReportNotFound";
import type { FullCutFillReportData } from "@/lib/full-cut-fill/types";
import type { FullCutFillSavedReport } from "@/lib/report-service";
import {
  getReportById,
  isFullCutFillReport,
} from "@/lib/report-service";

function FullCutFillEditShell({
  report,
}: {
  report: FullCutFillSavedReport;
}) {
  const [data, setData] = useState<FullCutFillReportData>(report.data);
  return (
    <FullCutFillReportEditor
      key={report.id}
      reportId={report.id}
      reportStatus={report.status}
      data={data}
      onChange={setData}
      onSaved={setData}
    />
  );
}

function FullCutFillEditContent() {
  const searchParams = useSearchParams();
  const reportId = searchParams.get("id");

  const [report, setReport] = useState<FullCutFillSavedReport | null>(null);
  const [loadError, setLoadError] = useState("");
  const [loaded, setLoaded] = useState(!reportId);
  const [wrongType, setWrongType] = useState(false);

  useEffect(() => {
    if (!reportId) return;

    const id = reportId;
    let cancelled = false;

    async function loadReport() {
      try {
        const loadedReport = await getReportById(id);
        if (cancelled) return;

        if (!loadedReport) {
          setReport(null);
          return;
        }

        if (!isFullCutFillReport(loadedReport)) {
          setWrongType(true);
          setLoadError(
            "This report type cannot be edited with the Full Cut & Fill editor.",
          );
          setReport(null);
          return;
        }

        setWrongType(false);
        setLoadError("");
        setReport(loadedReport);
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Could not load report.",
          );
          setReport(null);
        }
      } finally {
        if (!cancelled) {
          setLoaded(true);
        }
      }
    }

    void loadReport();

    return () => {
      cancelled = true;
    };
  }, [reportId]);

  if (!reportId) {
    return (
      <ReportNotFound message="No report ID was provided or this report no longer exists." />
    );
  }

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F3F4F6]">
        <p className="text-sm text-[#6B7280]">Loading report...</p>
      </div>
    );
  }

  if (!report) {
    return (
      <ReportNotFound
        message={
          loadError ||
          (wrongType
            ? "This report type cannot be edited with the Full Cut & Fill editor."
            : "No report ID was provided or this report no longer exists.")
        }
      />
    );
  }

  return <FullCutFillEditShell report={report} />;
}

export default function FullCutFillNewPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F3F4F6]">
          <p className="text-sm text-[#6B7280]">Loading...</p>
        </div>
      }
    >
      <FullCutFillEditContent />
    </Suspense>
  );
}
