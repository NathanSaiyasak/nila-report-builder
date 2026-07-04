interface SolidMetricCardProps {
  label: string;
  value: string;
  badge?: string;
  accent: "blue" | "green" | "brown";
  icon?: string;
}

const accentBg = {
  blue: "bg-[#0869D8]",
  green: "bg-[#008542]",
  brown: "bg-[#7C522C]",
};

const badgeBg = {
  blue: "bg-[#0557B8]",
  green: "bg-[#006B35]",
  brown: "bg-[#5E3F21]",
};

export function SolidMetricCard({
  label,
  value,
  badge,
  accent,
  icon,
}: SolidMetricCardProps) {
  return (
    <div
      className={`relative flex flex-1 flex-col justify-between overflow-hidden rounded-[20px] ${accentBg[accent]} p-[28px] text-white shadow-md`}
    >
      {icon && (
        <span className="absolute right-[24px] top-[24px] text-[36px] opacity-80">
          {icon}
        </span>
      )}
      <p className="text-[20px] font-medium leading-snug opacity-90">{label}</p>
      <p className="mt-[16px] text-[44px] font-bold leading-none tracking-tight">
        {value}
      </p>
      {badge && (
        <div
          className={`mt-[20px] inline-block self-start rounded-full px-[20px] py-[8px] text-[16px] font-medium ${badgeBg[accent]}`}
        >
          {badge}
        </div>
      )}
    </div>
  );
}
