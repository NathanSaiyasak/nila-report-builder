import type { ReportData } from "@/lib/report-data";
import { buildReportSubtitle } from "@/lib/report-design";
import { ReportHeader } from "../ReportHeader";
import { SlideImage } from "../SlideImage";
import { Slide } from "../Slide";

interface DeliverablesSlideProps {
  data: ReportData;
}

function DeliverablePreview({
  imageUrl,
  large = false,
}: {
  imageUrl: string;
  large?: boolean;
}) {
  if (imageUrl) {
    return (
      <div
        className={`shrink-0 overflow-hidden rounded-[8px] border border-[#E5E7EB] bg-[#F3F4F6] ${
          large ? "h-[100px] w-[140px]" : "h-[56px] w-full"
        }`}
      >
        <SlideImage
          src={imageUrl}
          alt="Deliverable preview"
          className="h-full w-full"
          objectFit="cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-[8px] border border-dashed border-[#D1D5DB] bg-[#F3F4F6] ${
        large ? "h-[100px] w-[140px]" : "h-[56px] w-full"
      }`}
    >
      <span className="text-[12px] text-[#9CA3AF]">Preview</span>
    </div>
  );
}

export function DeliverablesSlide({ data }: DeliverablesSlideProps) {
  return (
    <Slide className="bg-[#F3F4F6]">
      <ReportHeader
        title="ข้อมูลที่จะได้รับ"
        subtitle={buildReportSubtitle(data)}
      />

      <div className="flex flex-1 gap-[32px]">
        <div className="flex flex-[3] flex-col">
          <div className="mb-[16px] rounded-[12px] bg-[#0869D8] py-[12px] text-center">
            <p className="text-[20px] font-bold text-white">สิ่งที่จะได้รับ</p>
          </div>
          <div className="flex flex-1 flex-col gap-[16px]">
            {data.includedDeliverables.map((item, i) => (
              <div
                key={`included-${i}`}
                className="flex flex-1 gap-[16px] rounded-[12px] border border-[#E5E7EB] bg-white p-[20px] shadow-sm"
              >
                <div className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full bg-[#0869D8] text-[16px] font-bold text-white">
                  {i + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-[18px] font-bold text-[#2B2B2B]">
                    {item.title || "—"}
                  </h4>
                  {item.subtitle && (
                    <p className="text-[14px] text-[#0869D8]">{item.subtitle}</p>
                  )}
                  <p className="mt-[4px] text-[14px] leading-relaxed text-[#6B7280]">
                    {item.description || "—"}
                  </p>
                </div>
                <DeliverablePreview
                  imageUrl={item.previewImageUrl}
                  large
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-[2] flex-col">
          <div className="mb-[16px] rounded-[12px] bg-[#008542] py-[12px] text-center">
            <p className="text-[16px] font-bold leading-snug text-white">
              สิ่งที่สามารถขอเพิ่มเติมได้
              <br />
              โดยไม่มีค่าใช้จ่าย
            </p>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-[12px]">
            {data.optionalAddOns.map((item, i) => (
              <div
                key={`optional-${i}`}
                className="flex flex-col rounded-[12px] border border-[#E5E7EB] bg-white p-[16px] shadow-sm"
              >
                <p className="text-[15px] font-bold text-[#008542]">
                  • {item.title || "—"}
                </p>
                {item.subtitle && (
                  <p className="text-[12px] text-[#6B7280]">{item.subtitle}</p>
                )}
                <p className="mt-[4px] flex-1 text-[12px] leading-relaxed text-[#6B7280]">
                  {item.description || "—"}
                </p>
                <div className="mt-[8px]">
                  <DeliverablePreview imageUrl={item.previewImageUrl} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Slide>
  );
}
