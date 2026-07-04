import Image from "next/image";

interface SolidMetricCardProps {
  label: string;
  amount: string;
  unit?: string;
  badge?: string;
  badgePercent?: string;
  badgeSuffix?: string;
  accent: "blue" | "green" | "brown";
  iconSrc?: string;
  layout: "tall" | "stacked";
  className?: string;
}

const colors = {
  blue: {
    header: "bg-[#0557B8]",
    body: "bg-[#0869D8]",
    footer: "bg-[#0557B8]",
  },
  green: {
    header: "bg-[#006B35]",
    body: "bg-[#008542]",
    footer: "bg-[#006B35]",
  },
  brown: {
    header: "bg-[#5E3F21]",
    body: "bg-[#7C522C]",
    footer: "bg-[#5E3F21]",
  },
};

function MetricHeader({
  label,
  iconSrc,
  headerClass,
}: {
  label: string;
  iconSrc?: string;
  headerClass: string;
}) {
  return (
    <div
      className={`flex shrink-0 items-center px-[32px] py-[20px] ${headerClass}`}
    >
      <p className="min-w-0 flex-1 pr-[5px] text-[28px] font-bold leading-snug text-white whitespace-nowrap">
        {label}
      </p>
      {iconSrc && (
        <Image
          src={iconSrc}
          alt=""
          width={50}
          height={50}
          className="h-[50px] w-[50px] shrink-0 object-contain"
        />
      )}
    </div>
  );
}

function ValueDisplay({
  amount,
  unit = "บาท",
}: {
  amount: string;
  unit?: string;
}) {
  return (
    <div className="flex items-end justify-center gap-[10px]">
      <span className="text-[58px] font-bold leading-none tracking-tight text-white">
        {amount}
      </span>
      <span className="pb-[8px] text-[26px] font-medium leading-none text-white">
        {unit}
      </span>
    </div>
  );
}

function PercentageBadge({
  percent,
  suffix,
  fallback,
}: {
  percent?: string;
  suffix?: string;
  fallback?: string;
}) {
  if (percent && suffix) {
    return (
      <p className="text-center text-[24px] font-medium leading-snug text-white">
        คิดเป็น <span className="font-bold">{percent}</span> {suffix}
      </p>
    );
  }

  return (
    <p className="text-center text-[24px] font-medium leading-snug text-white">
      {fallback}
    </p>
  );
}

export function SolidMetricCard({
  label,
  amount,
  unit = "บาท",
  badge,
  badgePercent,
  badgeSuffix,
  accent,
  iconSrc,
  layout,
  className = "",
}: SolidMetricCardProps) {
  const palette = colors[accent];

  if (layout === "tall") {
    return (
      <div
        className={`relative flex flex-[1.2] flex-col overflow-hidden rounded-[12px] shadow-md ${className}`}
      >
        <MetricHeader
          label={label}
          iconSrc={iconSrc}
          headerClass={palette.header}
        />
        <div
          className={`flex flex-1 items-center justify-center px-[32px] ${palette.body}`}
        >
          <ValueDisplay amount={amount} unit={unit} />
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-1 flex-col gap-[12px] ${className}`}>
      <div className="relative flex flex-1 flex-col overflow-hidden rounded-[12px] shadow-md">
        <MetricHeader
          label={label}
          iconSrc={iconSrc}
          headerClass={palette.header}
        />
        <div
          className={`flex flex-1 items-center justify-center px-[24px] ${palette.body}`}
        >
          <ValueDisplay amount={amount} unit={unit} />
        </div>
      </div>
      {(badge || badgePercent) && (
        <div
          className={`flex shrink-0 items-center justify-center rounded-[12px] px-[24px] py-[18px] shadow-md ${palette.footer}`}
        >
          <PercentageBadge
            percent={badgePercent}
            suffix={badgeSuffix}
            fallback={badge}
          />
        </div>
      )}
    </div>
  );
}
