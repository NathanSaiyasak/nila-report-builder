interface RiskCardProps {
  title: string;
  problem: string;
  solution: string;
  impactLine1: string;
  impactHighlight: string;
  impactLine3: string;
  cardCount?: number;
}

function getRiskCardTypography(cardCount: number) {
  if (cardCount >= 4) {
    return {
      headerTitle: "text-[18px]",
      headerMinH: "min-h-[88px]",
      sectionLabel: "text-[20px]",
      body: "text-[18px]",
      highlight: "text-[28px]",
      padding: "px-[16px] py-[16px]",
      bulletGap: "space-y-[8px]",
    };
  }

  if (cardCount === 1) {
    return {
      headerTitle: "text-[26px]",
      headerMinH: "min-h-[96px]",
      sectionLabel: "text-[24px]",
      body: "text-[22px]",
      highlight: "text-[36px]",
      padding: "px-[28px] py-[22px]",
      bulletGap: "space-y-[10px]",
    };
  }

  return {
    headerTitle: "text-[24px]",
    headerMinH: "min-h-[96px]",
    sectionLabel: "text-[24px]",
    body: "text-[22px]",
    highlight: "text-[36px]",
    padding: "px-[24px] py-[22px]",
    bulletGap: "space-y-[10px]",
  };
}

export function RiskCard({
  title,
  problem,
  solution,
  impactLine1,
  impactHighlight,
  impactLine3,
  cardCount = 3,
}: RiskCardProps) {
  const typography = getRiskCardTypography(cardCount);
  const bodySectionClass = `flex min-h-0 flex-1 flex-col overflow-hidden border border-[#E5E7EB] bg-white ${typography.padding}`;

  const problems = problem
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const line1 = impactLine1?.trim() ?? "";
  const highlight = impactHighlight?.trim() ?? "";
  const line3 = impactLine3?.trim() ?? "";
  const hasImpact = Boolean(line1 || highlight || line3);

  return (
    <div className="flex h-full min-h-0 flex-col gap-[2px]">
      <div
        className={`flex ${typography.headerMinH} shrink-0 items-center justify-center rounded-t-[12px] bg-[#EF4B4D] ${typography.padding} text-center`}
      >
        <h3
          className={`${typography.headerTitle} font-bold leading-snug text-white`}
        >
          {title || "—"}
        </h3>
      </div>

      <div className={`${bodySectionClass} rounded-none`}>
        <p
          className={`mb-[12px] shrink-0 ${typography.sectionLabel} font-bold text-[#EF4B4D]`}
        >
          ปัญหา
        </p>
        {problems.length > 0 ? (
          <ul
            className={`min-h-0 ${typography.bulletGap} ${typography.body} leading-relaxed text-[#2B2B2B]`}
          >
            {problems.map((item, i) => (
              <li key={i} className="flex gap-[10px]">
                <span className="shrink-0 font-bold text-[#EF4B4D]">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={`${typography.body} text-[#6B7280]`}>—</p>
        )}
      </div>

      <div className={`${bodySectionClass} rounded-none`}>
        <p
          className={`mb-[12px] shrink-0 ${typography.sectionLabel} font-bold text-[#008542]`}
        >
          แนวทางแก้ไข
        </p>
        <p
          className={`min-h-0 ${typography.body} leading-relaxed text-[#2B2B2B]`}
        >
          {solution || "—"}
        </p>
      </div>

      <div
        className={`${bodySectionClass} justify-center rounded-none rounded-b-[12px] text-left`}
      >
        {hasImpact ? (
          <>
            {line1 && (
              <p className={`${typography.body} leading-snug text-[#2B2B2B]`}>
                {line1}
              </p>
            )}
            {highlight && (
              <p
                className={`${typography.highlight} font-bold leading-tight text-[#0869D8] ${
                  line1 ? "mt-[8px]" : ""
                }`}
              >
                {highlight}
              </p>
            )}
            {line3 && (
              <p
                className={`${typography.body} leading-snug text-[#2B2B2B] ${
                  line1 || highlight ? "mt-[8px]" : ""
                }`}
              >
                {line3}
              </p>
            )}
          </>
        ) : (
          <p
            className={`${typography.highlight} font-bold leading-tight text-[#0869D8]`}
          >
            —
          </p>
        )}
      </div>
    </div>
  );
}
