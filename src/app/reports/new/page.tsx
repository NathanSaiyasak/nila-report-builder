"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ImageUploadField } from "@/components/form/ImageUploadField";
import { ReportNotFound } from "@/components/report/ReportNotFound";
import {
  DEFAULT_REPORT_DATA,
  type DeliverableItem,
  type EarthworkRow,
  type ReportData,
  type RiskCardData,
} from "@/lib/report-data";
import { getReportById, updateReport } from "@/lib/report-storage";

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

const textareaClassName =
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

function FormTextarea({
  label,
  value,
  onChange,
  rows = 3,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  hint?: string;
}) {
  return (
    <label className="col-span-2 block">
      <span className="mb-1 block text-sm font-medium text-[#2B2B2B]">
        {label}
      </span>
      {hint && <p className="mb-1 text-xs text-[#6B7280]">{hint}</p>}
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        className={textareaClassName}
      />
    </label>
  );
}

function FormSection({
  title,
  description,
  children,
  fullWidth,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  fullWidth?: boolean;
}) {
  return (
    <section className="rounded-xl border border-[#E5E7EB] bg-white p-6">
      <h2 className="text-lg font-bold text-[#0869D8]">{title}</h2>
      {description && (
        <p className="mt-1 mb-4 text-sm text-[#6B7280]">{description}</p>
      )}
      {!description && <div className="mb-4" />}
      <div className={fullWidth ? "space-y-4" : "grid gap-4 sm:grid-cols-2"}>
        {children}
      </div>
    </section>
  );
}

export default function NewReportPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F3F4F6]">
          <p className="text-sm text-[#6B7280]">Loading...</p>
        </div>
      }
    >
      <NewReportForm />
    </Suspense>
  );
}

function NewReportForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reportId = searchParams.get("id");

  const [data, setData] = useState<ReportData>(DEFAULT_REPORT_DATA);
  const [loaded, setLoaded] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (!reportId) {
      setNotFound(true);
      setLoaded(true);
      return;
    }

    const report = getReportById(reportId);
    if (!report) {
      setNotFound(true);
      setLoaded(true);
      return;
    }

    setData(report.data);
    setLoaded(true);
  }, [reportId]);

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

  function updateRiskCard(
    index: number,
    field: keyof RiskCardData,
    value: string,
  ) {
    setData((prev) => {
      const cards = [...prev.riskCards];
      cards[index] = { ...cards[index], [field]: value };
      return { ...prev, riskCards: cards };
    });
  }

  function updateDeliverable(
    list: "includedDeliverables" | "optionalAddOns",
    index: number,
    field: keyof DeliverableItem,
    value: string,
  ) {
    setData((prev) => {
      const items = [...prev[list]];
      items[index] = { ...items[index], [field]: value };
      return { ...prev, [list]: items };
    });
  }

  function handlePreview() {
    if (!reportId) return;
    setSaveError("");
    const saved = updateReport(reportId, data);
    if (!saved) {
      setSaveError(
        "Could not save report data. Images may be too large for browser storage. Try removing some images or using smaller files.",
      );
      return;
    }
    router.push(`/reports/preview?id=${reportId}`);
  }

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F3F4F6]">
        <p className="text-sm text-[#6B7280]">Loading...</p>
      </div>
    );
  }

  if (notFound || !reportId) {
    return (
      <ReportNotFound message="No report ID was provided or this report no longer exists." />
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

        <FormSection
          title="Cover Image"
          description="Upload a map or route image for the cover slide. Large images are stored in your browser and may slow down preview. For best results, use images under 1 MB."
          fullWidth
        >
          <ImageUploadField
            label="Cover Map / Route Image"
            value={data.coverImageUrl}
            onChange={(url) =>
              setData((prev) => ({ ...prev, coverImageUrl: url }))
            }
            previewClassName="h-48 w-full max-w-md"
            objectFit="cover"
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
                        className="w-16 rounded-lg border border-[#E5E7EB] px-2 py-1.5 text-sm"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.itemName}
                        onChange={(e) =>
                          updateEarthworkRow(i, "itemName", e.target.value)
                        }
                        className="w-full rounded-lg border border-[#E5E7EB] px-2 py-1.5 text-sm"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        value={row.valueBaht}
                        onChange={(e) =>
                          updateEarthworkRow(i, "valueBaht", e.target.value)
                        }
                        className="w-36 rounded-lg border border-[#E5E7EB] px-2 py-1.5 text-sm"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <FormSection
          title="Earthwork Observations"
          description="These appear as the two key observation cards on the Earthwork slide."
        >
          <FormField
            label="Observation 1 — Title"
            value={data.observationTitle1}
            onChange={(v) => updateField("observationTitle1", v)}
          />
          <FormTextarea
            label="Observation 1 — Body"
            value={data.observationBody1}
            onChange={(v) => updateField("observationBody1", v)}
            rows={3}
          />
          <FormField
            label="Observation 2 — Title"
            value={data.observationTitle2}
            onChange={(v) => updateField("observationTitle2", v)}
          />
          <FormTextarea
            label="Observation 2 — Body"
            value={data.observationBody2}
            onChange={(v) => updateField("observationBody2", v)}
            rows={3}
          />
        </FormSection>

        <FormSection
          title="Risk Cards"
          description="Edit the 3 risk cards on the Risk slide. Use a new line in Problem for bullet points."
          fullWidth
        >
          {data.riskCards.map((card, i) => (
            <div
              key={i}
              className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4"
            >
              <h3 className="mb-3 text-sm font-bold text-[#EF4B4D]">
                Risk Card {i + 1}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Title"
                  value={card.title}
                  onChange={(v) => updateRiskCard(i, "title", v)}
                />
                <FormField
                  label="Impact / Result"
                  value={card.impact}
                  onChange={(v) => updateRiskCard(i, "impact", v)}
                />
                <FormTextarea
                  label="Problem"
                  hint="One bullet per line"
                  value={card.problem}
                  onChange={(v) => updateRiskCard(i, "problem", v)}
                  rows={3}
                />
                <FormTextarea
                  label="Solution"
                  value={card.solution}
                  onChange={(v) => updateRiskCard(i, "solution", v)}
                  rows={3}
                />
              </div>
            </div>
          ))}
        </FormSection>

        <FormSection
          title="Deliverables — Included"
          description="Items included in the standard package."
          fullWidth
        >
          {data.includedDeliverables.map((item, i) => (
            <div
              key={i}
              className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4"
            >
              <h3 className="mb-3 text-sm font-bold text-[#0869D8]">
                Included Item {i + 1}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Title"
                  value={item.title}
                  onChange={(v) =>
                    updateDeliverable("includedDeliverables", i, "title", v)
                  }
                />
                <FormField
                  label="Subtitle"
                  value={item.subtitle}
                  onChange={(v) =>
                    updateDeliverable("includedDeliverables", i, "subtitle", v)
                  }
                />
                <FormTextarea
                  label="Description"
                  value={item.description}
                  onChange={(v) =>
                    updateDeliverable("includedDeliverables", i, "description", v)
                  }
                  rows={2}
                />
                <ImageUploadField
                  label="Preview Image (optional)"
                  value={item.previewImageUrl}
                  onChange={(url) =>
                    updateDeliverable(
                      "includedDeliverables",
                      i,
                      "previewImageUrl",
                      url,
                    )
                  }
                  previewClassName="h-24 w-full"
                />
              </div>
            </div>
          ))}
        </FormSection>

        <FormSection
          title="Deliverables — Optional Add-ons"
          description="Free optional items shown on the right side of the Deliverables slide."
          fullWidth
        >
          {data.optionalAddOns.map((item, i) => (
            <div
              key={i}
              className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4"
            >
              <h3 className="mb-3 text-sm font-bold text-[#008542]">
                Optional Item {i + 1}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Title"
                  value={item.title}
                  onChange={(v) =>
                    updateDeliverable("optionalAddOns", i, "title", v)
                  }
                />
                <FormField
                  label="Subtitle"
                  value={item.subtitle}
                  onChange={(v) =>
                    updateDeliverable("optionalAddOns", i, "subtitle", v)
                  }
                />
                <FormTextarea
                  label="Description"
                  value={item.description}
                  onChange={(v) =>
                    updateDeliverable("optionalAddOns", i, "description", v)
                  }
                  rows={2}
                />
                <ImageUploadField
                  label="Preview Image (optional)"
                  value={item.previewImageUrl}
                  onChange={(url) =>
                    updateDeliverable("optionalAddOns", i, "previewImageUrl", url)
                  }
                  previewClassName="h-24 w-full"
                />
              </div>
            </div>
          ))}
        </FormSection>

        {saveError && (
          <div className="rounded-lg border border-[#EF4B4D]/30 bg-[#EF4B4D]/10 px-4 py-3 text-sm text-[#EF4B4D]">
            {saveError}
          </div>
        )}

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
