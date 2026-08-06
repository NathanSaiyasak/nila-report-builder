"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/lib/report-service";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { NilaLogo } from "@/components/report/NilaLogo";

export function DashboardSidebar() {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const supabaseEnabled = isSupabaseConfigured();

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

  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-[#0D2E52] lg:flex">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <div className="flex h-10 w-10 items-center justify-center">
          <NilaLogo height={32} variant="light" />
        </div>
        <div>
          <p className="text-sm font-bold text-white">NILA</p>
          <p className="text-xs text-[#7FB5DF]">Report Builder</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-5">
        <a
          href="#reports"
          className="flex items-center gap-3 rounded-lg bg-[#1B4F8A] px-3 py-2.5 text-sm font-semibold text-white"
        >
          <span aria-hidden="true">▤</span> รายงานทั้งหมด
        </a>
      </nav>

      {supabaseEnabled && (
        <div className="border-t border-white/10 px-4 py-4">
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 text-sm font-bold text-[#ABCDEB] transition hover:bg-white/10 hover:text-white disabled:opacity-50"
            style={{ borderRadius: 999, fontSize: 13, fontWeight: 700 }}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
              <path
                d="M6.5 3H3.75A1.25 1.25 0 0 0 2.5 4.25v7.5A1.25 1.25 0 0 0 3.75 13H6.5M9.5 5L12.5 8M12.5 8L9.5 11M12.5 8H6"
                stroke="currentColor"
                strokeWidth="1.45"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {signingOut ? "Signing out..." : "Sign Out"}
          </button>
        </div>
      )}
    </aside>
  );
}
