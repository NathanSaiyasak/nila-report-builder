"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CutFillReport } from "@/components/report/CutFillReport";
import { loadReportData, type ReportData } from "@/lib/report-data";

export default function PreviewReportPage() {
  const [data, setData] = useState<ReportData | null>(null);

  useEffect(() => {
    setData(loadReportData());
  }, []);

  function handlePrint() {
    window.print();
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F3F4F6]">
        <p className="text-sm text-[#6B7280]">Loading report...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F3F4F6] print:bg-white">
      <div className="no-print sticky top-0 z-10 border-b border-[#E5E7EB] bg-white shadow-sm">
        <div className="mx-auto max-w-[1200px] px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-lg font-bold text-[#2B2B2B]">Report Preview</h1>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/reports/new"
                className="rounded-xl border border-[#E5E7EB] bg-white px-5 py-2.5 text-sm font-semibold text-[#2B2B2B] transition-colors hover:bg-[#F3F4F6]"
              >
                Back to Edit
              </Link>
              <button
                type="button"
                onClick={handlePrint}
                className="rounded-xl bg-[#0869D8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0557B8]"
              >
                Print / Save as PDF
              </button>
            </div>
          </div>
          <p className="mt-2 text-xs text-[#6B7280]">
            For best result: Save as PDF, Landscape, no margins.
          </p>
        </div>
      </div>

      <main className="print-area mx-auto max-w-[1200px] px-6 py-8">
        <CutFillReport data={data} />
      </main>
    </div>
  );
}
