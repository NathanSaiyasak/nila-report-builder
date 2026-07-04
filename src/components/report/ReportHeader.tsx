import { NilaLogo } from "./NilaLogo";

interface ReportHeaderProps {
  title: string;
  subtitle?: string;
}

export function ReportHeader({ title, subtitle }: ReportHeaderProps) {
  return (
    <header className="mb-[32px] flex shrink-0 items-start justify-between gap-[32px] border-b border-[#E5E7EB] pb-[20px]">
      <div className="flex min-w-0 flex-1 items-start gap-[20px]">
        <div className="mt-[8px] h-[52px] w-[6px] shrink-0 rounded-full bg-[#0869D8]" />
        <div className="min-w-0">
          <h2 className="text-[38px] font-bold leading-tight text-[#0869D8]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-[10px] text-[20px] text-[#6B7280]">{subtitle}</p>
          )}
        </div>
      </div>
      <div className="shrink-0 pt-[2px]">
        <NilaLogo height={56} />
      </div>
    </header>
  );
}
