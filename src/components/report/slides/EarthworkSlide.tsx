import type { ReportData } from "@/lib/report-data";
import { formatBaht, formatPercent } from "@/lib/formatters";
import { ReportHeader } from "../ReportHeader";
import { Slide } from "../Slide";

interface EarthworkSlideProps {
  data: ReportData;
}

const CHART_COLORS = ["#0869D8", "#008542", "#7C522C", "#EF4B4D", "#6B7280"];

function buildDonutGradient(
  rows: { valueBaht: number }[],
  total: number,
): string {
  if (total <= 0) return "#F3F4F6";

  let cumulative = 0;
  const stops: string[] = [];

  rows.forEach((row, i) => {
    const pct = (row.valueBaht / total) * 100;
    const color = CHART_COLORS[i % CHART_COLORS.length];
    stops.push(`${color} ${cumulative}% ${cumulative + pct}%`);
    cumulative += pct;
  });

  return `conic-gradient(${stops.join(", ")})`;
}

export function EarthworkSlide({ data }: EarthworkSlideProps) {
  const totalRows = data.earthworkRows.reduce(
    (sum, row) => sum + row.valueBaht,
    0,
  );

  const topItems = [...data.earthworkRows]
    .sort((a, b) => b.valueBaht - a.valueBaht)
    .slice(0, 5);

  return (
    <Slide>
      <ReportHeader
        title="รายละเอียดงานดิน / Earthwork Detail Analysis"
        subtitle={`${data.workType} — ${data.highwayNumber}`}
      />

      <div className="flex flex-1 gap-4 overflow-hidden">
        {/* Table */}
        <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-[#E5E7EB]">
          <table className="w-full text-left text-[11px]">
            <thead>
              <tr className="bg-[#0869D8] text-white">
                <th className="px-3 py-2 font-semibold">BoQ</th>
                <th className="px-3 py-2 font-semibold">รายการ / Item</th>
                <th className="px-3 py-2 text-right font-semibold">
                  มูลค่า (บาท)
                </th>
              </tr>
            </thead>
            <tbody>
              {data.earthworkRows.map((row, i) => {
                const isMain = row.itemName === data.mainEarthworkName;
                return (
                  <tr
                    key={`${row.boQ}-${i}`}
                    className={
                      isMain
                        ? "bg-[#7C522C]/10 font-semibold"
                        : i % 2 === 0
                          ? "bg-white"
                          : "bg-[#F9FAFB]"
                    }
                  >
                    <td
                      className={`px-3 py-1.5 ${isMain ? "text-[#7C522C]" : "text-[#0869D8]"}`}
                    >
                      {row.boQ}
                    </td>
                    <td className="px-3 py-1.5 text-[#2B2B2B]">
                      {row.itemName}
                      {isMain && (
                        <span className="ml-1.5 rounded bg-[#7C522C] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                          Main
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-1.5 text-right font-medium tabular-nums text-[#2B2B2B]">
                      {formatBaht(row.valueBaht)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[#0869D8] bg-[#0869D8]/5">
                <td className="px-3 py-2 font-bold text-[#2B2B2B]" colSpan={2}>
                  รวม / Total
                </td>
                <td className="px-3 py-2 text-right text-sm font-bold tabular-nums text-[#0869D8]">
                  {formatBaht(totalRows)} ฿
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Chart summary */}
        <div className="flex w-[34%] shrink-0 flex-col gap-3">
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-[#E5E7EB] bg-white p-4">
            <p className="mb-3 text-xs font-semibold text-[#6B7280]">
              สัดส่วนมูลค่างานดิน / Value Share
            </p>
            <div className="relative">
              <div
                className="h-28 w-28 rounded-full"
                style={{
                  background: buildDonutGradient(topItems, totalRows),
                }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="flex h-16 w-16 flex-col items-center justify-center rounded-full bg-white shadow-inner">
                  <p className="text-[9px] text-[#6B7280]">Total</p>
                  <p className="text-[10px] font-bold text-[#0869D8]">
                    {formatBaht(totalRows)}
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-3 w-full space-y-1.5">
              {topItems.map((item, i) => (
                <div
                  key={item.boQ}
                  className="flex items-center justify-between text-[10px]"
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{
                        backgroundColor: CHART_COLORS[i % CHART_COLORS.length],
                      }}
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
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#7C522C]/20 bg-[#7C522C]/5 p-3">
            <p className="text-[10px] font-semibold uppercase text-[#7C522C]">
              งานดินหลัก / Main Item
            </p>
            <p className="mt-1 text-sm font-bold text-[#2B2B2B]">
              {data.mainEarthworkName}
            </p>
            <p className="text-lg font-bold text-[#7C522C]">
              {formatBaht(data.mainEarthworkValue)} ฿
            </p>
          </div>
        </div>
      </div>
    </Slide>
  );
}
