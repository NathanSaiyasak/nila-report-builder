interface ReportHeaderProps {
  title: string;
  subtitle?: string;
}

export function ReportHeader({ title, subtitle }: ReportHeaderProps) {
  return (
    <header className="mb-6 flex shrink-0 items-start justify-between border-b border-[#E5E7EB] pb-4">
      <div>
        <h2 className="text-lg font-bold text-[#0869D8]">{title}</h2>
        {subtitle && (
          <p className="mt-0.5 text-sm text-[#6B7280]">{subtitle}</p>
        )}
      </div>
      <div className="flex h-10 w-28 items-center justify-center rounded-lg bg-[#0869D8] text-xs font-bold tracking-wider text-white">
        NILA
      </div>
    </header>
  );
}
