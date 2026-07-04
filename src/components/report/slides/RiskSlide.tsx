import type { ReportData } from "@/lib/report-data";
import type { ReportCalculations } from "@/lib/report-calculations";
import { formatBaht, formatPercent, formatRatio } from "@/lib/formatters";
import { ReportHeader } from "../ReportHeader";
import { MetricCard } from "../MetricCard";
import { Slide } from "../Slide";

interface RiskSlideProps {
  data: ReportData;
  calculations: ReportCalculations;
}

export function RiskSlide({ data, calculations }: RiskSlideProps) {
  return (
    <Slide>
      <ReportHeader
        title="การวิเคราะห์ความเสี่ยง / Risk Analysis"
        subtitle={`${data.mainEarthworkName} — ${data.highwayNumber}`}
      />

      <div className="flex flex-1 flex-col gap-5">
        <div className="grid grid-cols-3 gap-4">
          <MetricCard
            label="มูลค่างานดินหลัก / Main Earthwork"
            value={`${formatBaht(data.mainEarthworkValue)} ฿`}
            sublabel={data.mainEarthworkName}
            accent="brown"
          />
          <MetricCard
            label="มูลค่าความเสี่ยงที่ลดได้ (10%) / Risk Saving"
            value={`${formatBaht(calculations.riskSavingValue)} ฿`}
            accent="green"
          />
          <MetricCard
            label="อัตราส่วน Risk : Cost"
            value={formatRatio(calculations.riskCostRatio)}
            sublabel={`NILA ค่าใช้จ่าย ${formatBaht(calculations.nilaTotalCost)} ฿`}
            accent="blue"
          />
        </div>

        <div className="flex flex-1 flex-col justify-center rounded-xl border border-[#E5E7EB] p-6">
          <h3 className="text-base font-bold text-[#2B2B2B]">
            สรุปการวิเคราะห์ความเสี่ยง
          </h3>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-[#2B2B2B]">
            <p>
              งานดินหลัก (<strong>{data.mainEarthworkName}</strong>) มีมูลค่า{" "}
              <strong className="text-[#0869D8]">
                {formatBaht(data.mainEarthworkValue)} บาท
              </strong>{" "}
              คิดเป็น{" "}
              <strong>{formatPercent(calculations.mainEarthworkPercentOfEarthwork)}</strong>{" "}
              ของงานดินทั้งหมด
            </p>
            <p>
              การวิเคราะห์ Pre-Analysis ของ NILA ช่วยลดความเสี่ยงได้ประมาณ{" "}
              <strong className="text-[#008542]">10%</strong> ของมูลค่างานดินหลัก
              หรือ{" "}
              <strong className="text-[#008542]">
                {formatBaht(calculations.riskSavingValue)} บาท
              </strong>
            </p>
            <p>
              เมื่อเทียบกับค่าใช้จ่าย NILA (
              {formatBaht(data.nilaPricePerKm)} บาท/กม. × {data.totalDistanceKm}{" "}
              กม.) อัตราส่วน Risk : Cost อยู่ที่{" "}
              <strong className="text-[#0869D8]">
                {formatRatio(calculations.riskCostRatio)}
              </strong>
            </p>
          </div>
        </div>
      </div>
    </Slide>
  );
}
