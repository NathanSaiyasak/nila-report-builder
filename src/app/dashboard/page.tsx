import { DashboardReportManager } from "@/components/dashboard/DashboardReportManager";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen bg-[#EEF2F7]">
      <DashboardSidebar />

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white/95 px-5 py-3 backdrop-blur sm:px-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold text-[#64748B]">
                NILA / รายงาน Cut & Fill
              </p>
              <p className="text-sm font-bold text-[#1E293B] lg:hidden">
                NILA Report Builder
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1B4F8A] text-xs font-bold text-white">
                N
              </div>
            </div>
          </div>
        </header>

        <main id="reports" className="px-5 py-7 sm:px-7 lg:px-8">
          <div className="mx-auto max-w-[1500px]">
            <div className="mb-7">
              <p className="text-xs font-bold uppercase tracking-normal text-[#2A6BB5]">
                Cut & Fill workspace
              </p>
              <h1 className="mt-1 text-2xl font-extrabold text-[#172033]">
                รายงาน Cut & Fill
              </h1>
              <p className="mt-1 text-sm text-[#64748B]">
                Create, review, and export structured NILA engineering reports.
              </p>
            </div>
            <DashboardReportManager />
          </div>
        </main>
      </div>
    </div>
  );
}
