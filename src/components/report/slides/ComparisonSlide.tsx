import type { ReportData } from "@/lib/report-data";
import type { ReportCalculations } from "@/lib/report-calculations";
import {
  formatBaht,
  formatDifference,
  formatPercent,
  formatPricePerKm,
} from "@/lib/formatters";
import { MetricCard } from "../MetricCard";
import { ReportHeader } from "../ReportHeader";
import { Slide } from "../Slide";

interface ComparisonSlideProps {
  data: ReportData;
  calculations: ReportCalculations;
}

export function ComparisonSlide({ data, calculations }: ComparisonSlideProps) {
  return (
    <Slide>
      <ReportHeader
        title="เปรียบเทียบคู่แข่ง / Competitor Comparison"
        subtitle={`ระยะทาง ${data.totalDistanceKm} กม. — ${data.highwayNumber}`}
      />

      <div className="flex flex-1 gap-4 overflow-hidden">
        {/* Comparison table */}
        <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-[#E5E7EB]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#0869D8] text-white">
                <th className="px-4 py-2.5 font-semibold">ผู้ให้บริการ</th>
                <th className="px-4 py-2.5 text-right font-semibold">
                  ราคา/กม.
                </th>
                <th className="px-4 py-2.5 text-right font-semibold">
                  ราคารวม
                </th>
                <th className="px-4 py-2.5 text-right font-semibold">
                  ต่างจาก NILA
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-[#0869D8]/10">
                <td className="px-4 py-3">
                  <span className="font-bold text-[#0869D8]">
                    NILA Solutions
                  </span>
                  <span className="ml-2 rounded-full bg-[#0869D8] px-2 py-0.5 text-[9px] font-bold uppercase text-white">
                    Recommended
                  </span>
                </td>
                <td className="px-4 py-3 text-right font-bold tabular-nums text-[#0869D8]">
                  {formatPricePerKm(data.nilaPricePerKm)}
                </td>
                <td className="px-4 py-3 text-right font-bold tabular-nums text-[#0869D8]">
                  {formatBaht(calculations.nilaTotalCost)} ฿
                </td>
                <td className="px-4 py-3 text-right font-medium text-[#008542]">
                  —
                </td>
              </tr>
              <tr className="bg-white">
                <td className="px-4 py-3 text-[#2B2B2B]">Competitor #1</td>
                <td className="px-4 py-3 text-right tabular-nums text-[#2B2B2B]">
                  {formatPricePerKm(data.competitor1PricePerKm)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-[#2B2B2B]">
                  {formatBaht(calculations.competitor1TotalCost)} ฿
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
                <td className="px-4 py-3 text-right tabular-nums text-[#2B2B2B]">
                  {formatPricePerKm(data.competitor2PricePerKm)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-[#2B2B2B]">
                  {formatBaht(calculations.competitor2TotalCost)} ฿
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

          <div className="border-t border-[#E5E7EB] bg-[#F3F4F6] px-4 py-3">
            <p className="text-center text-[11px] text-[#6B7280]">
              NILA ถูกกว่า Competitor #1{" "}
              {formatPercent(
                Math.abs(calculations.competitor1DifferencePercent),
              )}{" "}
              และ Competitor #2{" "}
              {formatPercent(
                Math.abs(calculations.competitor2DifferencePercent),
              )}
            </p>
          </div>
        </div>

        {/* Side cards */}
        <div className="flex w-[32%] shrink-0 flex-col gap-3">
          <MetricCard
            label="NILA Solutions"
            value={`${formatPricePerKm(data.nilaPricePerKm)} ฿/กม.`}
            sublabel={`รวม ${formatBaht(calculations.nilaTotalCost)} ฿`}
            accent="blue"
            highlight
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
      </div>
    </Slide>
  );
}
