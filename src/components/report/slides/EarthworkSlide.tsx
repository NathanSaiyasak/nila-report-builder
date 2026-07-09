import Image from "next/image";
import type { ReactNode } from "react";
import type { ReportData } from "@/lib/report-data";
import type { ReportCalculations } from "@/lib/report-calculations";
import { getEarthworkRowColors } from "@/lib/earthwork-colors";
import { buildReportSubtitle } from "@/lib/report-design";
import { formatBaht, formatPercent } from "@/lib/formatters";
import { NilaLogo } from "../NilaLogo";
import { Slide } from "../Slide";

interface EarthworkSlideProps {
  data: ReportData;
  calculations: ReportCalculations;
}

function lightenHex(hex: string, mix: number): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const lr = Math.round(r + (255 - r) * mix);
  const lg = Math.round(g + (255 - g) * mix);
  const lb = Math.round(b + (255 - b) * mix);
  return `rgb(${lr}, ${lg}, ${lb})`;
}

function buildDonutGradient(
  rows: { valueBaht: number }[],
  colors: string[],
  total: number,
): string {
  if (total <= 0) return "#F3F4F6";
  let cumulative = 0;
  const stops: string[] = [];
  rows.forEach((row, i) => {
    const pct = (row.valueBaht / total) * 100;
    stops.push(
      `${colors[i] ?? colors[colors.length - 1]} ${cumulative}% ${cumulative + pct}%`,
    );
    cumulative += pct;
  });
  return `conic-gradient(${stops.join(", ")})`;
}

function SectionHeading({
  title,
  iconSrc,
  colorClass,
}: {
  title: string;
  iconSrc: string;
  colorClass: string;
}) {
  return (
    <div className={`mb-[12px] flex items-center gap-[10px] ${colorClass}`}>
      <Image
        src={iconSrc}
        alt=""
        width={28}
        height={28}
        className="h-[28px] w-[28px] shrink-0 object-contain"
      />
      <p className="text-[24px] font-bold leading-snug">{title}</p>
    </div>
  );
}

const CELL_BORDER = "border border-[rgba(202,202,202,0.80)]";

function OverviewCard({
  title,
  iconSrc,
  children,
}: {
  title: string;
  iconSrc: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-[136px] flex-1 flex-col overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white">
      <div className="relative flex items-center bg-[#E5E7EB] px-[20px] py-[16px]">
        <p className="pr-[36px] text-[22px] font-bold text-[#6B7280]">{title}</p>
        <Image
          src={iconSrc}
          alt=""
          width={26}
          height={26}
          className="absolute right-[18px] top-1/2 h-[26px] w-[26px] -translate-y-1/2 object-contain brightness-0"
        />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center px-[20px] py-[22px] text-center">
        {children}
      </div>
    </div>
  );
}

export function EarthworkSlide({ data, calculations }: EarthworkSlideProps) {
  const totalRows = data.earthworkRows.reduce(
    (sum, row) => sum + row.valueBaht,
    0,
  );

  const sortedRows = [...data.earthworkRows].sort(
    (a, b) => b.valueBaht - a.valueBaht,
  );

  const rowColors = getEarthworkRowColors(
    data.earthworkRows,
    data.earthworkColorMode,
  );

  const dominantRowIndex =
    data.earthworkRows.length > 0
      ? data.earthworkRows.reduce(
          (best, row, idx) =>
            row.valueBaht > data.earthworkRows[best].valueBaht ? idx : best,
          0,
        )
      : 0;
  const dominantColor = rowColors[dominantRowIndex] ?? "#0869D8";
  const dominantRowBg = lightenHex(dominantColor, 0.88);

  return (
    <Slide noPadding className="bg-white">
      <header className="flex h-[180px] shrink-0 items-start justify-between gap-[32px] border-b border-[#E5E7EB] bg-white px-[60px] pt-[44px]">
        <div className="flex min-w-0 flex-1 items-stretch gap-[14px]">
          <div className="w-[8px] shrink-0 self-stretch bg-[#0869D8]" />
          <div className="min-w-0">
            <h2 className="text-[44px] font-bold leading-tight text-[#0869D8]">
              รายละเอียดข้อมูลรายการงาน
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

      <div
        className="flex flex-1 overflow-hidden px-[60px] pb-[40px] pt-[28px]"
        style={{
          background:
            "linear-gradient(122deg, #FAFAFA 12.75%, #DDD 82.6%)",
        }}
      >
        <div className="flex min-h-0 flex-1 gap-[28px]">
          {/* Left column ~60% */}
          <div className="flex min-w-0 flex-[1.45] flex-col gap-[20px] overflow-hidden">
            <div>
              <SectionHeading
                title="ภาพรวม Earthwork"
                iconSrc="/icons/overall-icon.svg"
                colorClass="text-[#008542]"
              />
              <div className="flex gap-[16px]">
                <OverviewCard title="รวม Earthwork ทั้งหมด" iconSrc="/icons/coin-icon.svg">
                  <p className="text-[38px] font-bold leading-none text-[#2B2B2B]">
                    {formatBaht(totalRows)}{" "}
                    <span className="text-[24px] font-medium">บาท</span>
                  </p>
                </OverviewCard>
                <OverviewCard title="คิดเป็น % ของโครงการ" iconSrc="/icons/percent-icon.svg">
                  <p className="text-[38px] font-bold leading-none text-[#0869D8]">
                    {formatPercent(calculations.earthworkPercentOfTotal)}
                  </p>
                </OverviewCard>
                <OverviewCard title="งานหลัก" iconSrc="/icons/ranking-icon.svg">
                  <p className="text-[24px] font-bold leading-snug text-[#A1734C]">
                    {calculations.mainEarthworkName}
                  </p>
                  <p className="mt-[8px] text-[30px] font-bold leading-none text-[#2B2B2B]">
                    {formatBaht(calculations.mainEarthworkValue)}{" "}
                    <span className="text-[20px] font-medium">บาท</span>
                  </p>
                </OverviewCard>
              </div>
            </div>

            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <SectionHeading
                title="ตารางข้อมูล"
                iconSrc="/icons/table-icon.svg"
                colorClass="text-[#0869D8]"
              />
              <div className="min-h-0 flex-1 overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white">
                <table className="h-full w-full table-fixed border-collapse text-center text-[18px]">
                  <colgroup>
                    <col style={{ width: "8%" }} />
                    <col style={{ width: "9%" }} />
                    <col style={{ width: "34%" }} />
                    <col style={{ width: "20%" }} />
                    <col style={{ width: "15%" }} />
                    <col style={{ width: "14%" }} />
                  </colgroup>
                  <thead>
                    <tr className="bg-[#0869D8] text-white">
                      <th
                        className={`${CELL_BORDER} whitespace-nowrap px-[10px] py-[18px] text-center align-middle font-semibold`}
                      >
                        ลำดับ
                      </th>
                      <th className={`${CELL_BORDER} px-[14px] py-[18px] font-semibold`}>
                        BOQ
                      </th>
                      <th className={`${CELL_BORDER} px-[14px] py-[18px] font-semibold`}>
                        รายการงาน
                      </th>
                      <th className={`${CELL_BORDER} px-[14px] py-[18px] font-semibold`}>
                        มูลค่า (บาท)
                      </th>
                      <th className={`${CELL_BORDER} px-[14px] py-[18px] font-semibold`}>
                        % โครงการ
                      </th>
                      <th className={`${CELL_BORDER} px-[14px] py-[18px] font-semibold`}>
                        % Earthwork
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.earthworkRows.map((row, i) => {
                      const isDominant = i === dominantRowIndex;
                      const pctProject =
                        data.totalProjectValue > 0
                          ? (row.valueBaht / data.totalProjectValue) * 100
                          : 0;
                      const pctEarth =
                        totalRows > 0 ? (row.valueBaht / totalRows) * 100 : 0;
                      const rowCount = data.earthworkRows.length || 1;
                      return (
                        <tr
                          key={`${row.boQ}-${i}`}
                          style={{
                            height: `calc((100% - 56px) / ${rowCount})`,
                            ...(isDominant
                              ? { backgroundColor: dominantRowBg }
                              : {}),
                          }}
                          className={
                            isDominant
                              ? "font-semibold"
                              : i % 2 === 0
                                ? "bg-white"
                                : "bg-[#F9FAFB]"
                          }
                        >
                          <td
                            className={`${CELL_BORDER} px-[14px] align-middle`}
                            style={
                              isDominant ? { color: dominantColor } : { color: "#6B7280" }
                            }
                          >
                            {i + 1}
                          </td>
                          <td
                            className={`${CELL_BORDER} px-[14px] align-middle`}
                            style={
                              isDominant ? { color: dominantColor } : { color: "#0869D8" }
                            }
                          >
                            {row.boQ}
                          </td>
                          <td
                            className={`${CELL_BORDER} px-[14px] align-middle`}
                            style={
                              isDominant ? { color: dominantColor } : { color: "#2B2B2B" }
                            }
                          >
                            {row.itemName}
                          </td>
                          <td
                            className={`${CELL_BORDER} px-[14px] align-middle tabular-nums`}
                            style={
                              isDominant ? { color: dominantColor } : undefined
                            }
                          >
                            {formatBaht(row.valueBaht)}
                          </td>
                          <td
                            className={`${CELL_BORDER} px-[14px] align-middle tabular-nums`}
                            style={
                              isDominant
                                ? { color: dominantColor }
                                : { color: "#6B7280" }
                            }
                          >
                            {formatPercent(pctProject)}
                          </td>
                          <td
                            className={`${CELL_BORDER} px-[14px] align-middle tabular-nums`}
                            style={
                              isDominant
                                ? { color: dominantColor }
                                : { color: "#6B7280" }
                            }
                          >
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

          {/* Right column ~40% — unified background panel */}
          <div
            className="flex min-h-0 min-w-0 flex-1 flex-col gap-[40px] self-stretch overflow-hidden -mb-[40px] -mr-[60px] -mt-[28px] pb-[40px] pl-[40px] pr-[40px] pt-[28px]"
            style={{ background: "rgba(250, 250, 250, 0.60)" }}
          >
            <div>
              <p className="mb-[16px] text-[22px] font-bold text-[#0869D8]">
                สัดส่วน % Earthwork แยกตามประเภทงาน
              </p>
              <div className="flex items-center gap-[20px]">
                <div className="relative shrink-0">
                  <div
                    className="h-[200px] w-[200px] rounded-full"
                    style={{
                      background: buildDonutGradient(
                        data.earthworkRows,
                        rowColors,
                        totalRows,
                      ),
                    }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="h-[96px] w-[96px] rounded-full bg-white shadow-inner" />
                  </div>
                </div>
                <div className="min-w-0 flex-1 space-y-[6px]">
                  {sortedRows.slice(0, 6).map((item) => {
                    const originalIndex = data.earthworkRows.findIndex(
                      (row) =>
                        row.boQ === item.boQ && row.itemName === item.itemName,
                    );
                    const legendColor =
                      rowColors[originalIndex >= 0 ? originalIndex : 0];

                    return (
                    <div
                      key={`${item.boQ}-${item.itemName}`}
                      className="flex items-center justify-between gap-[8px] text-[17px] leading-tight"
                    >
                      <div className="flex min-w-0 items-center gap-[8px]">
                        <span
                          className="h-[12px] w-[12px] shrink-0"
                          style={{ backgroundColor: legendColor }}
                        />
                        <span className="truncate text-[#2B2B2B]">
                          {item.itemName}
                        </span>
                      </div>
                      <span className="shrink-0 font-medium tabular-nums text-[#6B7280]">
                        {totalRows > 0
                          ? formatPercent((item.valueBaht / totalRows) * 100)
                          : "—"}
                      </span>
                    </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-[12px] overflow-hidden">
              <SectionHeading
                title="ข้อสังเกตสำคัญ"
                iconSrc="/icons/warning-icon.svg"
                colorClass="text-[#EF4B4D]"
              />
              <div className="flex min-h-0 flex-1 flex-col gap-[12px] overflow-y-auto">
                {data.earthworkObservations.map((observation, i) => (
                  <div
                    key={`observation-${i}`}
                    className="relative shrink-0 rounded-[12px] border border-[#E5E7EB] bg-white px-[20px] py-[16px]"
                  >
                    <span className="absolute right-[16px] top-[16px] h-[10px] w-[10px] rounded-full bg-[#FED338]" />
                    <p className="pr-[28px] text-[20px] font-bold leading-snug text-[#2B2B2B]">
                      {observation.title || "—"}
                    </p>
                    <p className="mt-[8px] text-[18px] leading-snug text-[#6B7280]">
                      {observation.body || "—"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Slide>
  );
}
