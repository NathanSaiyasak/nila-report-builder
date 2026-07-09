import type { ReportData } from "@/lib/report-data";
import { enrichReportData } from "@/lib/report-data";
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
  const reportData = enrichReportData(data);
  const calculations = calculateReportMetrics(reportData);

  return (
    <div id="report-slides" className="flex flex-col gap-8 print:gap-0">
      <CoverSlide data={reportData} />
      <ValueSlide data={reportData} calculations={calculations} />
      <EarthworkSlide data={reportData} calculations={calculations} />
      <RiskSlide data={reportData} />
      <DeliverablesSlide data={reportData} />
      <ComparisonSlide data={reportData} calculations={calculations} />
    </div>
  );
}
