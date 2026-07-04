import type { ReportData } from "@/lib/report-data";
import { formatDateThai, formatKmRange } from "@/lib/formatters";
import { NilaLogo } from "../NilaLogo";
import { Slide } from "../Slide";

interface CoverSlideProps {
  data: ReportData;
}

function InfoBlock({
  label,
  value,
  subvalue,
}: {
  label: string;
  value: string;
  subvalue?: string;
}) {
  return (
    <div className="rounded-lg bg-white/10 px-3 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-white/60">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-semibold leading-snug text-white">
        {value}
      </p>
      {subvalue && (
        <p className="mt-0.5 text-xs text-white/70">{subvalue}</p>
      )}
    </div>
  );
}

export function CoverSlide({ data }: CoverSlideProps) {
  return (
    <Slide noPadding className="bg-[#F3F4F6]">
      <div className="flex h-full w-full">
        {/* Left blue panel */}
        <div className="flex w-[44%] flex-col justify-between bg-gradient-to-br from-[#0869D8] to-[#0557B8] p-8 print:p-8">
          <NilaLogo height={40} variant="light" />

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/60">
              Pre-Analysis Report
            </p>
            <h1 className="mt-3 text-2xl font-bold leading-tight text-white">
              {data.reportTitle}
            </h1>
            <p className="mt-3 text-base font-medium text-white/90">
              {data.highwayNumber}
            </p>
            <p className="text-sm text-white/80">{data.routeName}</p>
            <p className="mt-1 text-xs text-white/60">{data.districtOrArea}</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <InfoBlock
              label="ระยะทาง / Distance"
              value={formatKmRange(data.startKm, data.endKm)}
              subvalue={`รวม ${data.totalDistanceKm} กม.`}
            />
            <InfoBlock
              label="ประเภทงาน / Work Type"
              value={data.workType}
            />
            <InfoBlock label="ผู้ว่าจ้าง / Owner" value={data.ownerName} />
            <InfoBlock
              label="ผู้รับเหมา / Contractor"
              value={data.contractorName}
            />
            <InfoBlock
              label="วันที่รายงาน / Date"
              value={formatDateThai(data.reportDate)}
            />
          </div>
        </div>

        {/* Right map placeholder */}
        <div className="relative flex flex-1 flex-col items-center justify-center bg-[#E5E7EB] p-6">
          <div
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "linear-gradient(#CBD5E1 1px, transparent 1px), linear-gradient(90deg, #CBD5E1 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />
          <div className="relative z-10 flex flex-col items-center rounded-xl border-2 border-dashed border-[#9CA3AF] bg-white/80 px-10 py-8 text-center backdrop-blur-sm">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#0869D8]/10">
              <svg
                className="h-7 w-7 text-[#0869D8]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934a1.125 1.125 0 01-1.006 0L9.582 3.84c-.769-.385-1.628.193-1.628 1.006v9.976c0 .836.88 1.38 1.628 1.006l3.869-1.934a1.125 1.125 0 011.006 0l4.875 2.437a1.125 1.125 0 001.006 0z"
                />
              </svg>
            </div>
            <p className="text-sm font-semibold text-[#2B2B2B]">
              Map / Route Image
            </p>
            <p className="mt-1 max-w-[200px] text-xs text-[#6B7280]">
              Placeholder for project map or aerial imagery
            </p>
          </div>
          <p className="relative z-10 mt-4 text-xs text-[#6B7280]">
            {data.highwayNumber} — {data.routeName}
          </p>
        </div>
      </div>
    </Slide>
  );
}
