"use client";

import Link from "next/link";

export function ReportNotFound({ message }: { message?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F3F4F6] px-6">
      <div className="max-w-md rounded-xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
        <h1 className="text-lg font-bold text-[#2B2B2B]">Report Not Found</h1>
        <p className="mt-2 text-sm text-[#6B7280]">
          {message ||
            "This report does not exist or may have been deleted. Please go back to the dashboard and select another report."}
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-block rounded-xl bg-[#0869D8] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0557B8]"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
