import type { ReportData } from "@/lib/report-data";
import type { ReportCalculations } from "@/lib/report-calculations";
import { buildReportSubtitle } from "@/lib/report-design";
import { formatBaht } from "@/lib/formatters";
import { ReportHeader } from "../ReportHeader";
import { RiskCard } from "../RiskCard";
import { Slide } from "../Slide";

interface RiskSlideProps {
  data: ReportData;
  calculations: ReportCalculations;
}

export function RiskSlide({ data, calculations }: RiskSlideProps) {
  return (
    <Slide className="bg-[#F3F4F6]">
      <ReportHeader
        title="ความเสี่ยงที่อาจเกิดขึ้น"
        subtitle={buildReportSubtitle(data)}
      />

      <div className="flex flex-1 gap-[24px]">
        <RiskCard
          title="Ground Survey แบบดั้งเดิมใช้คนเดินเก็บใช้เวลานาน"
          problem={[
            "การสำรวจพื้นที่แบบเดิมใช้เวลาหลายสัปดาห์",
            "หากส่งงานล่าช้า อาจกระทบการเบิกจ่ายและกำหนดการก่อสร้าง",
          ]}
          solution="ใช้โดรนสำรวจลดระยะเวลาจากเดือนเหลือไม่กี่วัน ได้ข้อมูลครบถ้วนและแม่นยำกว่า"
          result="7–14 วัน"
        />
        <RiskCard
          title="ปริมาณดินใน BOQ อาจไม่สอดคล้องกับภูมิประเทศจริง"
          problem={[
            "BOQ ออกแบบจากแบบ อาจไม่ตรงกับสภาพพื้นที่จริง",
            "ภูมิประเทศเปลี่ยนแปลงจากแบบเดิม ทำให้ปริมาณดินคลาดเคลื่อน",
          ]}
          solution="NILA ใช้โดรนสำรวจ As-Built ก่อนเริ่มงาน ได้ข้อมูล Cut & Fill ที่แม่นยำ"
          result="ทราบจุดตัด-ถมที่ดีที่สุด"
        />
        <RiskCard
          title="การสำรวจที่อาจครอบคลุมพื้นที่ไม่ครบ"
          problem={[
            "สำรวจพื้นที่ด้วยคน เข้าถึงได้เฉพาะจุดที่เข้าได้",
            "ขาดข้อมูล Cross-Section ทำให้คำนวณปริมาณไม่แม่นยำ",
          ]}
          solution="โดรนครอบคลุมทั้งโครงการ ได้ Cross-Section ทุก 25 เมตรตลอดเส้นทาง"
          result={`ประหยัด ${formatBaht(calculations.riskSavingValue)} บาท`}
        />
      </div>
    </Slide>
  );
}
