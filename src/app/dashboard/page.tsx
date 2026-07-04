import { DashboardReportManager } from "@/components/dashboard/DashboardReportManager";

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
            Create and manage Cut & Fill report drafts
          </p>
        </div>

        <DashboardReportManager />
      </main>
    </div>
  );
}
