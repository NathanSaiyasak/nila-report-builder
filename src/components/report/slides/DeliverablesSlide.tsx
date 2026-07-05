import type { ReportData } from "@/lib/report-data";
import { buildReportSubtitle } from "@/lib/report-design";
import { NilaLogo } from "../NilaLogo";
import { SlideImage } from "../SlideImage";
import { Slide } from "../Slide";

interface DeliverablesSlideProps {
  data: ReportData;
}

function DeliverablePreview({
  imageUrl,
  variant = "small",
}: {
  imageUrl: string;
  variant?: "large" | "small";
}) {
  const containerClass =
    variant === "large"
      ? "h-full min-h-[140px] w-[210px]"
      : "h-[112px] w-full";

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

      <div className="flex flex-1 flex-col bg-[#F3F4F6] px-[60px] pb-[48px] pt-[32px]">
        <div className="flex min-h-0 flex-1 gap-[28px]">
          <div className="flex min-h-0 flex-[3] flex-col">
            <div className="mb-[16px] flex min-h-[56px] items-center justify-center rounded-[10px] bg-[#0869D8] px-[20px] py-[16px] text-center">
              <p className="text-[24px] font-extrabold text-white">
                สิ่งที่จะได้รับ
              </p>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-[16px] rounded-[10px] bg-[#E5E7EB]/60 p-[16px]">
              {data.includedDeliverables.map((item, i) => (
                <div
                  key={`included-${i}`}
                  className="flex min-h-0 flex-1 items-stretch gap-[20px] rounded-[10px] border border-[#E5E7EB] bg-white p-[24px]"
                >
                  <div className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full bg-[#0869D8] text-[20px] font-bold text-white">
                    {i + 1}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-center">
                    <h4 className="text-[28px] font-bold leading-snug text-[#2B2B2B]">
                      {item.title || "—"}
                    </h4>
                    {item.subtitle && (
                      <p className="mt-[4px] text-[20px] font-medium text-[#0869D8]">
                        {item.subtitle}
                      </p>
                    )}
                    <p className="mt-[8px] text-[17px] leading-relaxed text-[#6B7280]">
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

          <div className="flex min-h-0 flex-[2] flex-col">
            <div className="mb-[16px] flex min-h-[56px] items-center justify-center rounded-[10px] bg-[#008542] px-[20px] py-[16px] text-center">
              <p className="text-[24px] font-extrabold leading-snug text-white">
                สิ่งที่สามารถขอเพิ่มเติมได้
                <br />
                โดยไม่มีค่าใช้จ่าย
              </p>
            </div>
            <div className="grid min-h-0 flex-1 grid-cols-2 gap-[14px] rounded-[10px] bg-[#E5E7EB]/60 p-[16px]">
              {data.optionalAddOns.map((item, i) => (
                <div
                  key={`optional-${i}`}
                  className="flex min-h-0 flex-col rounded-[10px] border border-[#E5E7EB] bg-white p-[18px]"
                >
                  <p className="text-[22px] font-bold leading-snug text-[#008542]">
                    • {item.title || "—"}
                  </p>
                  {item.subtitle && (
                    <p className="mt-[4px] text-[17px] text-[#6B7280]">
                      {item.subtitle}
                    </p>
                  )}
                  <p className="mt-[8px] flex-1 text-[17px] leading-relaxed text-[#6B7280]">
                    {item.description || "—"}
                  </p>
                  <div className="mt-[12px]">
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
