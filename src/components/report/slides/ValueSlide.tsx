import type { ReportData } from "@/lib/report-data";
import type { ReportCalculations } from "@/lib/report-calculations";
import { buildReportSubtitle } from "@/lib/report-design";
import { formatBaht, formatPercent, formatRatio } from "@/lib/formatters";
import { NilaLogo } from "../NilaLogo";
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

  const ratioRounded = Math.max(1, Math.round(calculations.riskCostRatio));

  return (
    <Slide noPadding className="bg-white">
      <header className="flex h-[180px] shrink-0 items-start justify-between gap-[32px] border-b border-[#E5E7EB] bg-white px-[60px] pt-[44px]">
        <div className="flex min-w-0 flex-1 items-stretch gap-[14px]">
          <div className="w-[8px] shrink-0 self-stretch bg-[#0869D8]" />
          <div className="min-w-0">
            <h2 className="text-[44px] font-bold leading-tight text-[#0869D8]">
              ข้อมูลมูลค่าของโครงการและความคุ้มค่า
            </h2>
            <p className="text-[32px] leading-snug text-[#6B7280]">
              {buildReportSubtitle(data)}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 pt-[6px]">
          <NilaLogo height={76} />
        </div>
      </header>

      <div className="flex flex-1 flex-col bg-[#F3F4F6] px-[60px] pb-[48px] pt-[32px]">
        <div className="flex h-[300px] items-stretch gap-[24px]">
          <SolidMetricCard
            label="มูลค่าโครงการรวม"
            amount={formatBaht(data.totalProjectValue)}
            accent="blue"
            iconSrc="/icons/dashboard-icon.svg"
            layout="tall"
          />
          <SolidMetricCard
            label="มูลค่างาน Earthwork"
            amount={formatBaht(data.earthworkValue)}
            badgePercent={formatPercent(calculations.earthworkPercentOfTotal)}
            badgeSuffix="ของมูลค่าโครงการรวม"
            accent="green"
            iconSrc="/icons/construction-truck-icon.svg"
            layout="stacked"
          />
          <SolidMetricCard
            label={`งาน ${calculations.mainEarthworkName} สูงสุด`}
            amount={formatBaht(calculations.mainEarthworkValue)}
            badgePercent={formatPercent(
              calculations.mainEarthworkPercentOfEarthwork,
            )}
            badgeSuffix="ของมูลค่างาน Earthwork"
            accent="brown"
            iconSrc="/icons/wheelbarrow-icon.svg"
            layout="stacked"
          />
        </div>

        <div className="flex flex-1 flex-col justify-center">
          <div className="flex flex-col rounded-[16px] border border-[#E5E7EB] bg-white p-[24px]">
            <h3 className="mb-[10px] text-[36px] font-bold text-[#0869D8]">
              ข้อมูลความคุ้มค่าที่จะได้รับ
            </h3>
            <div className="flex items-stretch gap-[24px]">
              <ValuePropCard
                label="ลดต้นทุนความเสี่ยงที่อาจเกิดขึ้นได้เป็นจำนวน"
                amount={formatBaht(calculations.riskSavingValue)}
                unit="บาท"
                badge={`คิดจากค่าคลาดเคลื่อน 5 - 10% ของงาน ${calculations.mainEarthworkName}`}
                valueColor="brown"
                iconSrc="/icons/report-warning.png"
              />
              <ValuePropCard
                label="ค่าบริการ"
                amount={formatBaht(data.nilaPricePerKm)}
                unit="บาท/กิโลเมตร"
                badge={`ราคาต่ำกว่าคู่เทียบ ${cheaperPercent}%`}
                valueColor="blue"
                iconSrc="/brand/nila-logo.svg"
              />
              <ValuePropCard
                label="อัตราส่วนคุ้มค่า (Risk : Cost)"
                amount={formatRatio(calculations.riskCostRatio)}
                subtext={`ทุก 1 บาทที่ลงทุน ป้องกันความเสี่ยงได้ ${ratioRounded} บาท`}
                subtextBesideValue
                badge={`วิธีคิด: (${formatBaht(calculations.riskSavingValue)}) / (${formatBaht(data.nilaPricePerKm)}×${data.totalDistanceKm})`}
                valueColor="green"
                iconSrc="/icons/weighing-icon.png"
              />
            </div>
          </div>
        </div>
      </div>
    </Slide>
  );
}
