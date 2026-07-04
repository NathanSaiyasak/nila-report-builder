import type { ReportData } from "@/lib/report-data";
import { calculateReportMetrics } from "@/lib/report-calculations";
import { CoverSlide } from "./slides/CoverSlide";
import { ValueSlide } from "./slides/ValueSlide";
import { EarthworkSlide } from "./slides/EarthworkSlide";
import { RiskSlide } from "./slides/RiskSlide";
import { DeliverablesSlide } from "./slides/DeliverablesSlide";
import { ComparisonSlide } from "./slides/ComparisonSlide";

interface CutFillReportProps {
  data: ReportData;
}

export function CutFillReport({ data }: CutFillReportProps) {
  const calculations = calculateReportMetrics(data);

  return (
    <div id="report-slides" className="flex flex-col gap-8 print:gap-0">
      <CoverSlide data={data} />
      <ValueSlide data={data} calculations={calculations} />
      <EarthworkSlide data={data} calculations={calculations} />
      <RiskSlide data={data} calculations={calculations} />
      <DeliverablesSlide data={data} />
      <ComparisonSlide data={data} calculations={calculations} />
    </div>
  );
}
