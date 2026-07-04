"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CutFillReport } from "@/components/report/CutFillReport";
import {
  DEFAULT_REPORT_DATA,
  loadReportData,
  type ReportData,
} from "@/lib/report-data";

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
      <header className="no-print sticky top-0 z-10 border-b border-[#E5E7EB] bg-white px-6 py-4 shadow-sm">
        <div className="mx-auto flex max-w-[960px] items-center justify-between">
          <div>
            <Link
              href="/reports/new"
              className="text-sm text-[#0869D8] hover:underline"
            >
              ← Edit Report
            </Link>
            <h1 className="mt-1 text-lg font-bold text-[#2B2B2B]">
              Report Preview
            </h1>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handlePrint}
              className="rounded-xl bg-[#0869D8] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0557B8]"
            >
              Print / Save as PDF
            </button>
            <Link
              href="/dashboard"
              className="rounded-xl border border-[#E5E7EB] px-6 py-2.5 text-sm font-semibold text-[#2B2B2B] transition-colors hover:bg-[#F3F4F6]"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[960px] px-6 py-8 print:max-w-none print:p-0">
        <CutFillReport data={data} />
      </main>
    </div>
  );
}
