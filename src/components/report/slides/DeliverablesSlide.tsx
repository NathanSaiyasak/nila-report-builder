import type { ReportData } from "@/lib/report-data";
import { ReportHeader } from "../ReportHeader";
import { Slide } from "../Slide";

interface DeliverablesSlideProps {
  data: ReportData;
}

const includedDeliverables = [
  {
    title: "รายงาน Pre-Analysis ฉบับสมบูรณ์",
    titleEn: "Complete Pre-Analysis Report",
    description: "รายงานวิเคราะห์ปริมาณดินตัด-ถม พร้อมตาราง BoQ และสรุปมูลค่า",
  },
  {
    title: "แผนที่ Cut & Fill Profile",
    titleEn: "Cut & Fill Profile Map",
    description: "แผนที่แสดงโปรไฟล์การตัดดินถมตลอดเส้นทาง",
  },
  {
    title: "ตารางปริมาณดินราย BoQ",
    titleEn: "Earthwork Quantity Table",
    description: "ตารางปริมาณและมูลค่างานดินแยกตามรายการ BoQ",
  },
  {
    title: "การวิเคราะห์ความเสี่ยง",
    titleEn: "Risk Analysis Summary",
    description: "สรุปความเสี่ยงและมูลค่าที่สามารถลดได้",
  },
];

const optionalAddOns = [
  {
    title: "เปรียบเทียบต้นทุน",
    titleEn: "Cost Comparison",
    description: "เปรียบเทียบราคา NILA กับคู่แข่ง พร้อม ROI",
  },
  {
    title: "ไฟล์ CAD/GIS",
    titleEn: "CAD/GIS Files",
    description: "ไฟล์ข้อมูลเชิงพื้นที่สำหรับออกแบบและก่อสร้าง",
  },
  {
    title: "3D Visualization",
    titleEn: "3D Terrain Model",
    description: "โมเดล 3D แสดง terrain และ earthwork volume",
  },
  {
    title: "Progress Monitoring",
    titleEn: "Site Progress Tracking",
    description: "ติดตามความคืบหน้างานดินระหว่างก่อสร้าง",
  },
];

function DeliverableCard({
  item,
  index,
  included,
}: {
  item: (typeof includedDeliverables)[0];
  index: number;
  included: boolean;
}) {
  return (
    <div className="flex gap-3 rounded-xl border border-[#E5E7EB] bg-white p-3 shadow-sm">
      <div
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
          included ? "bg-[#0869D8]" : "bg-[#6B7280]"
        }`}
      >
        {index + 1}
      </div>
      <div className="min-w-0 flex-1">
        <h4 className="text-xs font-bold text-[#2B2B2B]">{item.title}</h4>
        <p className="text-[10px] text-[#0869D8]">{item.titleEn}</p>
        <p className="mt-0.5 text-[10px] leading-relaxed text-[#6B7280]">
          {item.description}
        </p>
      </div>
      <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-[#D1D5DB] bg-[#F3F4F6]">
        <span className="text-[8px] text-[#9CA3AF]">Preview</span>
      </div>
    </div>
  );
}

export function DeliverablesSlide({ data }: DeliverablesSlideProps) {
  return (
    <Slide>
      <ReportHeader
        title="Deliverables / สิ่งที่ส่งมอบ"
        subtitle={`${data.reportTitle} — ${data.highwayNumber}`}
      />

      <div className="grid flex-1 grid-cols-2 gap-4">
        {/* Included */}
        <div>
          <div className="mb-3 flex items-center gap-2">
            <div className="h-4 w-1 rounded-full bg-[#0869D8]" />
            <h3 className="text-sm font-bold text-[#0869D8]">
              รวมในแพ็กเกจ / Included
            </h3>
          </div>
          <div className="space-y-2">
            {includedDeliverables.map((item, i) => (
              <DeliverableCard
                key={item.titleEn}
                item={item}
                index={i}
                included
              />
            ))}
          </div>
        </div>

        {/* Optional add-ons */}
        <div>
          <div className="mb-3 flex items-center gap-2">
            <div className="h-4 w-1 rounded-full bg-[#6B7280]" />
            <h3 className="text-sm font-bold text-[#6B7280]">
              ตัวเลือกเสริม / Optional Add-ons
            </h3>
          </div>
          <div className="space-y-2">
            {optionalAddOns.map((item, i) => (
              <DeliverableCard
                key={item.titleEn}
                item={item}
                index={i}
                included={false}
              />
            ))}
          </div>
        </div>
      </div>
    </Slide>
  );
}
