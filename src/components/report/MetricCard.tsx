interface MetricCardProps {
  label: string;
  value: string;
  sublabel?: string;
  accent?: "blue" | "green" | "brown" | "red";
  size?: "default" | "large";
  highlight?: boolean;
}

const accentStyles = {
  blue: {
    text: "text-[#0869D8]",
    border: "border-[#0869D8]/20",
    bg: "bg-[#0869D8]/5",
    bar: "bg-[#0869D8]",
  },
  green: {
    text: "text-[#008542]",
    border: "border-[#008542]/20",
    bg: "bg-[#008542]/5",
    bar: "bg-[#008542]",
  },
  brown: {
    text: "text-[#7C522C]",
    border: "border-[#7C522C]/20",
    bg: "bg-[#7C522C]/5",
    bar: "bg-[#7C522C]",
  },
  red: {
    text: "text-[#EF4B4D]",
    border: "border-[#EF4B4D]/20",
    bg: "bg-[#EF4B4D]/5",
    bar: "bg-[#EF4B4D]",
  },
};

export function MetricCard({
  label,
  value,
  sublabel,
  accent = "blue",
  size = "default",
  highlight = false,
}: MetricCardProps) {
  const styles = accentStyles[accent];
  const valueSize = size === "large" ? "text-3xl" : "text-2xl";

  return (
    <div
      className={`relative overflow-hidden rounded-xl border bg-white p-4 shadow-sm ${styles.border} ${
        highlight ? `${styles.bg} ring-2 ring-[#0869D8]/30` : ""
      }`}
    >
      <div className={`absolute left-0 top-0 h-1 w-full ${styles.bar}`} />
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
        {label}
      </p>
      <p className={`mt-2 font-bold leading-tight ${valueSize} ${styles.text}`}>
        {value}
      </p>
      {sublabel && (
        <p className="mt-1.5 text-xs leading-snug text-[#6B7280]">{sublabel}</p>
      )}
      {highlight && (
        <span className="absolute right-3 top-3 rounded-full bg-[#0869D8] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
          Best
        </span>
      )}
    </div>
  );
}
