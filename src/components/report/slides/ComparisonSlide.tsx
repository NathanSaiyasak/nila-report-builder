import type { ReportData } from "@/lib/report-data";
import type { ReportCalculations } from "@/lib/report-calculations";
import { formatBaht, formatPercent, formatPricePerKm } from "@/lib/formatters";
import { ReportHeader } from "../ReportHeader";
import { MetricCard } from "../MetricCard";
import { Slide } from "../Slide";

interface ComparisonSlideProps {
  data: ReportData;
  calculations: ReportCalculations;
}

function formatDifference(diff: number, percent: number): string {
  const sign = diff > 0 ? "+" : "";
  return `${sign}${formatPricePerKm(diff)} ฿/กม. (${sign}${percent.toFixed(2)}%)`;
}

export function ComparisonSlide({ data, calculations }: ComparisonSlideProps) {
  return (
    <Slide>
      <ReportHeader
        title="เปรียบเทียบคู่แข่ง / Competitor Comparison"
        subtitle={`ระยะทาง ${data.totalDistanceKm} กม. — ${data.highwayNumber}`}
      />

      <div className="flex flex-1 flex-col gap-5">
        <div className="grid grid-cols-3 gap-4">
          <MetricCard
            label="NILA Solutions"
            value={`${formatPricePerKm(data.nilaPricePerKm)} ฿/กม.`}
            sublabel={`รวม ${formatBaht(calculations.nilaTotalCost)} ฿`}
            accent="blue"
          />
          <MetricCard
            label="Competitor #1"
            value={`${formatPricePerKm(data.competitor1PricePerKm)} ฿/กม.`}
            sublabel={formatDifference(
              calculations.competitor1Difference,
              calculations.competitor1DifferencePercent,
            )}
            accent="red"
          />
          <MetricCard
            label="Competitor #2"
            value={`${formatPricePerKm(data.competitor2PricePerKm)} ฿/กม.`}
            sublabel={formatDifference(
              calculations.competitor2Difference,
              calculations.competitor2DifferencePercent,
            )}
            accent="brown"
          />
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b-2 border-[#0869D8] bg-[#F3F4F6]">
                <th className="px-4 py-2 font-semibold text-[#2B2B2B]">
                  ผู้ให้บริการ
                </th>
                <th className="px-4 py-2 text-right font-semibold text-[#2B2B2B]">
                  ราคา/กม.
                </th>
                <th className="px-4 py-2 text-right font-semibold text-[#2B2B2B]">
                  ราคารวม ({data.totalDistanceKm} กม.)
                </th>
                <th className="px-4 py-2 text-right font-semibold text-[#2B2B2B]">
                  ต่างจาก NILA
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-[#0869D8]/5">
                <td className="px-4 py-3 font-bold text-[#0869D8]">
                  NILA Solutions
                </td>
                <td className="px-4 py-3 text-right font-bold text-[#0869D8]">
                  {formatPricePerKm(data.nilaPricePerKm)}
                </td>
                <td className="px-4 py-3 text-right font-bold text-[#0869D8]">
                  {formatBaht(calculations.nilaTotalCost)} ฿
                </td>
                <td className="px-4 py-3 text-right text-[#008542]">—</td>
              </tr>
              <tr className="bg-white">
                <td className="px-4 py-3 text-[#2B2B2B]">Competitor #1</td>
                <td className="px-4 py-3 text-right text-[#2B2B2B]">
                  {formatPricePerKm(data.competitor1PricePerKm)}
                </td>
                <td className="px-4 py-3 text-right text-[#2B2B2B]">
                  {formatBaht(
                    data.competitor1PricePerKm * data.totalDistanceKm,
                  )}{" "}
                  ฿
                </td>
                <td className="px-4 py-3 text-right font-medium text-[#EF4B4D]">
                  {formatDifference(
                    calculations.competitor1Difference,
                    calculations.competitor1DifferencePercent,
                  )}
                </td>
              </tr>
              <tr className="bg-[#F9FAFB]">
                <td className="px-4 py-3 text-[#2B2B2B]">Competitor #2</td>
                <td className="px-4 py-3 text-right text-[#2B2B2B]">
                  {formatPricePerKm(data.competitor2PricePerKm)}
                </td>
                <td className="px-4 py-3 text-right text-[#2B2B2B]">
                  {formatBaht(
                    data.competitor2PricePerKm * data.totalDistanceKm,
                  )}{" "}
                  ฿
                </td>
                <td className="px-4 py-3 text-right font-medium text-[#7C522C]">
                  {formatDifference(
                    calculations.competitor2Difference,
                    calculations.competitor2DifferencePercent,
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="text-center text-xs text-[#6B7280]">
          NILA ถูกกว่า Competitor #1{" "}
          {formatPercent(Math.abs(calculations.competitor1DifferencePercent))}{" "}
          และ Competitor #2{" "}
          {formatPercent(Math.abs(calculations.competitor2DifferencePercent))}
        </p>
      </div>
    </Slide>
  );
}
