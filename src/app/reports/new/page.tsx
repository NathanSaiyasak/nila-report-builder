"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ImageUploadField } from "@/components/form/ImageUploadField";
import { ReportNotFound } from "@/components/report/ReportNotFound";
import { AppConfirmDialog } from "@/components/ui/AppDialog";
import {
  createRowId,
  DEFAULT_REPORT_DATA,
  type ComparisonFeature,
  type DeliverableItem,
  type EarthworkColorMode,
  type EarthworkObservation,
  type EarthworkRow,
  EMPTY_RISK_CARD,
  enrichReportData,
  getMainEarthworkFromRows,
  MAX_RISK_CARDS,
  type ReportData,
  type RiskCardData,
} from "@/lib/report-data";
import {
  formatNumericInput,
  parseNumericInput,
} from "@/lib/formatters";
import {
  getReportById,
  isPreAnalysisReport,
  type ReportStatus,
  saveReportDraft,
  updateReportStatus,
} from "@/lib/report-service";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const NUMERIC_FIELDS: (keyof ReportData)[] = ["totalDistanceKm"];

const CURRENCY_FIELDS: (keyof ReportData)[] = [
  "totalProjectValue",
  "earthworkValue",
  "nilaPricePerKm",
  "competitor1PricePerKm",
  "competitor2PricePerKm",
];

const inputClassName =
  "w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm text-[#2B2B2B] focus:border-[#0869D8] focus:outline-none focus:ring-1 focus:ring-[#0869D8]";

const textareaClassName =
  "w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm text-[#2B2B2B] focus:border-[#0869D8] focus:outline-none focus:ring-1 focus:ring-[#0869D8]";

const lifecycleStatusOptions: Array<{ value: ReportStatus; label: string }> = [
  { value: "draft", label: "Draft" },
  { value: "ready", label: "Ready for review" },
  { value: "needs_review", label: "Needs review" },
  { value: "exported", label: "Exported" },
];

type PendingDelete =
  | { kind: "earthwork"; index: number; title: string; message: string }
  | { kind: "observation"; index: number; title: string; message: string }
  | { kind: "risk"; index: number; title: string; message: string }
  | { kind: "comparison"; index: number; title: string; message: string };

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

function CurrencyField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-[#2B2B2B]">
        {label}
      </span>
      <input
        type="text"
        inputMode="numeric"
        value={formatNumericInput(value)}
        onChange={(e) => onChange(parseNumericInput(e.target.value))}
        className={inputClassName}
      />
    </label>
  );
}

function ReadOnlyField({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-[#2B2B2B]">
        {label}
      </span>
      {hint && <p className="mb-1 text-xs text-[#6B7280]">{hint}</p>}
      <div className="w-full rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 text-sm text-[#2B2B2B]">
        {value || "—"}
      </div>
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
  const [loaded, setLoaded] = useState(!reportId);
  const [notFound, setNotFound] = useState(!reportId);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);
  const [reportStatus, setReportStatus] = useState<ReportStatus>("draft");
  const [statusSaving, setStatusSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const supabaseEnabled = isSupabaseConfigured();

  useEffect(() => {
    if (!reportId) return;

    const id = reportId;

    let cancelled = false;

    async function loadReport() {
      try {
        const report = await getReportById(id);
        if (cancelled) return;

        if (!report || !isPreAnalysisReport(report)) {
          setNotFound(true);
          if (report && !isPreAnalysisReport(report)) {
            setSaveError(
              "This report type cannot be edited with the Pre-Analysis form.",
            );
          }
        } else {
          setData(report.data);
          setReportStatus(report.status);
        }
      } catch (error) {
        if (!cancelled) {
          setSaveError(
            error instanceof Error
              ? error.message
              : "Could not load report.",
          );
          setNotFound(true);
        }
      } finally {
        if (!cancelled) {
          setLoaded(true);
        }
      }
    }

    void loadReport();

    return () => {
      cancelled = true;
    };
  }, [reportId]);

  function updateField(field: keyof ReportData, value: string) {
    setData((prev) => ({
      ...prev,
      [field]: NUMERIC_FIELDS.includes(field)
        ? parseNumericInput(value)
        : CURRENCY_FIELDS.includes(field)
          ? parseNumericInput(value)
          : value,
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
        [field]:
          field === "valueBaht" ? parseNumericInput(value) : value,
      };
      return { ...prev, earthworkRows: rows };
    });
  }

  function addEarthworkRow() {
    setData((prev) => ({
      ...prev,
      earthworkRows: [
        ...prev.earthworkRows,
        {
          id: createRowId("ew"),
          boQ: "",
          itemName: "",
          valueBaht: 0,
          color: "",
        },
      ],
    }));
  }

  function deleteEarthworkRow(index: number) {
    setPendingDelete({
      kind: "earthwork",
      index,
      title: "Delete earthwork item",
      message: "Delete this earthwork item? This cannot be undone after saving.",
    });
  }

  function updateEarthworkColorMode(mode: EarthworkColorMode) {
    setData((prev) => ({ ...prev, earthworkColorMode: mode }));
  }

  function updateObservation(
    index: number,
    field: keyof EarthworkObservation,
    value: string,
  ) {
    setData((prev) => {
      const observations = [...prev.earthworkObservations];
      observations[index] = { ...observations[index], [field]: value };
      return { ...prev, earthworkObservations: observations };
    });
  }

  function addObservation() {
    setData((prev) => ({
      ...prev,
      earthworkObservations: [
        ...prev.earthworkObservations,
        { id: createRowId("obs"), title: "", body: "" },
      ],
    }));
  }

  function deleteObservation(index: number) {
    if (data.earthworkObservations.length <= 1) {
      return;
    }

    setPendingDelete({
      kind: "observation",
      index,
      title: "Delete observation",
      message: "Delete this observation? At least one observation must remain.",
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

  function addRiskCard() {
    if (data.riskCards.length >= MAX_RISK_CARDS) {
      return;
    }

    setData((prev) => ({
      ...prev,
      riskCards: [...prev.riskCards, { ...EMPTY_RISK_CARD, id: createRowId("risk") }],
    }));
  }

  function deleteRiskCard(index: number) {
    if (data.riskCards.length <= 1) {
      return;
    }

    setPendingDelete({
      kind: "risk",
      index,
      title: "Delete risk card",
      message: "Delete this risk card? At least one risk card must remain.",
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

  function updateComparisonFeature(
    index: number,
    field: keyof ComparisonFeature,
    value: string | boolean,
  ) {
    setData((prev) => {
      const rows = [...prev.comparisonFeatures];
      rows[index] = { ...rows[index], [field]: value };
      return { ...prev, comparisonFeatures: rows };
    });
  }

  function addComparisonFeature() {
    setData((prev) => ({
      ...prev,
      comparisonFeatures: [
        ...prev.comparisonFeatures,
        {
          id: crypto.randomUUID(),
          featureName: "",
          nila: true,
          competitor1: false,
          competitor2: false,
        },
      ],
    }));
  }

  function deleteComparisonFeature(index: number) {
    if (data.comparisonFeatures.length <= 1) {
      return;
    }

    setPendingDelete({
      kind: "comparison",
      index,
      title: "Delete feature row",
      message: "Delete this feature row? At least one row must remain.",
    });
  }

  function confirmPendingDelete() {
    if (!pendingDelete) return;
    const { kind, index } = pendingDelete;
    setData((prev) => {
      switch (kind) {
        case "earthwork":
          return {
            ...prev,
            earthworkRows: prev.earthworkRows.filter((_, i) => i !== index),
          };
        case "observation":
          return {
            ...prev,
            earthworkObservations: prev.earthworkObservations.filter(
              (_, i) => i !== index,
            ),
          };
        case "risk":
          return {
            ...prev,
            riskCards: prev.riskCards.filter((_, i) => i !== index),
          };
        case "comparison":
          return {
            ...prev,
            comparisonFeatures: prev.comparisonFeatures.filter(
              (_, i) => i !== index,
            ),
          };
      }
    });
    setPendingDelete(null);
  }

  async function handleSaveDraft() {
    if (!reportId || saving) return;
    setSaveError("");
    setDraftSaved(false);
    setSaving(true);

    try {
      const saved = await saveReportDraft(reportId, enrichReportData(data));
      if (!saved) {
        setSaveError(
          supabaseEnabled
            ? "Could not save draft. Check your connection and try again."
            : "Could not save report data. Images may be too large for browser storage.",
        );
        return;
      }
      setReportStatus("draft");
      setDraftSaved(true);
    } finally {
      setSaving(false);
    }
  }

  async function handlePreview() {
    if (!reportId || saving) return;
    setSaveError("");
    setDraftSaved(false);
    setSaving(true);

    try {
      const saved = await saveReportDraft(reportId, enrichReportData(data));
      if (!saved) {
        setSaveError(
          supabaseEnabled
            ? "Could not save report. Check your connection and try again."
            : "Could not save report data. Images may be too large for browser storage. Try removing some images or using smaller files.",
        );
        return;
      }
      setReportStatus("draft");
      router.push(`/reports/preview?id=${reportId}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleLifecycleStatusChange(status: ReportStatus) {
    if (!reportId || statusSaving || status === reportStatus) return;
    const previous = reportStatus;
    setReportStatus(status);
    setStatusSaving(true);
    setSaveError("");

    try {
      const ok = await updateReportStatus(reportId, status);
      if (!ok) {
        setReportStatus(previous);
        setSaveError("Could not update report status.");
      }
    } catch (error) {
      setReportStatus(previous);
      setSaveError(
        error instanceof Error ? error.message : "Could not update report status.",
      );
    } finally {
      setStatusSaving(false);
    }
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

  const mainEarthwork = getMainEarthworkFromRows(data.earthworkRows);

  return (
    <div className="min-h-screen bg-[#F3F4F6]">
      <AppConfirmDialog
        open={pendingDelete !== null}
        title={pendingDelete?.title ?? "Delete item"}
        message={pendingDelete?.message ?? ""}
        confirmLabel="Delete"
        danger
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmPendingDelete}
      />
      <header className="no-print border-b border-[#E5E7EB] bg-white px-6 py-4">
        <div className="mx-auto flex max-w-4xl flex-wrap items-start justify-between gap-4">
          <div>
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
          <label className="flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 text-xs font-bold text-[#4B5563]">
            Status
            <select
              value={reportStatus}
              onChange={(event) =>
                void handleLifecycleStatusChange(
                  event.target.value as ReportStatus,
                )
              }
              disabled={statusSaving}
              className="rounded-md border border-[#D1D5DB] bg-white px-2 py-1 text-xs font-bold text-[#1F2937] outline-none disabled:opacity-60"
            >
              {lifecycleStatusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-6 py-8">
        <FormSection
          title="Slide 1 — Cover / Project Information"
          description="Project details and cover map for the first slide."
          fullWidth
        >
          <div className="grid gap-4 sm:grid-cols-2">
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
            <FormTextarea
              label="Kilometer Range / ช่วงกิโลเมตร"
              hint='Example: กม.3+515.000 - กม.7+060.000 และ กม.16+000.000 - กม.28+400.000'
              value={data.kilometerRange}
              onChange={(v) => updateField("kilometerRange", v)}
              rows={2}
            />
            <FormField
              label="Total Distance (km)"
              value={data.totalDistanceKm}
              onChange={(v) => updateField("totalDistanceKm", v)}
              type="text"
            />
            <FormField
              label="Report Date"
              value={data.reportDate}
              onChange={(v) => updateField("reportDate", v)}
              type="date"
            />
          </div>
          <ImageUploadField
            label="Cover Map / Route Image"
            value={data.coverImageUrl}
            onChange={(url) =>
              setData((prev) => ({ ...prev, coverImageUrl: url }))
            }
            previewClassName="h-48 w-full max-w-md"
            objectFit="cover"
          />
          <p className="text-xs text-[#6B7280]">
            {supabaseEnabled
              ? "Images are uploaded to cloud storage when you save."
              : "Large images are stored in your browser and may slow down preview. For best results, use images under 1 MB."}
          </p>
        </FormSection>

        <FormSection
          title="Slide 2 — Project Value & Value Proposition"
          description="Financial metrics for the Value slide. Value proposition cards are calculated from these fields, earthwork items, and total distance."
        >
          <CurrencyField
            label="Total Project Value (฿)"
            value={data.totalProjectValue}
            onChange={(v) =>
              setData((prev) => ({ ...prev, totalProjectValue: v }))
            }
          />
          <CurrencyField
            label="Earthwork Value (฿)"
            value={data.earthworkValue}
            onChange={(v) => setData((prev) => ({ ...prev, earthworkValue: v }))}
          />
          <ReadOnlyField
            label="Main Earthwork Name"
            value={mainEarthwork.name}
            hint="Auto-calculated from the Earthwork Items table (largest value)."
          />
          <ReadOnlyField
            label="Main Earthwork Value (฿)"
            value={
              mainEarthwork.value > 0
                ? mainEarthwork.value.toLocaleString("en-US")
                : "—"
            }
            hint="Auto-calculated from the Earthwork Items table (largest value)."
          />
        </FormSection>

        <section className="rounded-xl border border-[#E5E7EB] bg-white p-6">
          <h2 className="text-lg font-bold text-[#0869D8]">
            Slide 3 — Earthwork Detail Analysis
          </h2>
          <p className="mt-1 mb-6 text-sm text-[#6B7280]">
            Earthwork table, chart colors, and observation cards for the
            Earthwork slide.
          </p>

          <h3 className="mb-1 text-sm font-bold text-[#2B2B2B]">
            Earthwork Items
          </h3>
          <p className="mb-4 text-sm text-[#6B7280]">
            Edit BoQ code, item name, and value for each row. Add or remove rows
            as needed. Main earthwork is auto-calculated from the largest value.
          </p>

          <div className="mb-4 flex flex-wrap items-center gap-4">
            <span className="text-sm font-medium text-[#2B2B2B]">
              Chart colors:
            </span>
            <label className="flex items-center gap-2 text-sm text-[#2B2B2B]">
              <input
                type="radio"
                name="earthworkColorMode"
                checked={data.earthworkColorMode === "auto"}
                onChange={() => updateEarthworkColorMode("auto")}
              />
              Auto-generate colors
            </label>
            <label className="flex items-center gap-2 text-sm text-[#2B2B2B]">
              <input
                type="radio"
                name="earthworkColorMode"
                checked={data.earthworkColorMode === "manual"}
                onChange={() => updateEarthworkColorMode("manual")}
              />
              Manual hex colors
            </label>
          </div>

          {data.earthworkRows.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-4 py-8 text-center text-sm text-[#6B7280]">
              No earthwork items yet. Click &quot;Add Item&quot; to create one.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6]">
                    <th className="px-3 py-2 font-semibold">BoQ</th>
                    <th className="px-3 py-2 font-semibold">Item Name</th>
                    <th className="px-3 py-2 font-semibold">Value (฿)</th>
                    {data.earthworkColorMode === "manual" && (
                      <th className="px-3 py-2 font-semibold">Color</th>
                    )}
                    <th className="px-3 py-2 font-semibold" />
                  </tr>
                </thead>
                <tbody>
                  {data.earthworkRows.map((row, i) => (
                    <tr
                      key={row.id}
                      className="border-b border-[#F3F4F6]"
                    >
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={row.boQ}
                          onChange={(e) =>
                            updateEarthworkRow(i, "boQ", e.target.value)
                          }
                          className="w-20 rounded-lg border border-[#E5E7EB] px-2 py-1.5 text-sm"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={row.itemName}
                          onChange={(e) =>
                            updateEarthworkRow(i, "itemName", e.target.value)
                          }
                          className="w-full min-w-[180px] rounded-lg border border-[#E5E7EB] px-2 py-1.5 text-sm"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={formatNumericInput(row.valueBaht)}
                          onChange={(e) =>
                            updateEarthworkRow(i, "valueBaht", e.target.value)
                          }
                          className="w-36 rounded-lg border border-[#E5E7EB] px-2 py-1.5 text-sm"
                        />
                      </td>
                      {data.earthworkColorMode === "manual" && (
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            value={row.color ?? ""}
                            placeholder="#A1734C"
                            onChange={(e) =>
                              updateEarthworkRow(i, "color", e.target.value)
                            }
                            className="w-28 rounded-lg border border-[#E5E7EB] px-2 py-1.5 text-sm"
                          />
                        </td>
                      )}
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => deleteEarthworkRow(i)}
                          className="rounded-lg border border-[#EF4B4D]/30 px-3 py-1.5 text-xs font-semibold text-[#EF4B4D] hover:bg-[#EF4B4D]/10"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <button
            type="button"
            onClick={addEarthworkRow}
            className="mt-4 rounded-lg border border-[#0869D8]/30 px-4 py-2 text-sm font-semibold text-[#0869D8] hover:bg-[#0869D8]/10"
          >
            Add Item
          </button>

          <div className="mt-8 border-t border-[#E5E7EB] pt-8">
            <h3 className="mb-1 text-sm font-bold text-[#2B2B2B]">
              Earthwork Observations
            </h3>
            <p className="mb-4 text-sm text-[#6B7280]">
              Observation cards on the Earthwork slide. At least one observation
              is required.
            </p>
            <div className="space-y-4">
              {data.earthworkObservations.map((observation, i) => (
                <div
                  key={observation.id}
                  className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4"
                >
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h4 className="text-sm font-bold text-[#EF4B4D]">
                      Observation {i + 1}
                    </h4>
                    <button
                      type="button"
                      onClick={() => deleteObservation(i)}
                      disabled={data.earthworkObservations.length <= 1}
                      className="rounded-lg border border-[#EF4B4D]/30 px-3 py-1.5 text-xs font-semibold text-[#EF4B4D] hover:bg-[#EF4B4D]/10 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Delete
                    </button>
                  </div>
                  {data.earthworkObservations.length <= 1 && (
                    <p className="mb-3 text-xs text-[#6B7280]">
                      At least one observation is required.
                    </p>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      label="Title"
                      value={observation.title}
                      onChange={(v) => updateObservation(i, "title", v)}
                    />
                    <FormTextarea
                      label="Body"
                      value={observation.body}
                      onChange={(v) => updateObservation(i, "body", v)}
                      rows={3}
                    />
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addObservation}
              className="mt-4 rounded-lg border border-[#0869D8]/30 px-4 py-2 text-sm font-semibold text-[#0869D8] hover:bg-[#0869D8]/10"
            >
              Add Observation
            </button>
          </div>
        </section>

        <FormSection
          title="Slide 4 — Risk Analysis"
          description="Add 1 to 4 risk cards for the Risk slide. Use a new line in Problem for bullet points."
          fullWidth
        >
          {data.riskCards.map((card, i) => (
            <div
              key={card.id}
              className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4"
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-[#EF4B4D]">
                  Risk Card {i + 1}
                </h3>
                <button
                  type="button"
                  onClick={() => deleteRiskCard(i)}
                  disabled={data.riskCards.length <= 1}
                  className="rounded-lg border border-[#EF4B4D]/30 px-3 py-1.5 text-xs font-semibold text-[#EF4B4D] hover:bg-[#EF4B4D]/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Delete
                </button>
              </div>
              {data.riskCards.length <= 1 && (
                <p className="mb-3 text-xs text-[#6B7280]">
                  At least one risk card is required.
                </p>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Title"
                  value={card.title}
                  onChange={(v) => updateRiskCard(i, "title", v)}
                />
                <FormField
                  label="Impact Line 1"
                  value={card.impactLine1}
                  onChange={(v) => updateRiskCard(i, "impactLine1", v)}
                />
                <FormField
                  label="Impact Highlight"
                  value={card.impactHighlight || card.impact || ""}
                  onChange={(v) =>
                    setData((prev) => {
                      const cards = [...prev.riskCards];
                      cards[i] = {
                        ...cards[i],
                        impactHighlight: v,
                        impact: v,
                      };
                      return { ...prev, riskCards: cards };
                    })
                  }
                />
                <FormField
                  label="Impact Line 3"
                  value={card.impactLine3}
                  onChange={(v) => updateRiskCard(i, "impactLine3", v)}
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
          {data.riskCards.length >= MAX_RISK_CARDS && (
            <p className="text-xs text-[#6B7280]">
              Maximum of {MAX_RISK_CARDS} risk cards reached.
            </p>
          )}
          <button
            type="button"
            onClick={addRiskCard}
            disabled={data.riskCards.length >= MAX_RISK_CARDS}
            className="rounded-lg border border-[#0869D8]/30 px-4 py-2 text-sm font-semibold text-[#0869D8] hover:bg-[#0869D8]/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Add Risk Card
          </button>
        </FormSection>

        <FormSection
          title="Slide 5 — Deliverables"
          description="Included deliverables and optional add-ons for the Deliverables slide."
          fullWidth
        >
          <div>
            <h3 className="mb-1 text-sm font-bold text-[#0869D8]">
              Included Deliverables
            </h3>
            <p className="mb-4 text-sm text-[#6B7280]">
              Items included in the standard package.
            </p>
            <div className="space-y-4">
              {data.includedDeliverables.map((item, i) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4"
                >
                  <h4 className="mb-3 text-sm font-bold text-[#0869D8]">
                    Included Item {i + 1}
                  </h4>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      label="Title"
                      value={item.title}
                      onChange={(v) =>
                        updateDeliverable("includedDeliverables", i, "title", v)
                      }
                    />
                    <FormTextarea
                      label="Description"
                      value={item.description}
                      onChange={(v) =>
                        updateDeliverable(
                          "includedDeliverables",
                          i,
                          "description",
                          v,
                        )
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
            </div>
          </div>

          <div className="border-t border-[#E5E7EB] pt-8">
            <h3 className="mb-1 text-sm font-bold text-[#008542]">
              Optional Add-ons
            </h3>
            <p className="mb-4 text-sm text-[#6B7280]">
              Free optional items shown on the right side of the Deliverables
              slide.
            </p>
            <div className="space-y-4">
              {data.optionalAddOns.map((item, i) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4"
                >
                  <h4 className="mb-3 text-sm font-bold text-[#008542]">
                    Optional Item {i + 1}
                  </h4>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      label="Title"
                      value={item.title}
                      onChange={(v) =>
                        updateDeliverable("optionalAddOns", i, "title", v)
                      }
                    />
                    <FormTextarea
                      label="Description"
                      value={item.description}
                      onChange={(v) =>
                        updateDeliverable(
                          "optionalAddOns",
                          i,
                          "description",
                          v,
                        )
                      }
                      rows={2}
                    />
                    <ImageUploadField
                      label="Preview Image (optional)"
                      value={item.previewImageUrl}
                      onChange={(url) =>
                        updateDeliverable(
                          "optionalAddOns",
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
            </div>
          </div>
        </FormSection>

        <FormSection
          title="Slide 6 — Competitor / Feature Comparison"
          description="Per-km pricing and feature comparison table for Slide 6."
          fullWidth
        >
          <div>
            <h3 className="mb-1 text-sm font-bold text-[#2B2B2B]">Pricing</h3>
            <p className="mb-4 text-sm text-[#6B7280]">
              Price per km values drive the pricing cards on the comparison
              slide.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <CurrencyField
                label="NILA Price per Km (฿)"
                value={data.nilaPricePerKm}
                onChange={(v) =>
                  setData((prev) => ({ ...prev, nilaPricePerKm: v }))
                }
              />
              <CurrencyField
                label="Competitor #1 Price per Km (฿)"
                value={data.competitor1PricePerKm}
                onChange={(v) =>
                  setData((prev) => ({ ...prev, competitor1PricePerKm: v }))
                }
              />
              <CurrencyField
                label="Competitor #2 Price per Km (฿)"
                value={data.competitor2PricePerKm}
                onChange={(v) =>
                  setData((prev) => ({ ...prev, competitor2PricePerKm: v }))
                }
              />
            </div>
          </div>

          <div className="border-t border-[#E5E7EB] pt-8">
            <h3 className="mb-1 text-sm font-bold text-[#2B2B2B]">
              Comparison Table
            </h3>
            <p className="mb-4 text-sm text-[#6B7280]">
              Toggle checkmarks for NILA and each competitor. Missing competitor
              checkmarks show red cells on the slide.
            </p>
          <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="bg-[#F9FAFB] text-left text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                  <th className="px-3 py-2">Feature / Deliverable</th>
                  <th className="px-3 py-2 text-center">NILA</th>
                  <th className="px-3 py-2 text-center">Competitor #1</th>
                  <th className="px-3 py-2 text-center">Competitor #2</th>
                  <th className="px-3 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.comparisonFeatures.map((feature, i) => (
                  <tr key={feature.id} className="border-t border-[#E5E7EB]">
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={feature.featureName}
                        onChange={(e) =>
                          updateComparisonFeature(
                            i,
                            "featureName",
                            e.target.value,
                          )
                        }
                        className={inputClassName}
                        placeholder="Feature name"
                      />
                    </td>
                    <td className="px-3 py-2 text-center">
                      <label className="inline-flex cursor-pointer items-center justify-center">
                        <input
                          type="checkbox"
                          checked={feature.nila}
                          onChange={(e) =>
                            updateComparisonFeature(i, "nila", e.target.checked)
                          }
                          className="h-4 w-4 rounded border-[#D1D5DB] text-[#0869D8] focus:ring-[#0869D8]"
                        />
                      </label>
                    </td>
                    <td className="px-3 py-2 text-center">
                      <label className="inline-flex cursor-pointer items-center justify-center">
                        <input
                          type="checkbox"
                          checked={feature.competitor1}
                          onChange={(e) =>
                            updateComparisonFeature(
                              i,
                              "competitor1",
                              e.target.checked,
                            )
                          }
                          className="h-4 w-4 rounded border-[#D1D5DB] text-[#0869D8] focus:ring-[#0869D8]"
                        />
                      </label>
                    </td>
                    <td className="px-3 py-2 text-center">
                      <label className="inline-flex cursor-pointer items-center justify-center">
                        <input
                          type="checkbox"
                          checked={feature.competitor2}
                          onChange={(e) =>
                            updateComparisonFeature(
                              i,
                              "competitor2",
                              e.target.checked,
                            )
                          }
                          className="h-4 w-4 rounded border-[#D1D5DB] text-[#0869D8] focus:ring-[#0869D8]"
                        />
                      </label>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => deleteComparisonFeature(i)}
                        disabled={data.comparisonFeatures.length <= 1}
                        className="rounded-lg border border-[#EF4B4D]/30 px-3 py-1.5 text-xs font-semibold text-[#EF4B4D] hover:bg-[#EF4B4D]/10 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.comparisonFeatures.length <= 1 && (
            <p className="mt-3 text-xs text-[#6B7280]">
              At least one feature row is required.
            </p>
          )}
          <button
            type="button"
            onClick={addComparisonFeature}
            className="mt-4 rounded-lg border border-[#0869D8]/30 px-4 py-2 text-sm font-semibold text-[#0869D8] hover:bg-[#0869D8]/10"
          >
            Add Feature Row
          </button>
          </div>
        </FormSection>

        {saveError && (
          <div className="rounded-lg border border-[#EF4B4D]/30 bg-[#EF4B4D]/10 px-4 py-3 text-sm text-[#EF4B4D]">
            {saveError}
          </div>
        )}

        {draftSaved && (
          <div className="rounded-lg border border-[#008542]/30 bg-[#008542]/10 px-4 py-3 text-sm text-[#008542]">
            Draft saved.
          </div>
        )}

        <div className="no-print flex flex-wrap gap-4 pb-10">
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={saving}
            className="rounded-xl border border-[#0869D8]/30 bg-white px-8 py-3 text-sm font-semibold text-[#0869D8] transition-colors hover:bg-[#0869D8]/10 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save Draft"}
          </button>
          <button
            type="button"
            onClick={handlePreview}
            disabled={saving}
            className="rounded-xl bg-[#0869D8] px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0557B8] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving…" : "Preview Report"}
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
