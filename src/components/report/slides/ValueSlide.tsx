import type { ReportData } from "@/lib/report-data";
import type { ReportCalculations } from "@/lib/report-calculations";
import { formatBaht, formatPercent, formatRatio } from "@/lib/formatters";
import { MetricCard } from "../MetricCard";
import { ReportHeader } from "../ReportHeader";
import { Slide } from "../Slide";

interface ValueSlideProps {
  data: ReportData;
  calculations: ReportCalculations;
}

export function ValueSlide({ data, calculations }: ValueSlideProps) {
  return (
    <Slide>
      <ReportHeader
        title="มูลค่าโครงการ & Value Proposition"
        subtitle={`${data.highwayNumber} — ${data.routeName}`}
      />

      <div className="flex flex-1 flex-col gap-4">
        {/* Top metrics — total project is largest */}
        <div className="grid grid-cols-12 gap-3">
          <div className="col-span-5">
            <MetricCard
              label="มูลค่าโครงการรวม / Total Project Value"
              value={`${formatBaht(data.totalProjectValue)} ฿`}
              accent="blue"
              size="large"
            />
          </div>
          <div className="col-span-4">
            <MetricCard
              label="มูลค่างานดิน / Earthwork Value"
              value={`${formatBaht(data.earthworkValue)} ฿`}
              sublabel={`${formatPercent(calculations.earthworkPercentOfTotal)} ของมูลค่าโครงการ`}
              accent="green"
            />
          </div>
          <div className="col-span-3">
            <MetricCard
              label={data.mainEarthworkName}
              value={`${formatBaht(data.mainEarthworkValue)} ฿`}
              sublabel={`${formatPercent(calculations.mainEarthworkPercentOfEarthwork)} ของงานดิน`}
              accent="brown"
            />
          </div>
        </div>

        {/* Bottom value proposition cards */}
        <div className="grid flex-1 grid-cols-3 gap-3">
          <MetricCard
            label="มูลค่าความเสี่ยงที่ลดได้ / Risk Saving"
            value={`${formatBaht(calculations.riskSavingValue)} ฿`}
            sublabel="ประมาณ 10% ของงานดินหลัก"
            accent="green"
          />
          <MetricCard
            label="ราคาบริการ NILA / Service Price"
            value={`${formatBaht(data.nilaPricePerKm)} ฿/กม.`}
            sublabel={`รวม ${formatBaht(calculations.nilaTotalCost)} ฿ (${data.totalDistanceKm} กม.)`}
            accent="blue"
          />
          <MetricCard
            label="อัตราส่วน Risk : Cost"
            value={formatRatio(calculations.riskCostRatio)}
            sublabel="ROI จากการวิเคราะห์ล่วงหน้า"
            accent="blue"
          />
        </div>

        {/* Summary bar */}
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F3F4F6] px-5 py-3">
          <p className="text-xs leading-relaxed text-[#2B2B2B]">
            <span className="font-bold text-[#0869D8]">NILA Pre-Analysis</span>{" "}
            ช่วยวิเคราะห์ปริมาณดินตัด-ถมอย่างละเอียด ลดความเสี่ยงในการประมาณราคา
            งานดินคิดเป็น{" "}
            <strong>{formatPercent(calculations.earthworkPercentOfTotal)}</strong>{" "}
            ของมูลค่าโครงการ — การวิเคราะห์ที่แม่นยำช่วยตัดสินใจลงทุนได้อย่างมั่นใจ
          </p>
        </div>
      </div>
    </Slide>
  );
}
