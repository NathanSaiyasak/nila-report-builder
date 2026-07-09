import type { ReportData } from "@/lib/report-data";
import { buildReportSubtitle } from "@/lib/report-design";
import { NilaLogo } from "../NilaLogo";
import { SlideImage } from "../SlideImage";
import { Slide } from "../Slide";

interface DeliverablesSlideProps {
  data: ReportData;
}

const SECTION_BAR_CLASS =
  "mb-[10px] flex h-[58px] shrink-0 items-center justify-center rounded-[10px] px-[16px] text-center";

function DeliverablePreview({
  imageUrl,
  variant = "small",
}: {
  imageUrl: string;
  variant?: "large" | "small";
}) {
  const containerClass =
    variant === "large"
      ? "h-full min-h-[110px] w-[392px]"
      : "h-[96px] w-full";

  if (imageUrl) {
    return (
      <div
        className={`shrink-0 overflow-hidden rounded-[10px] border border-[#E5E7EB] bg-[#F3F4F6] ${containerClass}`}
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
      className={`flex shrink-0 items-center justify-center rounded-[10px] border border-dashed border-[#D1D5DB] bg-[#F3F4F6] ${containerClass}`}
    >
      <span className="text-[17px] text-[#9CA3AF]">Preview</span>
    </div>
  );
}

export function DeliverablesSlide({ data }: DeliverablesSlideProps) {
  return (
    <Slide noPadding className="bg-white">
      <header className="flex h-[180px] shrink-0 items-start justify-between gap-[32px] border-b border-[#E5E7EB] bg-white px-[60px] pt-[44px]">
        <div className="flex min-w-0 flex-1 items-stretch gap-[14px]">
          <div className="w-[8px] shrink-0 self-stretch bg-[#0869D8]" />
          <div className="min-w-0">
            <h2 className="text-[44px] font-bold leading-tight text-[#0869D8]">
              ข้อมูลที่จะได้รับ
            </h2>
            <p className="text-[30px] leading-snug text-[#6B7280]">
              {buildReportSubtitle(data)}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 pt-[6px]">
          <NilaLogo height={76} />
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#F3F4F6] px-[60px] pb-[36px] pt-[24px]">
        <div className="flex min-h-0 flex-1 gap-[20px] overflow-hidden">
          <div className="flex min-h-0 flex-[3] flex-col overflow-hidden">
            <div className={`${SECTION_BAR_CLASS} bg-[#0869D8]`}>
              <p className="text-[30px] font-bold leading-none text-white">
                สิ่งที่จะได้รับ
              </p>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-[12px] overflow-hidden rounded-[10px] bg-[#E5E7EB]/60 p-[12px]">
              {data.includedDeliverables.map((item, i) => (
                <div
                  key={`included-${i}`}
                  className="flex min-h-0 flex-1 items-stretch gap-[16px] overflow-hidden rounded-[10px] border border-[#E5E7EB] bg-white p-[18px]"
                >
                  <div className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-[#0869D8] text-[18px] font-bold text-white">
                    {i + 1}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-center overflow-hidden">
                    <h4 className="text-[28px] font-bold leading-snug text-[#0869D8]">
                      {item.title || "—"}
                    </h4>
                    <p className="mt-[6px] text-[20px] leading-snug text-[#2D2D2D]">
                      {item.description || "—"}
                    </p>
                  </div>
                  <DeliverablePreview
                    imageUrl={item.previewImageUrl}
                    variant="large"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex min-h-0 flex-[2] flex-col overflow-hidden">
            <div className={`${SECTION_BAR_CLASS} bg-[#008542]`}>
              <p className="whitespace-nowrap text-[30px] font-bold leading-none text-white">
                สิ่งที่สามารถขอเพิ่มเติมได้โดยไม่มีค่าใช้จ่าย
              </p>
            </div>
            <div className="grid min-h-0 flex-1 grid-cols-2 gap-[10px] overflow-hidden rounded-[10px] bg-[#E5E7EB]/60 p-[12px]">
              {data.optionalAddOns.map((item, i) => (
                <div
                  key={`optional-${i}`}
                  className="flex min-h-0 flex-col overflow-hidden rounded-[10px] border border-[#E5E7EB] bg-white p-[14px]"
                >
                  <p className="text-[28px] font-bold leading-snug text-[#008542]">
                    {item.title || "—"}
                  </p>
                  <p className="mt-[6px] min-h-0 flex-1 text-[20px] leading-snug text-[#2D2D2D]">
                    {item.description || "—"}
                  </p>
                  <div className="mt-[8px] w-full shrink-0">
                    <DeliverablePreview
                      imageUrl={item.previewImageUrl}
                      variant="small"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Slide>
  );
}
