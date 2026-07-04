interface MetricCardProps {
  label: string;
  value: string;
  sublabel?: string;
  accent?: "blue" | "green" | "brown" | "red";
}

const accentColors = {
  blue: "text-[#0869D8]",
  green: "text-[#008542]",
  brown: "text-[#7C522C]",
  red: "text-[#EF4B4D]",
};

export function MetricCard({
  label,
  value,
  sublabel,
  accent = "blue",
}: MetricCardProps) {
  return (
    <div className="rounded-xl bg-[#F3F4F6] p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-[#6B7280]">
        {label}
      </p>
      <p className={`mt-1 text-2xl font-bold ${accentColors[accent]}`}>
        {value}
      </p>
      {sublabel && (
        <p className="mt-1 text-xs text-[#6B7280]">{sublabel}</p>
      )}
    </div>
  );
}
