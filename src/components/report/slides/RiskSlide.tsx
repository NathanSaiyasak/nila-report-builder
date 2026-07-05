import type { ReportData } from "@/lib/report-data";
import { buildReportSubtitle } from "@/lib/report-design";
import { NilaLogo } from "../NilaLogo";
import { RiskCard } from "../RiskCard";
import { Slide } from "../Slide";

interface RiskSlideProps {
  data: ReportData;
}

export function RiskSlide({ data }: RiskSlideProps) {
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

      <div className="flex flex-1 flex-col bg-[#F3F4F6] px-[60px] pb-[48px] pt-[32px]">
        <div className="flex min-h-0 flex-1 items-stretch gap-[28px]">
          {data.riskCards.map((card, i) => (
            <RiskCard
              key={i}
              title={card.title}
              problem={card.problem}
              solution={card.solution}
              impact={card.impact}
            />
          ))}
        </div>
      </div>
    </Slide>
  );
}
