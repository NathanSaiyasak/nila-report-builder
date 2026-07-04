import type { ReportData } from "@/lib/report-data";
import type { ReportCalculations } from "@/lib/report-calculations";
import { formatBaht, formatPercent } from "@/lib/formatters";
import { ReportHeader } from "../ReportHeader";
import { MetricCard } from "../MetricCard";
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

      <div className="flex flex-1 flex-col gap-5">
        <div className="grid grid-cols-3 gap-4">
          <MetricCard
            label="มูลค่าโครงการรวม / Total Project Value"
            value={`${formatBaht(data.totalProjectValue)} ฿`}
            accent="blue"
          />
          <MetricCard
            label="มูลค่างานดิน / Earthwork Value"
            value={`${formatBaht(data.earthworkValue)} ฿`}
            sublabel={`${formatPercent(calculations.earthworkPercentOfTotal)} ของมูลค่าโครงการ`}
            accent="green"
          />
          <MetricCard
            label={`${data.mainEarthworkName}`}
            value={`${formatBaht(data.mainEarthworkValue)} ฿`}
            sublabel={`${formatPercent(calculations.mainEarthworkPercentOfEarthwork)} ของงานดิน`}
            accent="brown"
          />
        </div>

        <div className="flex flex-1 flex-col justify-center rounded-xl bg-[#F3F4F6] p-6">
          <h3 className="text-base font-bold text-[#2B2B2B]">
            Value Proposition — NILA Solutions
          </h3>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#2B2B2B]">
            <li className="flex gap-2">
              <span className="font-bold text-[#0869D8]">•</span>
              <span>
                วิเคราะห์ปริมาณดินตัด-ถม (Cut & Fill) อย่างละเอียด
                ลดความเสี่ยงในการประมาณราคาและปริมาณงาน
              </span>
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-[#0869D8]">•</span>
              <span>
                งานดินคิดเป็น{" "}
                <strong>{formatPercent(calculations.earthworkPercentOfTotal)}</strong>{" "}
                ของมูลค่าโครงการ — การวิเคราะห์ที่แม่นยำช่วยลดต้นทุนได้อย่างมีนัยสำคัญ
              </span>
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-[#0869D8]">•</span>
              <span>
                รายงาน Pre-Analysis ช่วยให้ผู้รับเหมาและเจ้าของโครงการ
                ตัดสินใจได้อย่างมั่นใจก่อนลงทุน
              </span>
            </li>
          </ul>
        </div>
      </div>
    </Slide>
  );
}
