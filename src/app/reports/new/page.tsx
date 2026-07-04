"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  DEFAULT_REPORT_DATA,
  loadReportData,
  saveReportData,
  type EarthworkRow,
  type ReportData,
} from "@/lib/report-data";

const NUMERIC_FIELDS: (keyof ReportData)[] = [
  "totalDistanceKm",
  "totalProjectValue",
  "earthworkValue",
  "mainEarthworkValue",
  "nilaPricePerKm",
  "competitor1PricePerKm",
  "competitor2PricePerKm",
];

const inputClassName =
  "w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm text-[#2B2B2B] focus:border-[#0869D8] focus:outline-none focus:ring-1 focus:ring-[#0869D8]";

function FormField({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-[#2B2B2B]">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClassName}
      />
    </label>
  );
}

function FormSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-[#E5E7EB] bg-white p-6">
      <h2 className="mb-4 text-lg font-bold text-[#0869D8]">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export default function NewReportPage() {
  const router = useRouter();
  const [data, setData] = useState<ReportData>(DEFAULT_REPORT_DATA);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setData(loadReportData());
    setLoaded(true);
  }, []);

  function updateField(field: keyof ReportData, value: string) {
    setData((prev) => ({
      ...prev,
      [field]: NUMERIC_FIELDS.includes(field) ? Number(value) || 0 : value,
    }));
  }

  function updateEarthworkRow(
    index: number,
    field: keyof EarthworkRow,
    value: string,
  ) {
    setData((prev) => {
      const rows = [...prev.earthworkRows];
      rows[index] = {
        ...rows[index],
        [field]: field === "valueBaht" ? Number(value) || 0 : value,
      };
      return { ...prev, earthworkRows: rows };
    });
  }

  function handlePreview() {
    saveReportData(data);
    router.push("/reports/preview");
  }

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F3F4F6]">
        <p className="text-sm text-[#6B7280]">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F3F4F6]">
      <header className="no-print border-b border-[#E5E7EB] bg-white px-6 py-4">
        <div className="mx-auto max-w-4xl">
          <Link
            href="/dashboard"
            className="text-sm text-[#0869D8] hover:underline"
          >
            ← Back to Dashboard
          </Link>
          <h1 className="mt-1 text-xl font-bold text-[#2B2B2B]">
            Create Cut & Fill Report
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-6 py-8">
        <FormSection title="Project Information">
          <FormField
            label="Report Title"
            value={data.reportTitle}
            onChange={(v) => updateField("reportTitle", v)}
          />
          <FormField
            label="Highway Number / หมายเลขทางหลวง"
            value={data.highwayNumber}
            onChange={(v) => updateField("highwayNumber", v)}
          />
          <FormField
            label="Route Name / ชื่อเส้นทาง"
            value={data.routeName}
            onChange={(v) => updateField("routeName", v)}
          />
          <FormField
            label="District / Area / อำเภอ-จังหวัด"
            value={data.districtOrArea}
            onChange={(v) => updateField("districtOrArea", v)}
          />
          <FormField
            label="Contractor Name / ผู้รับเหมา"
            value={data.contractorName}
            onChange={(v) => updateField("contractorName", v)}
          />
          <FormField
            label="Owner Name / ผู้ว่าจ้าง"
            value={data.ownerName}
            onChange={(v) => updateField("ownerName", v)}
          />
          <FormField
            label="Work Type / ประเภทงาน"
            value={data.workType}
            onChange={(v) => updateField("workType", v)}
          />
          <FormField
            label="Start Km"
            value={data.startKm}
            onChange={(v) => updateField("startKm", v)}
          />
          <FormField
            label="End Km"
            value={data.endKm}
            onChange={(v) => updateField("endKm", v)}
          />
          <FormField
            label="Total Distance (km)"
            value={data.totalDistanceKm}
            onChange={(v) => updateField("totalDistanceKm", v)}
            type="number"
          />
          <FormField
            label="Report Date"
            value={data.reportDate}
            onChange={(v) => updateField("reportDate", v)}
            type="date"
          />
        </FormSection>

        <FormSection title="Financial Values">
          <FormField
            label="Total Project Value (฿)"
            value={data.totalProjectValue}
            onChange={(v) => updateField("totalProjectValue", v)}
            type="number"
          />
          <FormField
            label="Earthwork Value (฿)"
            value={data.earthworkValue}
            onChange={(v) => updateField("earthworkValue", v)}
            type="number"
          />
          <FormField
            label="Main Earthwork Name"
            value={data.mainEarthworkName}
            onChange={(v) => updateField("mainEarthworkName", v)}
          />
          <FormField
            label="Main Earthwork Value (฿)"
            value={data.mainEarthworkValue}
            onChange={(v) => updateField("mainEarthworkValue", v)}
            type="number"
          />
          <FormField
            label="NILA Price per Km (฿)"
            value={data.nilaPricePerKm}
            onChange={(v) => updateField("nilaPricePerKm", v)}
            type="number"
          />
        </FormSection>

        <FormSection title="Competitor Pricing">
          <FormField
            label="Competitor #1 Price per Km (฿)"
            value={data.competitor1PricePerKm}
            onChange={(v) => updateField("competitor1PricePerKm", v)}
            type="number"
          />
          <FormField
            label="Competitor #2 Price per Km (฿)"
            value={data.competitor2PricePerKm}
            onChange={(v) => updateField("competitor2PricePerKm", v)}
            type="number"
          />
        </FormSection>

        <section className="rounded-xl border border-[#E5E7EB] bg-white p-6">
          <h2 className="mb-1 text-lg font-bold text-[#0869D8]">
            Earthwork Items
          </h2>
          <p className="mb-4 text-sm text-[#6B7280]">
            Edit BoQ code, item name, and value for each row.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6]">
                  <th className="px-3 py-2 font-semibold">BoQ</th>
                  <th className="px-3 py-2 font-semibold">Item Name</th>
                  <th className="px-3 py-2 font-semibold">Value (฿)</th>
                </tr>
              </thead>
              <tbody>
                {data.earthworkRows.map((row, i) => (
                  <tr key={`${row.boQ}-${i}`} className="border-b border-[#F3F4F6]">
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.boQ}
                        onChange={(e) =>
                          updateEarthworkRow(i, "boQ", e.target.value)
                        }
                        className="w-16 rounded-lg border border-[#E5E7EB] px-2 py-1.5 text-sm focus:border-[#0869D8] focus:outline-none focus:ring-1 focus:ring-[#0869D8]"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.itemName}
                        onChange={(e) =>
                          updateEarthworkRow(i, "itemName", e.target.value)
                        }
                        className="w-full rounded-lg border border-[#E5E7EB] px-2 py-1.5 text-sm focus:border-[#0869D8] focus:outline-none focus:ring-1 focus:ring-[#0869D8]"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        value={row.valueBaht}
                        onChange={(e) =>
                          updateEarthworkRow(i, "valueBaht", e.target.value)
                        }
                        className="w-36 rounded-lg border border-[#E5E7EB] px-2 py-1.5 text-sm focus:border-[#0869D8] focus:outline-none focus:ring-1 focus:ring-[#0869D8]"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="no-print flex gap-4 pb-10">
          <button
            type="button"
            onClick={handlePreview}
            className="rounded-xl bg-[#0869D8] px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0557B8]"
          >
            Preview Report
          </button>
          <Link
            href="/dashboard"
            className="rounded-xl border border-[#E5E7EB] bg-white px-8 py-3 text-sm font-semibold text-[#2B2B2B] transition-colors hover:bg-[#F3F4F6]"
          >
            Cancel
          </Link>
        </div>
      </main>
    </div>
  );
}
