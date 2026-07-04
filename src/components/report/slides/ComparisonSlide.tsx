import type { ReportData } from "@/lib/report-data";
import type { ReportCalculations } from "@/lib/report-calculations";
import {
  buildReportSubtitle,
  COMPARISON_FEATURES,
} from "@/lib/report-design";
import {
  formatBaht,
  formatDifference,
  formatPricePerKm,
} from "@/lib/formatters";
import { ReportHeader } from "../ReportHeader";
import { Slide } from "../Slide";

interface ComparisonSlideProps {
  data: ReportData;
  calculations: ReportCalculations;
}

function CheckMark() {
  return <span className="text-[18px] font-bold text-[#2B2B2B]">✓</span>;
}

function PricingCard({
  name,
  price,
  badge,
  accent,
  highlight,
}: {
  name: string;
  price: string;
  badge: string;
  accent: "blue" | "gray";
  highlight?: boolean;
}) {
  const headerBg = accent === "blue" ? "bg-[#0869D8]" : "bg-[#4B5563]";

  return (
    <div
      className={`relative flex flex-1 flex-col overflow-hidden rounded-[16px] border bg-white shadow-sm ${
        highlight ? "border-[#0869D8] ring-2 ring-[#0869D8]/30" : "border-[#E5E7EB]"
      }`}
    >
      {highlight && (
        <span className="absolute -right-[4px] -top-[4px] z-10 flex h-[40px] w-[40px] items-center justify-center rounded-full bg-[#F59E0B] text-[18px] shadow-md">
          ✓
        </span>
      )}
      <div className={`${headerBg} px-[20px] py-[14px] text-center`}>
        <p className="text-[18px] font-bold text-white">{name}</p>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center p-[24px]">
        <p className="text-[36px] font-bold leading-none text-[#2B2B2B]">
          {price}
        </p>
        <p className="mt-[4px] text-[16px] text-[#6B7280]">บาท/กม.</p>
        <span className="mt-[16px] rounded-full bg-[#F3F4F6] px-[16px] py-[8px] text-center text-[13px] leading-snug text-[#6B7280]">
          {badge}
        </span>
      </div>
    </div>
  );
}

export function ComparisonSlide({ data, calculations }: ComparisonSlideProps) {
  const c1Pct = Math.abs(calculations.competitor1DifferencePercent).toFixed(1);
  const c2Pct = Math.abs(calculations.competitor2DifferencePercent).toFixed(1);

  return (
    <Slide className="bg-[#F3F4F6]">
      <ReportHeader
        title="เปรียบเทียบข้อมูลกับผู้ให้บริการเจ้าอื่น"
        subtitle={buildReportSubtitle(data)}
      />

      <div className="flex flex-1 gap-[24px] overflow-hidden">
        {/* Feature table */}
        <div className="flex flex-[3] flex-col overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white">
          <table className="w-full text-[14px]">
            <thead>
              <tr>
                <th className="bg-[#374151] px-[16px] py-[12px] text-left font-semibold text-white">
                  Feature / Deliverable
                </th>
                <th className="bg-[#0869D8] px-[12px] py-[12px] text-center font-semibold text-white">
                  NILA
                </th>
                <th className="bg-[#374151] px-[12px] py-[12px] text-center font-semibold text-white">
                  คู่เทียบ #1
                </th>
                <th className="bg-[#374151] px-[12px] py-[12px] text-center font-semibold text-white">
                  คู่เทียบ #2
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_FEATURES.map((feature, i) => (
                <tr
                  key={feature.name}
                  className={i % 2 === 0 ? "bg-white" : "bg-[#F9FAFB]"}
                >
                  <td className="px-[16px] py-[10px] text-[#2B2B2B]">
                    {feature.name}
                  </td>
                  <td className="bg-[#0869D8]/5 px-[12px] py-[10px] text-center">
                    {feature.nila ? <CheckMark /> : ""}
                  </td>
                  <td
                    className={`px-[12px] py-[10px] text-center ${!feature.c1 ? "bg-[#FEE2E2]/50" : ""}`}
                  >
                    {feature.c1 ? <CheckMark /> : ""}
                  </td>
                  <td
                    className={`px-[12px] py-[10px] text-center ${!feature.c2 ? "bg-[#FEE2E2]/50" : ""}`}
                  >
                    {feature.c2 ? <CheckMark /> : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pricing cards */}
        <div className="flex flex-[1] flex-col gap-[16px]">
          <PricingCard
            name="NILA Solutions"
            price={formatPricePerKm(data.nilaPricePerKm)}
            badge={`ครบทุกรายการ · ราคาต่ำสุด · รวม ${formatBaht(calculations.nilaTotalCost)} บาท`}
            accent="blue"
            highlight
          />
          <PricingCard
            name="คู่เทียบ #1"
            price={formatPricePerKm(data.competitor1PricePerKm)}
            badge={`${formatDifference(calculations.competitor1Difference, calculations.competitor1DifferencePercent)} · สูงกว่า ${c1Pct}%`}
            accent="gray"
          />
          <PricingCard
            name="คู่เทียบ #2"
            price={formatPricePerKm(data.competitor2PricePerKm)}
            badge={`${formatDifference(calculations.competitor2Difference, calculations.competitor2DifferencePercent)} · สูงกว่า ${c2Pct}%`}
            accent="gray"
          />
        </div>
      </div>
    </Slide>
  );
}
