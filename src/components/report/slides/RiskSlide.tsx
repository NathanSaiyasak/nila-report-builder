import type { ReportData } from "@/lib/report-data";
import type { ReportCalculations } from "@/lib/report-calculations";
import { formatBaht, formatPercent, formatRatio } from "@/lib/formatters";
import { MetricCard } from "../MetricCard";
import { ReportHeader } from "../ReportHeader";
import { RiskCard } from "../RiskCard";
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

      <div className="flex flex-1 flex-col gap-4">
        {/* Summary metrics */}
        <div className="grid grid-cols-3 gap-3">
          <MetricCard
            label="มูลค่างานดินหลัก / Main Earthwork"
            value={`${formatBaht(data.mainEarthworkValue)} ฿`}
            sublabel={`${formatPercent(calculations.mainEarthworkPercentOfEarthwork)} ของงานดิน`}
            accent="brown"
          />
          <MetricCard
            label="มูลค่าความเสี่ยงที่ลดได้ / Risk Saving"
            value={`${formatBaht(calculations.riskSavingValue)} ฿`}
            sublabel="10% ของงานดินหลัก"
            accent="green"
          />
          <MetricCard
            label="อัตราส่วน Risk : Cost"
            value={formatRatio(calculations.riskCostRatio)}
            sublabel={`NILA ${formatBaht(calculations.nilaTotalCost)} ฿`}
            accent="blue"
          />
        </div>

        {/* Risk cards */}
        <div className="grid flex-1 grid-cols-3 gap-3">
          <RiskCard
            title="ความเสี่ยงด้านปริมาณ / Volume Risk"
            problem="การประมาณปริมาณดินตัด-ถมไม่แม่นยำ อาจทำให้ BoQ คลาดเคลื่อนจากความเป็นจริง"
            solution="NILA วิเคราะห์ Cut & Fill Profile จากข้อมูล GIS/CAD อย่างละเอียดตลอดเส้นทาง"
            impact={`ลดความเสี่ยงมูลค่า ${formatBaht(calculations.riskSavingValue)} บาท จากงานดินหลัก ${data.mainEarthworkName}`}
          />
          <RiskCard
            title="ความเสี่ยงด้านต้นทุน / Cost Risk"
            problem="ราคางานดินสูงและมีความผันผวน หากประมาณผิดอาจกระทบกำไรของโครงการ"
            solution="รายงาน Pre-Analysis แสดงมูลค่าแต่ละ BoQ ชัดเจน พร้อมเปรียบเทียบต้นทุนกับคู่แข่ง"
            impact={`งานดินคิด ${formatPercent(calculations.earthworkPercentOfTotal)} ของมูลค่าโครงการ — การวิเคราะห์ที่แม่นยำมีผลโดยตรงต่อกำไร`}
          />
          <RiskCard
            title="ความเสี่ยงด้านกำหนดการ / Schedule Risk"
            problem="ไม่ทราบจุด Cut/Fill ที่ซับซ้อนล่วงหน้า อาจทำให้แผนงานล่าช้าและเกิดค่าใช้จ่ายเพิ่ม"
            solution="แผนที่ Profile และตาราง BoQ ช่วยวางแผนลำดับงานและจัดสรรเครื่องจักรได้ถูกต้อง"
            impact={`อัตราส่วน Risk : Cost = ${formatRatio(calculations.riskCostRatio)} — คุ้มค่าเมื่อเทียบกับค่าบริการ NILA`}
          />
        </div>
      </div>
    </Slide>
  );
}
