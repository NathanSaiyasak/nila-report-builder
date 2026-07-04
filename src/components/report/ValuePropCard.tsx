interface ValuePropCardProps {
  label: string;
  value: string;
  subtext?: string;
  badge?: string;
  valueColor?: "brown" | "blue" | "green";
  icon?: string;
}

const valueColors = {
  brown: "text-[#7C522C]",
  blue: "text-[#0869D8]",
  green: "text-[#008542]",
};

export function ValuePropCard({
  label,
  value,
  subtext,
  badge,
  valueColor = "blue",
  icon,
}: ValuePropCardProps) {
  return (
    <div className="flex flex-1 flex-col rounded-[16px] border border-[#E5E7EB] bg-white p-[24px] shadow-sm">
      {icon && <span className="mb-[12px] text-[32px]">{icon}</span>}
      <p className="text-[18px] font-medium leading-snug text-[#2B2B2B]">
        {label}
      </p>
      <p
        className={`mt-[12px] text-[36px] font-bold leading-none ${valueColors[valueColor]}`}
      >
        {value}
      </p>
      {subtext && (
        <p className="mt-[8px] text-[16px] text-[#6B7280]">{subtext}</p>
      )}
      {badge && (
        <div className="mt-auto pt-[16px]">
          <span className="inline-block rounded-full bg-[#F3F4F6] px-[16px] py-[8px] text-[14px] text-[#6B7280]">
            {badge}
          </span>
        </div>
      )}
    </div>
  );
}
