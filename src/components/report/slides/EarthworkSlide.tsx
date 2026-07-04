import type { ReportData } from "@/lib/report-data";
import type { ReportCalculations } from "@/lib/report-calculations";
import { buildReportSubtitle } from "@/lib/report-design";
import { formatBaht, formatPercent } from "@/lib/formatters";
import { ReportHeader } from "../ReportHeader";
import { Slide } from "../Slide";

interface EarthworkSlideProps {
  data: ReportData;
  calculations: ReportCalculations;
}

const CHART_COLORS = [
  "#7C522C",
  "#0869D8",
  "#008542",
  "#EF4B4D",
  "#9333EA",
  "#0891B2",
  "#CA8A04",
  "#6B7280",
  "#EC4899",
];

function buildDonutGradient(
  rows: { valueBaht: number }[],
  total: number,
): string {
  if (total <= 0) return "#F3F4F6";
  let cumulative = 0;
  const stops: string[] = [];
  rows.forEach((row, i) => {
    const pct = (row.valueBaht / total) * 100;
    stops.push(
      `${CHART_COLORS[i % CHART_COLORS.length]} ${cumulative}% ${cumulative + pct}%`,
    );
    cumulative += pct;
  });
  return `conic-gradient(${stops.join(", ")})`;
}

export function EarthworkSlide({ data, calculations }: EarthworkSlideProps) {
  const totalRows = data.earthworkRows.reduce(
    (sum, row) => sum + row.valueBaht,
    0,
  );

  const sortedRows = [...data.earthworkRows].sort(
    (a, b) => b.valueBaht - a.valueBaht,
  );

  return (
    <Slide className="bg-[#F3F4F6]">
      <ReportHeader
        title="รายละเอียดข้อมูลรายการงาน"
        subtitle={buildReportSubtitle(data)}
      />

      <div className="flex flex-1 gap-[28px] overflow-hidden">
        <div className="flex flex-[3] flex-col gap-[20px] overflow-hidden">
          <div>
            <p className="mb-[14px] flex items-center gap-[8px] text-[20px] font-bold text-[#008542]">
              <span>📊</span> ภาพรวม Earthwork
            </p>
            <div className="flex gap-[16px]">
              <div className="flex-1 rounded-[12px] border border-[#E5E7EB] bg-white p-[24px] shadow-sm">
                <p className="text-[16px] text-[#6B7280]">รวม Earthwork ทั้งหมด</p>
                <p className="mt-[10px] text-[32px] font-bold text-[#2B2B2B]">
                  {formatBaht(totalRows)} บาท
                </p>
              </div>
              <div className="flex-1 rounded-[12px] border border-[#E5E7EB] bg-white p-[24px] shadow-sm">
                <p className="text-[16px] text-[#6B7280]">คิดเป็น % ของโครงการ</p>
                <p className="mt-[10px] text-[32px] font-bold text-[#0869D8]">
                  {formatPercent(calculations.earthworkPercentOfTotal)}
                </p>
              </div>
              <div className="flex-1 rounded-[12px] border border-[#E5E7EB] bg-white p-[24px] shadow-sm">
                <p className="text-[16px] text-[#6B7280]">งานหลัก</p>
                <p className="mt-[6px] text-[18px] font-bold text-[#7C522C]">
                  {data.mainEarthworkName}
                </p>
                <p className="text-[26px] font-bold text-[#2B2B2B]">
                  {formatBaht(data.mainEarthworkValue)} บาท
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-1 flex-col overflow-hidden">
            <p className="mb-[14px] flex items-center gap-[8px] text-[20px] font-bold text-[#0869D8]">
              <span>📋</span> ตารางข้อมูล
            </p>
            <div className="flex-1 overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white">
              <table className="w-full text-left text-[16px]">
                <thead>
                  <tr className="bg-[#0869D8] text-white">
                    <th className="px-[14px] py-[12px] font-semibold">ลำดับ</th>
                    <th className="px-[14px] py-[12px] font-semibold">BOQ</th>
                    <th className="px-[14px] py-[12px] font-semibold">
                      รายการงาน
                    </th>
                    <th className="px-[14px] py-[12px] text-right font-semibold">
                      มูลค่า (บาท)
                    </th>
                    <th className="px-[14px] py-[12px] text-right font-semibold">
                      % โครงการ
                    </th>
                    <th className="px-[14px] py-[12px] text-right font-semibold">
                      % Earthwork
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.earthworkRows.map((row, i) => {
                    const isMain = row.itemName === data.mainEarthworkName;
                    const pctProject =
                      data.totalProjectValue > 0
                        ? (row.valueBaht / data.totalProjectValue) * 100
                        : 0;
                    const pctEarth =
                      totalRows > 0 ? (row.valueBaht / totalRows) * 100 : 0;
                    return (
                      <tr
                        key={`${row.boQ}-${i}`}
                        className={
                          isMain
                            ? "border-l-4 border-[#7C522C] bg-[#F5EDE4] font-semibold"
                            : i % 2 === 0
                              ? "bg-white"
                              : "bg-[#F9FAFB]"
                        }
                      >
                        <td className="px-[14px] py-[10px] text-[#6B7280]">
                          {i + 1}
                        </td>
                        <td className="px-[14px] py-[10px] text-[#0869D8]">
                          {row.boQ}
                        </td>
                        <td className="px-[14px] py-[10px] text-[#2B2B2B]">
                          {row.itemName}
                        </td>
                        <td className="px-[14px] py-[10px] text-right tabular-nums">
                          {formatBaht(row.valueBaht)}
                        </td>
                        <td className="px-[14px] py-[10px] text-right tabular-nums text-[#6B7280]">
                          {formatPercent(pctProject)}
                        </td>
                        <td className="px-[14px] py-[10px] text-right tabular-nums text-[#6B7280]">
                          {formatPercent(pctEarth)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="flex flex-[2] flex-col gap-[20px]">
          <div className="rounded-[16px] border border-[#E5E7EB] bg-white p-[28px]">
            <p className="mb-[18px] text-[18px] font-bold text-[#0869D8]">
              สัดส่วน % Earthwork แยกตามประเภทงาน
            </p>
            <div className="flex items-center gap-[24px]">
              <div className="relative shrink-0">
                <div
                  className="h-[180px] w-[180px] rounded-full"
                  style={{
                    background: buildDonutGradient(
                      data.earthworkRows,
                      totalRows,
                    ),
                  }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex h-[110px] w-[110px] items-center justify-center rounded-full bg-white shadow-inner">
                    <span className="text-[15px] font-bold text-[#0869D8]">
                      Earthwork
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex-1 space-y-[10px]">
                {sortedRows.slice(0, 5).map((item, i) => (
                  <div
                    key={item.boQ}
                    className="flex items-center justify-between text-[15px]"
                  >
                    <div className="flex min-w-0 items-center gap-[8px]">
                      <span
                        className="h-[12px] w-[12px] shrink-0 rounded-sm"
                        style={{
                          backgroundColor:
                            CHART_COLORS[i % CHART_COLORS.length],
                        }}
                      />
                      <span className="truncate text-[#2B2B2B]">
                        {item.itemName}
                      </span>
                    </div>
                    <span className="shrink-0 pl-[8px] font-medium tabular-nums text-[#6B7280]">
                      {totalRows > 0
                        ? formatPercent((item.valueBaht / totalRows) * 100)
                        : "—"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-[14px]">
            <p className="flex items-center gap-[8px] text-[18px] font-bold text-[#EF4B4D]">
              <span>⚠️</span> ข้อสังเกตสำคัญ
            </p>
            <div className="relative flex-1 rounded-[12px] border border-[#E5E7EB] bg-white p-[24px]">
              <span className="absolute right-[16px] top-[16px] h-[10px] w-[10px] rounded-full bg-[#F59E0B]" />
              <p className="pr-[24px] text-[17px] font-bold text-[#2B2B2B]">
                {data.observationTitle1 || "—"}
              </p>
              <p className="mt-[10px] text-[16px] leading-relaxed text-[#6B7280]">
                {data.observationBody1 || "—"}
              </p>
            </div>
            <div className="relative flex-1 rounded-[12px] border border-[#E5E7EB] bg-white p-[24px]">
              <span className="absolute right-[16px] top-[16px] h-[10px] w-[10px] rounded-full bg-[#F59E0B]" />
              <p className="pr-[24px] text-[17px] font-bold text-[#2B2B2B]">
                {data.observationTitle2 || "—"}
              </p>
              <p className="mt-[10px] text-[16px] leading-relaxed text-[#6B7280]">
                {data.observationBody2 || "—"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Slide>
  );
}
