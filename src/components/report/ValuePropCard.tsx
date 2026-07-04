import Image from "next/image";

interface ValuePropCardProps {
  label: string;
  amount: string;
  unit?: string;
  subtext?: string;
  subtextBesideValue?: boolean;
  badge?: string;
  valueColor?: "brown" | "blue" | "green";
  iconSrc?: string;
}

const valueColors = {
  brown: "text-[#7C522C]",
  blue: "text-[#0869D8]",
  green: "text-[#008542]",
};

export function ValuePropCard({
  label,
  amount,
  unit,
  subtext,
  subtextBesideValue = false,
  badge,
  valueColor = "blue",
  iconSrc,
}: ValuePropCardProps) {
  return (
    <div className="flex flex-1 flex-col rounded-[16px] border border-black/30 bg-white p-[24px] shadow-sm">
      {iconSrc && (
        <div className="mb-[28px]">
          <Image
            src={iconSrc}
            alt=""
            width={72}
            height={72}
            className="h-[72px] w-auto object-contain object-left"
          />
        </div>
      )}
      <p className="text-[24px] font-bold leading-snug text-[#2B2B2B]">
        {label}
      </p>
      <div className="mt-[16px] flex flex-wrap items-end gap-x-[12px] gap-y-[8px]">
        <span
          className={`text-[56px] font-extrabold leading-none ${valueColors[valueColor]}`}
        >
          {amount}
        </span>
        {unit && (
          <span
            className={`pb-[8px] text-[28px] font-medium leading-none ${valueColors[valueColor]}`}
          >
            {unit}
          </span>
        )}
        {subtext && subtextBesideValue && (
          <span className="max-w-[320px] pb-[8px] text-[20px] leading-snug text-[#6B7280]">
            {subtext}
          </span>
        )}
      </div>
      {subtext && !subtextBesideValue && (
        <p className="mt-[12px] text-[20px] leading-snug text-[#6B7280]">
          {subtext}
        </p>
      )}
      {badge && (
        <div className="mt-[12px]">
          <span className="inline-block rounded-full bg-[#D9D9D9] px-[20px] py-[12px] text-[17px] leading-snug text-[#656565]">
            {badge}
          </span>
        </div>
      )}
    </div>
  );
}
