import type { ReportData } from "@/lib/report-data";
import { ReportHeader } from "../ReportHeader";
import { Slide } from "../Slide";

interface DeliverablesSlideProps {
  data: ReportData;
}

const deliverables = [
  {
    title: "รายงาน Pre-Analysis ฉบับสมบูรณ์",
    titleEn: "Complete Pre-Analysis Report",
    description:
      "รายงานวิเคราะห์ปริมาณดินตัด-ถม พร้อมตาราง BoQ และสรุปมูลค่างานดิน",
  },
  {
    title: "แผนที่ Cut & Fill Profile",
    titleEn: "Cut & Fill Profile Map",
    description:
      "แผนที่แสดงโปรไฟล์การตัดดินถมตลอดเส้นทาง พร้อมจุดสำคัญ",
  },
  {
    title: "ตารางปริมาณดินราย BoQ",
    titleEn: "Earthwork Quantity Table",
    description:
      "ตารางปริมาณและมูลค่างานดินแยกตามรายการ BoQ ทุกหมวด",
  },
  {
    title: "การวิเคราะห์ความเสี่ยง",
    titleEn: "Risk Analysis Summary",
    description:
      "สรุปความเสี่ยงและมูลค่าที่สามารถลดได้จากการวิเคราะห์ล่วงหน้า",
  },
  {
    title: "เปรียบเทียบต้นทุน",
    titleEn: "Cost Comparison",
    description:
      "เปรียบเทียบราคา NILA กับคู่แข่ง พร้อม ROI ที่ชัดเจน",
  },
  {
    title: "ไฟล์ CAD/GIS (ตามข้อตกลง)",
    titleEn: "CAD/GIS Files (as agreed)",
    description:
      "ไฟล์ข้อมูลเชิงพื้นที่สำหรับใช้ในการออกแบบและก่อสร้าง",
  },
];

export function DeliverablesSlide({ data }: DeliverablesSlideProps) {
  return (
    <Slide>
      <ReportHeader
        title="Deliverables / สิ่งที่ส่งมอบ"
        subtitle={`${data.reportTitle} — ${data.highwayNumber}`}
      />

      <div className="grid flex-1 grid-cols-2 gap-3 content-start">
        {deliverables.map((item, i) => (
          <div
            key={item.titleEn}
            className="flex gap-3 rounded-xl bg-[#F3F4F6] p-4"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0869D8] text-sm font-bold text-white">
              {i + 1}
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#2B2B2B]">{item.title}</h4>
              <p className="text-xs text-[#0869D8]">{item.titleEn}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Slide>
  );
}
