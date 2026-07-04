import { NilaLogo } from "./NilaLogo";

interface ReportHeaderProps {
  title: string;
  subtitle?: string;
}

export function ReportHeader({ title, subtitle }: ReportHeaderProps) {
  return (
    <header className="mb-5 flex shrink-0 items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <div className="mt-1 h-10 w-1 shrink-0 rounded-full bg-[#0869D8]" />
        <div className="min-w-0">
          <h2 className="text-xl font-bold leading-tight text-[#0869D8]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 truncate text-sm text-[#6B7280]">{subtitle}</p>
          )}
        </div>
      </div>
      <div className="shrink-0 pt-1">
        <NilaLogo height={32} />
      </div>
    </header>
  );
}
