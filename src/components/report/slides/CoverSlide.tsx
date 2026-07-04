import type { ReportData } from "@/lib/report-data";
import { formatDateThai, formatKmRange } from "@/lib/formatters";
import { NilaLogo } from "../NilaLogo";
import { SlideImage } from "../SlideImage";
import { Slide } from "../Slide";

interface CoverSlideProps {
  data: ReportData;
}

export function CoverSlide({ data }: CoverSlideProps) {
  const hasCoverImage = Boolean(data.coverImageUrl);

  return (
    <Slide noPadding className="bg-[#F3F4F6]">
      <div className="flex h-full w-full">
        <div className="flex w-[42%] flex-col bg-[#0869D8] px-[56px] py-[48px]">
          <NilaLogo height={64} variant="light" />

          <div className="mt-[48px] flex-1">
            <p className="text-[22px] font-medium text-white/80">
              รายงานวิเคราะห์การขุดและถมดินเบื้องต้น
            </p>
            <h1 className="mt-[12px] text-[52px] font-bold leading-[1.15] text-white">
              {data.reportTitle || "Cut & Fill Pre-Analysis Report"}
            </h1>

            <div className="my-[32px] h-[2px] w-full bg-white/30" />

            <div className="rounded-[12px] border-2 border-white/60 px-[24px] py-[16px]">
              <p className="text-[20px] font-semibold leading-snug text-white">
                {data.highwayNumber} • {data.routeName}
              </p>
            </div>

            <div className="mt-[28px] space-y-[14px] text-[18px] leading-relaxed text-white/90">
              <p>
                <span className="text-white/60">ช่วงกิโลเมตร : </span>
                {formatKmRange(data.startKm, data.endKm)}
              </p>
              <p>
                <span className="text-white/60">ระยะทางรวม : </span>
                {data.totalDistanceKm} กิโลเมตร
              </p>
              <p>
                <span className="text-white/60">เจ้าของงาน : </span>
                {data.ownerName || "—"}
              </p>
              <p>
                <span className="text-white/60">ผู้รับเหมา : </span>
                {data.contractorName || "—"}
              </p>
              <p>
                <span className="text-white/60">ลักษณะงาน : </span>
                {data.workType || "—"}
              </p>
            </div>
          </div>

          <div className="flex gap-[16px]">
            <span className="rounded-full border border-white/50 px-[20px] py-[8px] text-[16px] text-white">
              {formatDateThai(data.reportDate)}
            </span>
            <span className="rounded-full border border-white/50 px-[20px] py-[8px] text-[16px] text-white">
              Produce by NILA Solutions
            </span>
          </div>
        </div>

        <div className="relative flex flex-1 overflow-hidden bg-[#D1D5DB]">
          {hasCoverImage ? (
            <SlideImage
              src={data.coverImageUrl}
              alt="Project map"
              className="absolute inset-0 h-full w-full"
              objectFit="cover"
            />
          ) : (
            <>
              <div
                className="absolute inset-0 opacity-40"
                style={{
                  backgroundImage:
                    "linear-gradient(#9CA3AF 1px, transparent 1px), linear-gradient(90deg, #9CA3AF 1px, transparent 1px)",
                  backgroundSize: "48px 48px",
                }}
              />
              <div className="relative z-10 flex h-full w-full flex-col items-center justify-center">
                <div className="flex h-[70%] w-[85%] flex-col items-center justify-center rounded-[16px] border-2 border-dashed border-[#6B7280] bg-[#E5E7EB]/80">
                  <svg
                    className="mb-[16px] h-[64px] w-[64px] text-[#0869D8]"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934a1.125 1.125 0 01-1.006 0L9.582 3.84c-.769-.385-1.628.193-1.628 1.006v9.976c0 .836.88 1.38 1.628 1.006l3.869-1.934a1.125 1.125 0 011.006 0l4.875 2.437a1.125 1.125 0 001.006 0z"
                    />
                  </svg>
                  <p className="text-[22px] font-semibold text-[#2B2B2B]">
                    Map / Route Image
                  </p>
                  <p className="mt-[8px] text-[16px] text-[#6B7280]">
                    Upload a map on the form to show here
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </Slide>
  );
}
