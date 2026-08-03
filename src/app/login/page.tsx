"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { NilaLogo } from "@/components/report/NilaLogo";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (!isSupabaseConfigured()) {
        router.push("/dashboard");
        return;
      }

      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      router.push(nextPath);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen overflow-hidden bg-[#0D2E52]">
      <section className="relative hidden min-h-screen w-[56%] overflow-hidden lg:flex">
        <div
          className="absolute inset-0 scale-105 bg-cover bg-center opacity-30 grayscale"
          style={{
            backgroundImage:
              "url('/design/nila-cut-fill-route-map.png')",
          }}
        />
        <div className="nila-grid-pattern absolute inset-0 opacity-70" />
        <div className="nila-contour-pattern absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#0D2E52]/92 via-[#1B4F8A]/78 to-[#153C6A]/95" />

        <div className="relative z-10 flex min-h-screen w-full flex-col p-12">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15">
              <NilaLogo height={34} variant="light" />
            </div>
            <div>
              <p className="text-base font-bold tracking-wide text-white">
                NILA Solutions
              </p>
              <p className="text-xs text-[#7FB5DF]">Engineering Intelligence</p>
            </div>
          </div>

          <div className="my-auto max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-md bg-white/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#ABCDEB] ring-1 ring-white/10">
              <span className="h-2 w-2 rounded-full bg-[#2D7D46]" />
              Internal engineering tool
            </span>
            <h1 className="mt-7 text-5xl font-black tracking-tight text-white">
              NILA
            </h1>
            <p className="mt-1 text-2xl font-light text-[#7FB5DF]">
              Report Builder
            </p>
            <p className="mt-6 max-w-md text-base leading-8 text-[#D5E6F5]">
              ระบบสร้างรายงานและเอกสารจากรูปแบบที่กำหนดไว้
              ช่วยลดงานซ้ำและรองรับการทำเอกสารแบบอัตโนมัติ
            </p>
            <div className="mt-10 grid max-w-md grid-cols-3 gap-5 border-t border-white/10 pt-7">
              {[
                ["Templates", "Reusable formats"],
                ["Automation", "Less manual work"],
                ["Documents", "Standardized output"],
              ].map(([value, label]) => (
                <div key={label}>
                  <p className="text-lg font-bold text-white">{value}</p>
                  <p className="mt-1 text-[11px] text-[#7FB5DF]">{label}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-[#4A90D4]">
            © 2026 NILA Solutions Co., Ltd.
          </p>
        </div>
      </section>

      <section className="flex min-h-screen flex-1 items-center justify-center bg-[#F8FAFC] px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <NilaLogo height={42} />
            <span className="font-bold text-[#153C6A]">NILA Report Builder</span>
          </div>

          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2A6BB5]">
            Secure workspace
          </p>
          <h2 className="mt-2 text-3xl font-extrabold text-[#172033]">
            เข้าสู่ระบบ
          </h2>
          <p className="mt-2 text-sm text-[#64748B]">
            Sign in to manage reports and document templates.
          </p>

          {error ? (
            <div className="mt-6 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-[#334155]">
                อีเมล
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@nila.co.th"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-3 text-sm text-[#172033] outline-none transition focus:border-[#2A6BB5] focus:ring-2 focus:ring-[#D5E6F5]"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-[#334155]">
                รหัสผ่าน
              </span>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-3 pr-16 text-sm text-[#172033] outline-none transition focus:border-[#2A6BB5] focus:ring-2 focus:ring-[#D5E6F5]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#2A6BB5]"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#1B4F8A] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#153C6A] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in…" : "Sign In"}
            </button>
          </form>

          {!isSupabaseConfigured() ? (
            <p className="mt-5 rounded-lg bg-[#EEF4FB] px-3 py-2 text-xs text-[#1B4F8A]">
              Local mode is active. Reports will be stored in this browser.
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F3F4F6]">
          <p className="text-sm text-[#6B7280]">Loading...</p>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
