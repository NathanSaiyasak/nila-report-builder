import type { ReportData } from "@/lib/report-data";
import { buildReportSubtitle } from "@/lib/report-design";
import { NilaLogo } from "../NilaLogo";
import { RiskCard } from "../RiskCard";
import { Slide } from "../Slide";

interface RiskSlideProps {
  data: ReportData;
}

function getRiskLayout(cardCount: number) {
  switch (cardCount) {
    case 1:
      return {
        gap: "gap-[28px]",
        containerClass: "justify-center",
        cardClass: "w-full max-w-[780px] shrink-0",
      };
    case 2:
      return {
        gap: "gap-[24px]",
        containerClass: "",
        cardClass: "min-w-0 flex-1",
      };
    case 4:
      return {
        gap: "gap-[16px]",
        containerClass: "",
        cardClass: "min-w-0 flex-1",
      };
    default:
      return {
        gap: "gap-[28px]",
        containerClass: "",
        cardClass: "min-w-0 flex-1",
      };
  }
}

export function RiskSlide({ data }: RiskSlideProps) {
  const cardCount = data.riskCards.length;
  const layout = getRiskLayout(cardCount);

  return (
    <Slide noPadding className="bg-white">
      <header className="flex h-[180px] shrink-0 items-start justify-between gap-[32px] border-b border-[#E5E7EB] bg-white px-[60px] pt-[44px]">
        <div className="flex min-w-0 flex-1 items-stretch gap-[14px]">
          <div className="w-[8px] shrink-0 self-stretch bg-[#0869D8]" />
          <div className="min-w-0">
            <h2 className="text-[44px] font-bold leading-tight text-[#0869D8]">
              ความเสี่ยงที่อาจเกิดขึ้น
            </h2>
            <p className="text-[30px] leading-snug text-[#6B7280]">
              {buildReportSubtitle(data)}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 pt-[6px]">
          <NilaLogo height={76} />
        </div>
      </header>

      <div className="flex flex-1 flex-col overflow-hidden bg-[#F3F4F6] px-[60px] pb-[48px] pt-[32px]">
        <div
          className={`flex min-h-0 flex-1 items-stretch overflow-hidden ${layout.gap} ${layout.containerClass}`}
        >
          {data.riskCards.map((card, i) => (
            <div key={`risk-card-${i}`} className={`${layout.cardClass} flex min-h-0 h-full`}>
              <RiskCard
                title={card.title}
                problem={card.problem}
                solution={card.solution}
                impactLine1={card.impactLine1}
                impactHighlight={card.impactHighlight || card.impact || ""}
                impactLine3={card.impactLine3}
                cardCount={cardCount}
              />
            </div>
          ))}
        </div>
      </div>
    </Slide>
  );
}
