import Link from "next/link";

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-[#F3F4F6]">
      <header className="border-b border-[#E5E7EB] bg-white px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-[#0869D8]">
              NILA Report Builder
            </h1>
            <p className="text-sm text-[#6B7280]">
              Internal report generator for NILA Solutions
            </p>
          </div>
          <div className="flex h-10 w-24 items-center justify-center rounded-lg bg-[#0869D8] text-xs font-bold tracking-wider text-white">
            NILA
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-[#2B2B2B]">Dashboard</h2>
          <p className="mt-1 text-sm text-[#6B7280]">
            Create and preview engineering reports
          </p>
        </div>

        <Link
          href="/reports/new"
          className="mb-8 inline-flex items-center gap-2 rounded-xl bg-[#0869D8] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0557B8]"
        >
          + Create Cut & Fill Report
        </Link>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
            <div className="mb-3 inline-block rounded-full bg-[#0869D8]/10 px-3 py-1 text-xs font-semibold text-[#0869D8]">
              Available
            </div>
            <h3 className="text-lg font-bold text-[#2B2B2B]">
              Cut & Fill Pre-Analysis Report
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">
              6-slide landscape report covering project value, earthwork
              analysis, risk assessment, deliverables, and competitor comparison.
            </p>
            <Link
              href="/reports/new"
              className="mt-4 inline-block text-sm font-semibold text-[#0869D8] hover:underline"
            >
              Create report →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
