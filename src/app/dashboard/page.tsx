import { DashboardReportManager } from "@/components/dashboard/DashboardReportManager";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

function getGreetingName(email?: string): string {
  const localPart = email?.split("@")[0]?.trim();
  if (!localPart) return "Nila";
  const withoutLastLetter = localPart.slice(0, -1) || localPart;
  return withoutLastLetter.charAt(0).toUpperCase() + withoutLastLetter.slice(1);
}

export default async function DashboardPage() {
  let email: string | undefined;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    email = user?.email;
  }
  const greetingName = getGreetingName(email);

  return (
    <div className="flex min-h-screen bg-[#EEF2F7]">
      <DashboardSidebar />

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white/95 px-5 py-3 backdrop-blur sm:px-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold text-[#64748B] sm:text-sm">
                Hello, {greetingName} 👋
              </p>
              <p className="text-sm font-bold text-[#1E293B] lg:hidden">
                NILA Report Builder
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#00813C] text-xs font-bold text-white">
                N
              </div>
            </div>
          </div>
        </header>

        <main id="reports" className="px-5 py-7 sm:px-7 lg:px-8">
          <div className="mx-auto max-w-[1500px]">
            <DashboardReportManager />
          </div>
        </main>
      </div>
    </div>
  );
}
