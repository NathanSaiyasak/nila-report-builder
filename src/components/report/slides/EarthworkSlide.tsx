import type { ReportData } from "@/lib/report-data";
import { formatBaht } from "@/lib/formatters";
import { ReportHeader } from "../ReportHeader";
import { Slide } from "../Slide";

interface EarthworkSlideProps {
  data: ReportData;
}

export function EarthworkSlide({ data }: EarthworkSlideProps) {
  const totalRows = data.earthworkRows.reduce(
    (sum, row) => sum + row.valueBaht,
    0,
  );

  return (
    <Slide>
      <ReportHeader
        title="รายละเอียดงานดิน / Earthwork Detail Analysis"
        subtitle={`${data.workType} — ${data.highwayNumber}`}
      />

      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b-2 border-[#0869D8] bg-[#F3F4F6]">
                <th className="px-3 py-2 font-semibold text-[#2B2B2B]">BoQ</th>
                <th className="px-3 py-2 font-semibold text-[#2B2B2B]">
                  รายการ / Item
                </th>
                <th className="px-3 py-2 text-right font-semibold text-[#2B2B2B]">
                  มูลค่า (บาท)
                </th>
              </tr>
            </thead>
            <tbody>
              {data.earthworkRows.map((row, i) => (
                <tr
                  key={row.boQ}
                  className={i % 2 === 0 ? "bg-white" : "bg-[#F9FAFB]"}
                >
                  <td className="px-3 py-1.5 font-medium text-[#0869D8]">
                    {row.boQ}
                  </td>
                  <td className="px-3 py-1.5 text-[#2B2B2B]">{row.itemName}</td>
                  <td className="px-3 py-1.5 text-right font-medium text-[#2B2B2B]">
                    {formatBaht(row.valueBaht)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[#0869D8] bg-[#0869D8]/5">
                <td className="px-3 py-2 font-bold text-[#2B2B2B]" colSpan={2}>
                  รวม / Total
                </td>
                <td className="px-3 py-2 text-right text-base font-bold text-[#0869D8]">
                  {formatBaht(totalRows)} ฿
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </Slide>
  );
}
