import Image from "next/image";
import type { ReportData } from "@/lib/report-data";
import type { ReportCalculations } from "@/lib/report-calculations";
import { buildReportSubtitle } from "@/lib/report-design";
import {
  formatBaht,
  formatDifference,
  formatPricePerKm,
} from "@/lib/formatters";
import { NilaLogo } from "../NilaLogo";
import { Slide } from "../Slide";

interface ComparisonSlideProps {
  data: ReportData;
  calculations: ReportCalculations;
}

const CELL_BORDER = "border border-[rgba(202,202,202,0.80)]";
const TABLE_HEADER_HEIGHT = 68;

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
  const headerBg = accent === "blue" ? "bg-[#0064E0]" : "bg-[#2C2C2C]";

  const cardContent = (
    <>
      <div
        className={`relative flex min-h-[56px] items-center justify-center ${headerBg} px-[20px] py-[16px] text-center`}
      >
        <p className="text-[24px] font-extrabold text-white">{name}</p>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center px-[24px] py-[24px]">
        <p className="text-center text-[40px] font-bold leading-none text-[#2B2B2B]">
          {price}{" "}
          <span className="text-[22px] font-medium text-[#6B7280]">บาท/กม.</span>
        </p>
        <span className="mt-[18px] rounded-full bg-[#F3F4F6] px-[18px] py-[10px] text-center text-[18px] leading-snug text-[#6B7280]">
          {badge}
        </span>
      </div>
    </>
  );

  if (highlight) {
    return (
      <div className="relative flex min-h-0 flex-1 flex-col overflow-visible">
        <Image
          src="/icons/reward-icon.svg"
          alt=""
          width={72}
          height={104}
          className="pointer-events-none absolute -right-[10px] -top-[14px] z-20 h-[104px] w-auto object-contain"
        />
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[16px] bg-white">
          {cardContent}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[16px] bg-white">
      {cardContent}
    </div>
  );
}

export function ComparisonSlide({ data, calculations }: ComparisonSlideProps) {
  const c1Pct = Math.abs(calculations.competitor1DifferencePercent).toFixed(1);
  const c2Pct = Math.abs(calculations.competitor2DifferencePercent).toFixed(1);
  const features = data.comparisonFeatures;
  const rowCount = features.length;
  const bodyTextClass =
    rowCount > 14 ? "text-[14px]" : rowCount > 11 ? "text-[15px]" : "text-[17px]";
  const checkmarkClass =
    rowCount > 14 ? "text-[18px]" : rowCount > 11 ? "text-[20px]" : "text-[22px]";

  return (
    <Slide noPadding className="bg-white">
      <header className="flex h-[180px] shrink-0 items-start justify-between gap-[32px] border-b border-[#E5E7EB] bg-white px-[60px] pt-[44px]">
        <div className="flex min-w-0 flex-1 items-stretch gap-[14px]">
          <div className="w-[8px] shrink-0 self-stretch bg-[#0869D8]" />
          <div className="min-w-0">
            <h2 className="text-[44px] font-bold leading-tight text-[#0869D8]">
              เปรียบเทียบข้อมูลกับผู้ให้บริการเจ้าอื่น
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
          <div className="flex min-h-0 flex-[2.2] flex-col overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white">
            <table
              className={`h-full w-full table-fixed border-collapse ${bodyTextClass}`}
            >
              <colgroup>
                <col style={{ width: "46%" }} />
                <col style={{ width: "18%" }} />
                <col style={{ width: "18%" }} />
                <col style={{ width: "18%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th
                    className={`${CELL_BORDER} bg-[#2C2C2C] px-[18px] py-[22px] text-center text-[24px] font-extrabold text-white`}
                  >
                    Feature / Deliverable
                  </th>
                  <th
                    className={`${CELL_BORDER} bg-[#0869D8] px-[14px] py-[22px] text-center text-[24px] font-extrabold text-white`}
                  >
                    NILA
                  </th>
                  <th
                    className={`${CELL_BORDER} bg-[#2C2C2C] px-[14px] py-[22px] text-center text-[24px] font-extrabold text-white`}
                  >
                    คู่เทียบ #1
                  </th>
                  <th
                    className={`${CELL_BORDER} bg-[#2C2C2C] px-[14px] py-[22px] text-center text-[24px] font-extrabold text-white`}
                  >
                    คู่เทียบ #2
                  </th>
                </tr>
              </thead>
              <tbody>
                {features.map((feature, i) => (
                  <tr
                    key={feature.id}
                    style={{
                      height: `calc((100% - ${TABLE_HEADER_HEIGHT}px) / ${rowCount})`,
                    }}
                    className={i % 2 === 0 ? "bg-white" : "bg-[#F9FAFB]"}
                  >
                    <td
                      className={`${CELL_BORDER} px-[18px] align-middle text-left text-[#2B2B2B]`}
                    >
                      {feature.featureName || "—"}
                    </td>
                    <td
                      className={`${CELL_BORDER} bg-[#0869D8]/8 px-[14px] align-middle text-center`}
                    >
                      {feature.nila ? (
                        <span
                          className={`${checkmarkClass} font-bold text-[#2B2B2B]`}
                        >
                          ✓
                        </span>
                      ) : (
                        ""
                      )}
                    </td>
                    <td
                      className={`${CELL_BORDER} px-[14px] align-middle text-center ${!feature.competitor1 ? "bg-[#FEE2E2]/60" : ""}`}
                    >
                      {feature.competitor1 ? (
                        <span
                          className={`${checkmarkClass} font-bold text-[#2B2B2B]`}
                        >
                          ✓
                        </span>
                      ) : (
                        ""
                      )}
                    </td>
                    <td
                      className={`${CELL_BORDER} px-[14px] align-middle text-center ${!feature.competitor2 ? "bg-[#FEE2E2]/60" : ""}`}
                    >
                      {feature.competitor2 ? (
                        <span
                          className={`${checkmarkClass} font-bold text-[#2B2B2B]`}
                        >
                          ✓
                        </span>
                      ) : (
                        ""
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-[16px]">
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
      </div>
    </Slide>
  );
}
