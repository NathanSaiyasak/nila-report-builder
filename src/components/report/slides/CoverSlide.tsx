"use client";

import Image from "next/image";
import { useState } from "react";
import type { ReportData } from "@/lib/report-data";
import { formatDateThai, resolveKilometerRange } from "@/lib/formatters";
import { NilaLogo } from "../NilaLogo";
import { SlideImage } from "../SlideImage";
import { Slide } from "../Slide";

interface CoverSlideProps {
  data: ReportData;
}

function CoverSlideLogo() {
  const [error, setError] = useState(false);

  if (error) {
    return <NilaLogo height={64} variant="light" />;
  }

  return (
    <Image
      src="/brand/nila-logo-horizon.png"
      alt="NILA Solutions"
      width={340}
      height={64}
      className="h-[62px] w-auto max-w-[340px] object-contain object-left"
      onError={() => setError(true)}
      priority
    />
  );
}

function CoverTitle({ title }: { title: string }) {
  const text = title.trim() || "Cut & Fill Pre-Analysis Report";
  const preAnalysisIdx = text.search(/\s+Pre-Analysis/i);

  if (preAnalysisIdx > 0) {
    const line1 = text.slice(0, preAnalysisIdx).trim();
    const line2 = text.slice(preAnalysisIdx).trim();
    return (
      <h1 className="mt-[20px] text-[76px] font-bold leading-[1.08] tracking-tight text-white">
        <span className="block">{line1}</span>
        <span className="block">{line2}</span>
      </h1>
    );
  }

  return (
    <h1 className="mt-[20px] text-[76px] font-bold leading-[1.08] tracking-tight text-white">
      {text}
    </h1>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <p className="text-[28px] leading-snug text-white/90">
      <span className="font-bold text-white">{label}</span>
      {value}
    </p>
  );
}

export function CoverSlide({ data }: CoverSlideProps) {
  const hasCoverImage = Boolean(data.coverImageUrl);

  return (
    <Slide noPadding className="bg-[#F3F4F6]">
      <div className="flex h-full w-full">
        <div
          className="flex w-[46%] flex-col px-[56px] py-[56px]"
          style={{
            background:
              "linear-gradient(90deg, #0164E0 50%, rgba(17, 114, 234, 0.80) 100%)",
          }}
        >
          <CoverSlideLogo />

          <div className="mt-[48px] flex-1">
            <p className="text-[40px] font-bold leading-snug text-white/90">
              รายงานวิเคราะห์การขุดและถมดินเบื้องต้น
            </p>
            <CoverTitle title={data.reportTitle} />

            <div className="my-[32px] h-[2px] w-full bg-white/35" />

            <div className="w-fit rounded-[2px] border border-[#FAFAFA] bg-white/20 px-[20px] py-[12px]">
              <p className="text-[32px] font-semibold leading-snug text-white">
                {data.highwayNumber} • {data.routeName}
              </p>
            </div>

            <div className="mt-[48px] space-y-[12px]">
              <InfoRow
                label="ช่วงกิโลเมตร : "
                value={resolveKilometerRange(data)}
              />
              <InfoRow
                label="ระยะทางรวม : "
                value={`${data.totalDistanceKm} กิโลเมตร`}
              />
              <InfoRow
                label="เจ้าของงาน : "
                value={data.ownerName || "—"}
              />
              <InfoRow
                label="ผู้รับเหมา : "
                value={data.contractorName || "—"}
              />
              <InfoRow
                label="ลักษณะงาน : "
                value={data.workType || "—"}
              />
            </div>
          </div>

          <div className="flex items-center gap-[16px]">
            <span className="w-fit shrink-0 whitespace-nowrap rounded-[2px] border border-[#FAFAFA] bg-white/20 px-[24px] py-[10px] text-[24px] font-bold text-white">
              {formatDateThai(data.reportDate)}
            </span>
            <span className="shrink-0 rounded-[2px] border border-[#FAFAFA] bg-white/20 px-[24px] py-[10px] text-[24px] font-bold text-white">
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
                className="absolute inset-0 opacity-35"
                style={{
                  backgroundImage:
                    "linear-gradient(#9CA3AF 1px, transparent 1px), linear-gradient(90deg, #9CA3AF 1px, transparent 1px)",
                  backgroundSize: "48px 48px",
                }}
              />
              <div className="relative z-10 flex h-full w-full items-center justify-center">
                <div className="flex h-[75%] w-[90%] flex-col items-center justify-center rounded-[16px] border-2 border-dashed border-[#6B7280] bg-[#E5E7EB]/70">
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
