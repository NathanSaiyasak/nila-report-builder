import type { ReportData } from "@/lib/report-data";
import { buildReportSubtitle } from "@/lib/report-design";
import { ReportHeader } from "../ReportHeader";
import { RiskCard } from "../RiskCard";
import { Slide } from "../Slide";

interface RiskSlideProps {
  data: ReportData;
}

export function RiskSlide({ data }: RiskSlideProps) {
  return (
    <Slide className="bg-[#F3F4F6]">
      <ReportHeader
        title="ความเสี่ยงที่อาจเกิดขึ้น"
        subtitle={buildReportSubtitle(data)}
      />

      <div className="flex flex-1 items-stretch gap-[28px]">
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
    </Slide>
  );
}
