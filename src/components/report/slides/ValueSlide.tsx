import type { ReportData } from "@/lib/report-data";
import type { ReportCalculations } from "@/lib/report-calculations";
import { buildReportSubtitle } from "@/lib/report-design";
import { formatBaht, formatPercent, formatRatio } from "@/lib/formatters";
import { ReportHeader } from "../ReportHeader";
import { Slide } from "../Slide";
import { SolidMetricCard } from "../SolidMetricCard";
import { ValuePropCard } from "../ValuePropCard";

interface ValueSlideProps {
  data: ReportData;
  calculations: ReportCalculations;
}

export function ValueSlide({ data, calculations }: ValueSlideProps) {
  const cheaperPercent = Math.abs(
    calculations.competitor1DifferencePercent,
  ).toFixed(0);

  return (
    <Slide className="bg-[#F3F4F6]">
      <ReportHeader
        title="ข้อมูลมูลค่าของโครงการและความคุ้มค่า"
        subtitle={buildReportSubtitle(data)}
      />

      <div className="flex flex-1 flex-col gap-[32px]">
        {/* Top solid metric cards */}
        <div className="flex gap-[24px]">
          <SolidMetricCard
            label="มูลค่าโครงการรวม"
            value={`${formatBaht(data.totalProjectValue)} บาท`}
            accent="blue"
            icon="📊"
          />
          <SolidMetricCard
            label="มูลค่างาน Earthwork"
            value={`${formatBaht(data.earthworkValue)} บาท`}
            badge={`คิดเป็น ${formatPercent(calculations.earthworkPercentOfTotal)} ของมูลค่าโครงการรวม`}
            accent="green"
            icon="🚜"
          />
          <SolidMetricCard
            label={`งาน ${data.mainEarthworkName} สูงสุด`}
            value={`${formatBaht(data.mainEarthworkValue)} บาท`}
            badge={`คิดเป็น ${formatPercent(calculations.mainEarthworkPercentOfEarthwork)} ของมูลค่างาน Earthwork`}
            accent="brown"
            icon="🛠"
          />
        </div>

        {/* Value proposition section */}
        <div className="flex flex-1 flex-col rounded-[20px] border border-[#E5E7EB] bg-white p-[32px]">
          <h3 className="mb-[24px] text-[24px] font-bold text-[#0869D8]">
            ข้อมูลความคุ้มค่าที่จะได้รับ
          </h3>
          <div className="flex flex-1 gap-[24px]">
            <ValuePropCard
              label="ลดต้นทุนความเสี่ยงที่อาจเกิดขึ้นได้เป็นจำนวน"
              value={`${formatBaht(calculations.riskSavingValue)} บาท`}
              badge={`คิดจากค่าคลาดเคลื่อน 5 - 10% ของงาน ${data.mainEarthworkName}`}
              valueColor="brown"
              icon="⚠️"
            />
            <ValuePropCard
              label="ค่าบริการ"
              value={`${formatBaht(data.nilaPricePerKm)} บาท/กิโลเมตร`}
              subtext={`ราคาต่ำกว่าคู่เทียบ ${cheaperPercent}%`}
              valueColor="blue"
              icon="🏷"
            />
            <ValuePropCard
              label="อัตราส่วนคุ้มค่า (Risk : Cost)"
              value={formatRatio(calculations.riskCostRatio)}
              subtext="ทุก 1 บาทที่ลงทุน ป้องกันความเสี่ยงได้หลายเท่า"
              badge={`วิธีคิด: (${formatBaht(calculations.riskSavingValue)}) / (${formatBaht(data.nilaPricePerKm)}×${data.totalDistanceKm})`}
              valueColor="green"
              icon="⚖️"
            />
          </div>
        </div>
      </div>
    </Slide>
  );
}
