import type { ReportData } from "@/lib/report-data";
import { formatDateThai, formatKmRange } from "@/lib/formatters";
import { Slide } from "../Slide";

interface CoverSlideProps {
  data: ReportData;
}

export function CoverSlide({ data }: CoverSlideProps) {
  return (
    <Slide className="bg-gradient-to-br from-[#0869D8] to-[#0557B8]">
      <div className="flex h-full flex-col justify-between text-white">
        <div className="flex justify-end">
          <div className="flex h-12 w-32 items-center justify-center rounded-lg bg-white/20 text-sm font-bold tracking-wider">
            NILA
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-center">
          <p className="text-sm font-medium uppercase tracking-widest text-white/70">
            Pre-Analysis Report
          </p>
          <h1 className="mt-3 text-4xl font-bold leading-tight">
            {data.reportTitle}
          </h1>
          <p className="mt-4 text-xl text-white/90">
            {data.highwayNumber} — {data.routeName}
          </p>
          <p className="mt-2 text-base text-white/80">{data.districtOrArea}</p>
        </div>

        <div className="grid grid-cols-2 gap-4 rounded-xl bg-white/10 p-5 backdrop-blur-sm">
          <div>
            <p className="text-xs uppercase tracking-wide text-white/60">
              ระยะทาง / Distance
            </p>
            <p className="mt-1 text-lg font-semibold">
              {formatKmRange(data.startKm, data.endKm)}
            </p>
            <p className="text-sm text-white/70">
              รวม {data.totalDistanceKm} กม.
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-white/60">
              ผู้ว่าจ้าง / Owner
            </p>
            <p className="mt-1 text-lg font-semibold">{data.ownerName}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-white/60">
              ผู้รับเหมา / Contractor
            </p>
            <p className="mt-1 text-lg font-semibold">{data.contractorName}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-white/60">
              วันที่รายงาน / Report Date
            </p>
            <p className="mt-1 text-lg font-semibold">
              {formatDateThai(data.reportDate)}
            </p>
          </div>
        </div>
      </div>
    </Slide>
  );
}
