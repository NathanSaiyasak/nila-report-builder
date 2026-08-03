"use client";

import { useState, type ReactNode } from "react";
import { FullCutFillSelectField } from "@/components/full-cut-fill/FullCutFillSelect";
import {
  autoMapColumns,
  buildStationPointsFromRows,
  parseCsvText,
  STATION_CSV_COLUMNS,
  type StationCsvColumnKey,
} from "@/lib/full-cut-fill/csv-import";
import {
  createBlankFullCutFillCanvas,
  deriveFullCutFillComputedFacts,
  createGeneratedFullCutFillReport,
} from "@/lib/full-cut-fill/automation";
import {
  createFullCutFillId,
  createEmptyStationPoint,
  createEmptySurveySegment,
  createSuggestedSourceDatasets,
} from "@/lib/full-cut-fill/defaults";
import {
  optionalNumberToInputValue,
  parseOptionalNumberInput,
} from "@/lib/full-cut-fill/format";
import {
  ACCEPTED_IMAGE_EXTENSIONS,
  readImageAsDataUrl,
} from "@/lib/image-upload";
import { deriveStationSeriesCalculations } from "@/lib/full-cut-fill/station-calculations";
import type {
  FullCutFillReportData,
  FullCutFillSourceCategory,
  FullCutFillSourceDataset,
  FullCutFillSourceStatus,
  FullCutFillStationPoint,
  FullCutFillSurveySegment,
  FullCutFillVolumeMethodResult,
  NetVolumeClassification,
  TruckTripVolumeMethod,
} from "@/lib/full-cut-fill/types";

const inputClassName =
  "w-full rounded-[6px] border border-[#DDE5ED] bg-white px-3 py-2 text-[15px] leading-[1.4] text-[#26313D] shadow-[inset_0_1px_0_rgba(15,23,42,0.02)] focus:border-[#0869D8] focus:outline-none focus:ring-1 focus:ring-[#0869D8]";

const labelClassName =
  "mb-1.5 block text-[14px] font-semibold leading-[1.35] text-[#344150]";

const fieldGroupClassName =
  "rounded-[7px] border border-[#E7EDF3] bg-[#FBFCFE] p-4";

const fieldGroupTitleClassName =
  "text-[15px] font-bold leading-[1.3] text-[#243240]";

const compactButtonBaseClassName =
  "fcf-facts-compact-button inline-flex items-center justify-center whitespace-nowrap rounded-[5px]";

const derivedValueClassName =
  "rounded-[6px] border border-[#DDE5ED] bg-[#F8FAFC] px-3 py-2 text-[15px] leading-[1.4] text-[#475569]";

const NET_OPTIONS: { value: NetVolumeClassification; label: string }[] = [
  { value: "unspecified", label: "ยังไม่ระบุ" },
  { value: "cut", label: "ดินตัดสุทธิ" },
  { value: "fill", label: "ดินถมสุทธิ" },
  { value: "balanced", label: "สมดุล" },
];

const SOURCE_CATEGORY_OPTIONS: {
  value: FullCutFillSourceCategory;
  label: string;
}[] = [
  { value: "cad", label: "แบบแนวโครงการ / CAD" },
  { value: "station_data", label: "ตาราง Station / ปริมาณ" },
  { value: "orthomosaic", label: "ภาพถ่ายออร์โธ (Orthomosaic)" },
  { value: "elevation_surface", label: "DTM / DSM / DEM" },
  { value: "point_cloud", label: "กลุ่มจุดสามมิติ (Point Cloud)" },
  { value: "contour", label: "เส้นชั้นความสูง (Contour)" },
  { value: "gcp", label: "จุดควบคุมภาคพื้นดิน (GCP)" },
  { value: "gnss_report", label: "รายงาน GNSS / Base Station" },
  { value: "qa_report", label: "รายงานตรวจสอบคุณภาพ / Pix4D" },
  { value: "boq", label: "บัญชีปริมาณงาน (BOQ)" },
  { value: "media", label: "ภาพนิ่ง / วิดีโอ" },
  { value: "other", label: "อื่น ๆ" },
];

const SOURCE_STATUS_OPTIONS: {
  value: FullCutFillSourceStatus;
  label: string;
}[] = [
  { value: "expected", label: "รอรับไฟล์" },
  { value: "received", label: "ได้รับแล้ว" },
  { value: "imported", label: "นำเข้าระบบแล้ว" },
  { value: "reviewed", label: "ตรวจสอบแล้ว" },
];

type FactsIconName =
  | "project"
  | "folder"
  | "settings"
  | "route"
  | "calculator"
  | "shield"
  | "spark";

function FactsIcon({
  name,
  className = "h-5 w-5",
}: {
  name: FactsIconName;
  className?: string;
}) {
  const paths: Record<FactsIconName, ReactNode> = {
    project: (
      <>
        <path d="M4 20V7l8-4 8 4v13" />
        <path d="M8 20v-8h8v8M3 20h18" />
      </>
    ),
    folder: (
      <path d="M3 7h7l2 2h9v10H3zM3 7V5h7l2 2" />
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.4 1A8 8 0 0 0 15 6.2L14.7 4h-4.1l-.3 2.2a8 8 0 0 0-1.5.9l-2.4-1-2 3.4 2 1.5a7 7 0 0 0 0 2l-2 1.5 2 3.4 2.4-1a8 8 0 0 0 1.5.9l.3 2.2h4.1l.3-2.2a8 8 0 0 0 1.5-.9l2.4 1 2-3.4-2-1.5a7 7 0 0 0 .1-1z" />
      </>
    ),
    route: (
      <>
        <circle cx="6" cy="18" r="2" />
        <circle cx="18" cy="6" r="2" />
        <path d="M7.5 16.5c1.5-1.5 1-3.5 3-4.5s4 .5 5.5-1.5" />
      </>
    ),
    calculator: (
      <>
        <rect x="5" y="3" width="14" height="18" rx="1" />
        <path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2" />
      </>
    ),
    shield: (
      <>
        <path d="M12 3l7 3v5c0 4.5-2.8 8-7 10-4.2-2-7-5.5-7-10V6z" />
        <path d="m9 12 2 2 4-5" />
      </>
    ),
    spark: (
      <>
        <path d="m12 3 1.4 4.1L17.5 8l-4.1 1.4L12 13.5l-1.4-4.1L6.5 8l4.1-.9z" />
        <path d="m18 15 .8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z" />
      </>
    ),
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {paths[name]}
    </svg>
  );
}

function FactsSectionHeading({
  step,
  icon,
  eyebrow,
  title,
  description,
}: {
  step: number;
  icon: FactsIconName;
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-4">
      <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-[7px] bg-[#EEF6FC] text-[#17639A]">
        <FactsIcon name={icon} className="h-5 w-5" />
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#174E80] px-1 text-[10px] font-bold text-white">
          {step}
        </span>
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-normal text-[#17639A]">
          ขั้นที่ {step} · {eyebrow}
        </p>
        <h2 className="mt-1 text-[20px] font-bold leading-[1.25] text-[#202B35]">{title}</h2>
        <p className="mt-1.5 max-w-3xl text-[15px] font-normal leading-[1.5] text-[#66778A]">
          {description}
        </p>
      </div>
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className={labelClassName}>{label}</span>
      {hint && <p className="mb-1.5 text-[12px] leading-[1.4] text-[#788697]">{hint}</p>}
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClassName}
      />
    </label>
  );
}

function OptionalNumberField({
  label,
  value,
  onChange,
  unit,
  hint,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  unit?: string;
  hint?: string;
}) {
  const [text, setText] = useState(() => optionalNumberToInputValue(value));
  const [prevValue, setPrevValue] = useState(value);

  if (value !== prevValue) {
    setPrevValue(value);
    setText(optionalNumberToInputValue(value));
  }

  function commit(raw: string) {
    const parsed = parseOptionalNumberInput(raw);
    if (parsed.kind === "invalid") {
      setText(optionalNumberToInputValue(value));
      return;
    }
    onChange(parsed.value);
    setText(optionalNumberToInputValue(parsed.value));
  }

  return (
    <label className="block">
      <span className={labelClassName}>
        {label}
        {unit ? ` (${unit})` : ""}
      </span>
      {hint && <p className="mb-1.5 text-[12px] leading-[1.4] text-[#788697]">{hint}</p>}
      <input
        type="text"
        inputMode="decimal"
        value={text}
        onChange={(e) => {
          const next = e.target.value;
          setText(next);
          const parsed = parseOptionalNumberInput(next);
          if (parsed.kind === "empty" || parsed.kind === "valid") {
            onChange(parsed.value);
          }
        }}
        onBlur={() => commit(text)}
        className={inputClassName}
        placeholder="ยังไม่ระบุ"
      />
    </label>
  );
}

function formatDerivedNumber(value: number | null, unit?: string): string {
  const text = optionalNumberToInputValue(value) || "ยังไม่มีข้อมูล";
  return unit && value !== null ? `${text} ${unit}` : text;
}

function DerivedNumberField({
  label,
  value,
  unit,
  hint,
}: {
  label: string;
  value: number | null;
  unit?: string;
  hint?: string;
}) {
  return (
    <div>
      <span className={labelClassName}>{label}</span>
      {hint && <p className="mb-1.5 text-[12px] leading-[1.4] text-[#788697]">{hint}</p>}
      <div className={derivedValueClassName}>{formatDerivedNumber(value, unit)}</div>
    </div>
  );
}

function DerivedTextField({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div>
      <span className={labelClassName}>{label}</span>
      {hint && <p className="mb-1.5 text-[12px] leading-[1.4] text-[#788697]">{hint}</p>}
      <div className={derivedValueClassName}>{value || "ยังไม่มีข้อมูล"}</div>
    </div>
  );
}

function VolumeMethodFields({
  title,
  value,
  derived,
}: {
  title: string;
  value: FullCutFillVolumeMethodResult;
  derived: boolean;
}) {
  return (
    <div className="rounded-[7px] border border-[#E7EDF3] bg-[#FBFCFE] p-4">
      <h4 className={fieldGroupTitleClassName}>{title}</h4>
      <p className="mt-1.5 text-[13px] leading-[1.45] text-[#66778A]">
        {derived
          ? "ค่านี้คำนวณจาก CSV Station ตามวิธีที่เลือกไว้ จึงไม่ต้องกรอกซ้ำ"
          : "ยังไม่ใช่วิธีคำนวณหลัก หากต้องการใช้วิธีนี้ให้เปลี่ยนวิธีคำนวณในช่วงสำรวจก่อน"}
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <DerivedNumberField
          label="ปริมาณดินตัด"
          unit="m³"
          value={value.cutM3}
        />
        <DerivedNumberField
          label="ปริมาณดินถม"
          unit="m³"
          value={value.fillM3}
        />
        <DerivedNumberField
          label="ปริมาณสุทธิ"
          unit="m³"
          value={value.netM3}
        />
        <DerivedTextField
          label="ประเภทปริมาณสุทธิ"
          value={
            NET_OPTIONS.find((option) => option.value === value.netClassification)
              ?.label ?? "ยังไม่ระบุ"
          }
        />
      </div>
    </div>
  );
}

function stationToMeters(value: string): number | null {
  const match = value.trim().match(/^(\d+)\s*\+\s*(\d+(?:\.\d+)?)$/);
  if (!match) return null;
  return Number(match[1]) * 1000 + Number(match[2]);
}

function distanceKmFromStations(start: string, end: string): number | null {
  const startM = stationToMeters(start);
  const endM = stationToMeters(end);
  if (startM === null || endM === null) return null;
  return Math.round((Math.abs(endM - startM) / 1000) * 1000) / 1000;
}

const cellInputClassName =
  "w-full rounded-md border border-[#E5E7EB] px-2 py-1 text-sm text-[#2B2B2B] focus:border-[#0869D8] focus:outline-none focus:ring-1 focus:ring-[#0869D8]";

function StationTextCell({
  value,
  onChange,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
}) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={ariaLabel}
      className={cellInputClassName}
    />
  );
}

function StationNumberCell({
  value,
  onChange,
  ariaLabel,
  readOnly = false,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  ariaLabel: string;
  readOnly?: boolean;
}) {
  const [text, setText] = useState(() => optionalNumberToInputValue(value));
  const [prevValue, setPrevValue] = useState(value);

  if (value !== prevValue) {
    setPrevValue(value);
    setText(optionalNumberToInputValue(value));
  }

  function commit(raw: string) {
    const parsed = parseOptionalNumberInput(raw);
    if (parsed.kind === "invalid") {
      setText(optionalNumberToInputValue(value));
      return;
    }
    onChange(parsed.value);
    setText(optionalNumberToInputValue(parsed.value));
  }

  return (
    <input
      type="text"
      inputMode="decimal"
      value={text}
      readOnly={readOnly}
      onChange={(e) => {
        if (readOnly) return;
        const next = e.target.value;
        setText(next);
        const parsed = parseOptionalNumberInput(next);
        if (parsed.kind === "empty" || parsed.kind === "valid") {
          onChange(parsed.value);
        }
      }}
      onBlur={() => {
        if (!readOnly) commit(text);
      }}
      aria-label={ariaLabel}
      placeholder="—"
      className={
        readOnly
          ? `${cellInputClassName} bg-[#F8FAFC] text-[#5E6B78]`
          : cellInputClassName
      }
    />
  );
}

type StationSeriesChange = (
  next:
    | FullCutFillStationPoint[]
    | ((prev: FullCutFillStationPoint[]) => FullCutFillStationPoint[]),
) => void;

const COLUMN_SELECT_NONE = "__none__";

function StationCsvImportPanel({
  onImport,
  onCancel,
}: {
  onImport: (
    points: FullCutFillStationPoint[],
    replace: boolean,
    fileName: string,
  ) => void;
  onCancel: () => void;
}) {
  const [fileName, setFileName] = useState("");
  const [parseError, setParseError] = useState("");
  const [headerRow, setHeaderRow] = useState<string[] | null>(null);
  const [dataRows, setDataRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<
    Partial<Record<StationCsvColumnKey, number>>
  >({});
  const [replaceExisting, setReplaceExisting] = useState(false);

  async function handleFile(file: File) {
    setFileName(file.name);
    setParseError("");
    const text = await file.text();
    const rows = parseCsvText(text);
    if (rows.length === 0) {
      setParseError("ไม่พบแถวข้อมูลในไฟล์นี้");
      setHeaderRow(null);
      setDataRows([]);
      return;
    }
    const [header, ...rest] = rows;
    setHeaderRow(header);
    setDataRows(rest);
    setMapping(autoMapColumns(header));
  }

  const result =
    headerRow && dataRows.length > 0
      ? buildStationPointsFromRows(dataRows, mapping)
      : null;

  return (
    <div className="mt-4 rounded-[7px] border border-[#BFDBFE] bg-[#EFF6FF] p-4">
      <h5 className="flex items-center gap-2 text-[15px] font-bold leading-[1.3] text-[#243240]">
        <FactsIcon name="folder" className="h-4 w-4 text-[#17639A]" />
        นำเข้าข้อมูล Station จาก CSV
      </h5>
      <p className="mt-1.5 text-[13px] leading-[1.45] text-[#66778A]">
        แถวแรกต้องเป็นชื่อคอลัมน์ ระบบจะจับคู่คอลัมน์ให้อัตโนมัติ
        และสามารถแก้ไขการจับคู่ก่อนนำเข้าได้
      </p>

      {!headerRow ? (
        <label className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#D1D5DB] bg-white px-4 py-6 transition-colors hover:border-[#0869D8] hover:bg-[#F9FAFB]">
          <span className="text-[14px] font-bold text-[#0869D8]">
            เลือกไฟล์ CSV
          </span>
          <span className="mt-1 text-[12px] text-[#6B7280]">
            คลิกเพื่อเลือกไฟล์
          </span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void handleFile(file);
            }}
          />
        </label>
      ) : (
        <div className="mt-3 space-y-3">
          <p className="text-xs text-[#6B7280]">
            {fileName} — {dataRows.length} แถวข้อมูล
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            {STATION_CSV_COLUMNS.map((column) => (
              <label key={column.key} className="block">
                <span className={labelClassName}>{column.label}</span>
                <FullCutFillSelectField
                  value={mapping[column.key] ?? COLUMN_SELECT_NONE}
                  onChange={(e) => {
                    const value = e.target.value;
                    setMapping((prev) => ({
                      ...prev,
                      [column.key]:
                        value === COLUMN_SELECT_NONE ? undefined : Number(value),
                    }));
                  }}
                  className={inputClassName}
                >
                  <option value={COLUMN_SELECT_NONE}>ไม่จับคู่</option>
                  {headerRow.map((header, index) => (
                    <option key={index} value={index}>
                      {header || `คอลัมน์ ${index + 1}`}
                    </option>
                  ))}
                </FullCutFillSelectField>
              </label>
            ))}
          </div>

          {result && (
            <>
              <div className="overflow-x-auto rounded-lg border border-[#E5E7EB] bg-white">
                <table className="w-full min-w-[560px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] text-left text-xs font-medium text-[#6B7280]">
                      <th className="px-2 py-1">Station</th>
                      <th className="px-2 py-1">ดินตัดช่วง</th>
                      <th className="px-2 py-1">ดินถมช่วง</th>
                      <th className="px-2 py-1">ดินตัดสะสม</th>
                      <th className="px-2 py-1">ดินถมสะสม</th>
                      <th className="px-2 py-1">ปริมาณช่วง</th>
                      <th className="px-2 py-1">สุทธิสะสม</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.points.slice(0, 8).map((point) => (
                      <tr key={point.id} className="border-b border-[#F3F4F6] last:border-0">
                        <td className="px-2 py-1">{point.station}</td>
                        <td className="px-2 py-1">
                          {optionalNumberToInputValue(point.intervalCutM3) || "—"}
                        </td>
                        <td className="px-2 py-1">
                          {optionalNumberToInputValue(point.intervalFillM3) || "—"}
                        </td>
                        <td className="px-2 py-1">
                          {optionalNumberToInputValue(point.cumCutM3) || "—"}
                        </td>
                        <td className="px-2 py-1">
                          {optionalNumberToInputValue(point.cumFillM3) || "—"}
                        </td>
                        <td className="px-2 py-1">
                          {optionalNumberToInputValue(point.intervalVolumeM3) || "—"}
                        </td>
                        <td className="px-2 py-1">
                          {optionalNumberToInputValue(point.cumNetM3) || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {result.points.length > 8 && (
                  <p className="px-2 py-1.5 text-xs text-[#6B7280]">
                    และอีก {result.points.length - 8} แถว
                  </p>
                )}
              </div>

              {result.issues.length > 0 && (
                <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
                  <p className="font-semibold">
                    พบปัญหา {result.issues.length} รายการ:
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    {result.issues.slice(0, 6).map((issue, i) => (
                      <li key={i}>
                        แถว {issue.rowIndex + 1}: {issue.message}
                      </li>
                    ))}
                    {result.issues.length > 6 && (
                      <li>และอีก {result.issues.length - 6} รายการ</li>
                    )}
                  </ul>
                </div>
              )}

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={replaceExisting}
                  onChange={(e) => setReplaceExisting(e.target.checked)}
                  className="h-4 w-4 rounded border-[#D1D5DB] text-[#0869D8] focus:ring-[#0869D8]"
                />
                <span className="text-sm font-medium text-[#2B2B2B]">
                  แทนที่ข้อมูลเดิม แทนการเพิ่มต่อท้าย
                </span>
              </label>
            </>
          )}
        </div>
      )}

      {parseError && (
        <p className="mt-2 text-sm font-medium text-[#EF4B4D]">{parseError}</p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {result && result.points.length > 0 && (
          <button
            type="button"
            onClick={() => onImport(result.points, replaceExisting, fileName)}
            className={`${compactButtonBaseClassName} bg-[#0869D8] text-white hover:bg-[#0557B8]`}
          >
            นำเข้า {result.points.length} แถว
          </button>
        )}
        <button
          type="button"
          onClick={onCancel}
          className={`${compactButtonBaseClassName} border border-[#E5E7EB] bg-white text-[#2B2B2B] hover:bg-[#F3F4F6]`}
        >
          ยกเลิก
        </button>
      </div>
    </div>
  );
}

function StationSeriesEditor({
  segmentLabel,
  points,
  onChange,
  onCsvImport,
}: {
  segmentLabel: string;
  points: FullCutFillStationPoint[];
  onChange: StationSeriesChange;
  onCsvImport?: (
    imported: FullCutFillStationPoint[],
    replace: boolean,
    fileName: string,
  ) => void;
}) {
  const [showImport, setShowImport] = useState(false);

  // Functional updates so rapid clicks (e.g. double-clicking "Add station")
  // each apply against the latest array instead of a stale render's closure.
  function updatePoint(index: number, patch: Partial<FullCutFillStationPoint>) {
    const intervalChanged =
      patch.intervalCutM3 !== undefined || patch.intervalFillM3 !== undefined;
    onChange((prev) =>
      deriveStationSeriesCalculations(
        prev.map((p, i) => {
          const nextPoint = i === index ? { ...p, ...patch } : p;
          return intervalChanged && i >= index
            ? {
                ...nextPoint,
                cumCutM3: null,
                cumFillM3: null,
                intervalVolumeM3: null,
                cumNetM3: null,
              }
            : nextPoint;
        }),
      ).points,
    );
  }

  function addPoint() {
    onChange((prev) =>
      deriveStationSeriesCalculations([...prev, createEmptyStationPoint()])
        .points,
    );
  }

  function removePoint(index: number) {
    onChange((prev) =>
      deriveStationSeriesCalculations(prev.filter((_, i) => i !== index))
        .points,
    );
  }

  return (
    <div className="mt-4 border-t border-[#E5E7EB] pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h5 className="text-[15px] font-bold leading-[1.3] text-[#243240]">
            ตารางปริมาณตาม Station
          </h5>
          <p className="mt-1.5 text-[13px] leading-[1.45] text-[#66778A]">
            ข้อมูลดินตัด ดินถม และปริมาณสะสมของ{" "}
            {segmentLabel || "ช่วงสำรวจนี้"} ใช้สร้างตารางและกราฟในรายงาน
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowImport((v) => !v)}
            className={`${compactButtonBaseClassName} border border-[#0869D8] text-[#0869D8] hover:bg-[#EFF6FF]`}
          >
            {showImport ? "ปิดการนำเข้า" : "นำเข้า CSV"}
          </button>
          <button
            type="button"
            onClick={addPoint}
            className={`${compactButtonBaseClassName} border border-[#0869D8] text-[#0869D8] hover:bg-[#EFF6FF]`}
          >
            + เพิ่ม Station
          </button>
        </div>
      </div>

      {showImport && (
        <StationCsvImportPanel
          onCancel={() => setShowImport(false)}
          onImport={(imported, replace, fileName) => {
            if (onCsvImport) {
              onCsvImport(imported, replace, fileName);
            } else {
              onChange((prev) =>
                deriveStationSeriesCalculations(
                  replace ? imported : [...prev, ...imported],
                ).points,
              );
            }
            setShowImport(false);
          }}
        />
      )}

      {points.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-4 py-4 text-center text-sm text-[#6B7280]">
          ยังไม่มีข้อมูล Station
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs font-medium text-[#6B7280]">
                <th className="px-2 py-1">Station</th>
                <th className="px-2 py-1">ดินตัดช่วง (ลบ.ม.)</th>
                <th className="px-2 py-1">ดินถมช่วง (ลบ.ม.)</th>
                <th className="px-2 py-1">ดินตัดสะสม (ลบ.ม.)</th>
                <th className="px-2 py-1">ดินถมสะสม (ลบ.ม.)</th>
                <th className="px-2 py-1">ปริมาณช่วง (ลบ.ม.)</th>
                <th className="px-2 py-1">สุทธิสะสม (ลบ.ม.)</th>
                <th className="px-2 py-1" />
              </tr>
            </thead>
            <tbody>
              {deriveStationSeriesCalculations(points).points.map((point, index) => (
                <tr key={point.id}>
                  <td className="px-2 py-1">
                    <StationTextCell
                      value={point.station}
                      onChange={(station) => updatePoint(index, { station })}
                      ariaLabel={`Station ${index + 1}`}
                    />
                  </td>
                  <td className="px-2 py-1">
                    <StationNumberCell
                      value={point.intervalCutM3}
                      onChange={(intervalCutM3) =>
                        updatePoint(index, { intervalCutM3 })
                      }
                      ariaLabel={`ปริมาณดินตัดช่วง แถวที่ ${index + 1}`}
                    />
                  </td>
                  <td className="px-2 py-1">
                    <StationNumberCell
                      value={point.intervalFillM3}
                      onChange={(intervalFillM3) =>
                        updatePoint(index, { intervalFillM3 })
                      }
                      ariaLabel={`ปริมาณดินถมช่วง แถวที่ ${index + 1}`}
                    />
                  </td>
                  <td className="px-2 py-1">
                    <StationNumberCell
                      value={point.cumCutM3}
                      onChange={() => undefined}
                      ariaLabel={`ปริมาณดินตัดสะสม แถวที่ ${index + 1}`}
                      readOnly
                    />
                  </td>
                  <td className="px-2 py-1">
                    <StationNumberCell
                      value={point.cumFillM3}
                      onChange={() => undefined}
                      ariaLabel={`ปริมาณดินถมสะสม แถวที่ ${index + 1}`}
                      readOnly
                    />
                  </td>
                  <td className="px-2 py-1">
                    <StationNumberCell
                      value={point.intervalVolumeM3}
                      onChange={() => undefined}
                      ariaLabel={`ปริมาณประจำช่วง แถวที่ ${index + 1}`}
                      readOnly
                    />
                  </td>
                  <td className="px-2 py-1">
                    <StationNumberCell
                      value={point.cumNetM3}
                      onChange={() => undefined}
                      ariaLabel={`ปริมาณสุทธิสะสม แถวที่ ${index + 1}`}
                      readOnly
                    />
                  </td>
                  <td className="px-2 py-1">
                    <button
                      type="button"
                      onClick={() => removePoint(index)}
                      aria-label={`ลบข้อมูล Station แถวที่ ${index + 1}`}
                      className="text-xs font-semibold text-[#EF4B4D] hover:underline"
                    >
                      ลบ
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SegmentCard({
  segment,
  index,
  onChange,
  onRemove,
  onCsvImported,
}: {
  segment: FullCutFillSurveySegment;
  index: number;
  onChange: (
    next:
      | FullCutFillSurveySegment
      | ((prev: FullCutFillSurveySegment) => FullCutFillSurveySegment),
  ) => void;
  onRemove: () => void;
  onCsvImported: (fileName: string, rowCount: number) => void;
}) {
  const [isOpen, setIsOpen] = useState(index === 0);

  return (
    <details
      className="group overflow-hidden rounded-[7px] border border-[#DCE4EC] bg-white"
      open={isOpen}
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-[#F8FAFC] px-4 py-3.5">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center bg-[#EAF4EF] text-[#087443]">
            <FactsIcon name="route" className="h-4 w-4" />
          </span>
          <div>
            <h4 className="text-[15px] font-bold leading-[1.3] text-[#243240]">
              {segment.label.trim() || `ช่วงสำรวจ ${index + 1}`}
            </h4>
            <p className="mt-1 text-[12px] font-medium leading-[1.35] text-[#66778A]">
              {segment.startStation || "—"} ถึง {segment.endStation || "—"} ·{" "}
              {segment.stationSeries.length} Station
            </p>
          </div>
        </div>
        <span className="text-sm text-[#64748B] transition group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="bg-[#FBFCFE] p-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            const confirmed = window.confirm(
              `ต้องการลบ "${segment.label.trim() || `ช่วงสำรวจ ${index + 1}`}" หรือไม่`,
            );
            if (confirmed) onRemove();
          }}
          className={`${compactButtonBaseClassName} text-[#EF4B4D] hover:bg-[#FEF2F2]`}
        >
          ลบช่วงสำรวจ
        </button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <TextField
          label="ชื่อช่วงสำรวจ"
          value={segment.label}
          onChange={(label) => onChange({ ...segment, label })}
        />
        <OptionalNumberField
          label="ระยะทาง"
          unit="กม."
          value={segment.distanceKm}
          onChange={(distanceKm) => onChange({ ...segment, distanceKm })}
        />
        <TextField
          label="Station เริ่มต้น"
          value={segment.startStation}
          onChange={(startStation) => onChange({ ...segment, startStation })}
          hint="รูปแบบตัวอย่าง 3+515.000"
        />
        <TextField
          label="Station สิ้นสุด"
          value={segment.endStation}
          onChange={(endStation) => onChange({ ...segment, endStation })}
          hint="รูปแบบตัวอย่าง 5+200.000"
        />
        <OptionalNumberField
          label="ละติจูดเริ่มต้น"
          value={segment.startLatitude}
          onChange={(startLatitude) => onChange({ ...segment, startLatitude })}
        />
        <OptionalNumberField
          label="ลองจิจูดเริ่มต้น"
          value={segment.startLongitude}
          onChange={(startLongitude) =>
            onChange({ ...segment, startLongitude })
          }
        />
        <OptionalNumberField
          label="ละติจูดสิ้นสุด"
          value={segment.endLatitude}
          onChange={(endLatitude) => onChange({ ...segment, endLatitude })}
        />
        <OptionalNumberField
          label="ลองจิจูดสิ้นสุด"
          value={segment.endLongitude}
          onChange={(endLongitude) => onChange({ ...segment, endLongitude })}
        />
      </div>

      <StationSeriesEditor
        segmentLabel={segment.label.trim() || `ช่วงสำรวจ ${index + 1}`}
        points={segment.stationSeries}
        onCsvImport={(imported, replace, fileName) => {
          const stationSeries = deriveStationSeriesCalculations(
            replace ? imported : [...segment.stationSeries, ...imported],
          ).points;
          const firstStation = stationSeries[0]?.station.trim() ?? "";
          const lastStation = stationSeries.at(-1)?.station.trim() ?? "";
          const derivedDistance = distanceKmFromStations(
            firstStation,
            lastStation,
          );
          onChange((prev) => ({
            ...prev,
            stationSeries,
            startStation: firstStation || prev.startStation,
            endStation: lastStation || prev.endStation,
            distanceKm: derivedDistance ?? prev.distanceKm,
          }));
          onCsvImported(fileName, imported.length);
        }}
        onChange={(next) =>
          onChange((prev) => ({
            ...prev,
            stationSeries:
              typeof next === "function" ? next(prev.stationSeries) : next,
          }))
        }
      />
      </div>
    </details>
  );
}

function SourceDatasetRow({
  dataset,
  onChange,
  onRemove,
}: {
  dataset: FullCutFillSourceDataset;
  onChange: (next: FullCutFillSourceDataset) => void;
  onRemove: () => void;
}) {
  const statusLabel =
    SOURCE_STATUS_OPTIONS.find((option) => option.value === dataset.status)
      ?.label ?? "รอรับไฟล์";
  return (
    <details className="group overflow-hidden rounded-[7px] border border-[#DCE4EC] bg-white">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#EEF6FC] text-[#17639A]">
            <FactsIcon name="folder" className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold leading-[1.3] text-[#243240]">
              {dataset.label.trim() || "แหล่งข้อมูลที่ยังไม่ตั้งชื่อ"}
            </p>
            <p className="mt-1 truncate text-[12px] font-medium leading-[1.35] text-[#66778A]">
              {dataset.fileName.trim() || dataset.format || "ยังไม่ระบุไฟล์"}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span
            className={
              dataset.status === "reviewed"
                ? "bg-[#EAF7EF] px-2 py-1 text-[11px] font-bold text-[#087443]"
                : dataset.status === "imported"
                  ? "bg-[#EAF2FB] px-2 py-1 text-[11px] font-bold text-[#17639A]"
                  : "bg-[#F1F5F9] px-2 py-1 text-[11px] font-bold text-[#64748B]"
            }
          >
            {statusLabel}
          </span>
          <span className="text-sm text-[#64748B] transition group-open:rotate-180">
            ▾
          </span>
        </div>
      </summary>
      <div className="border-t border-[#E8EDF2] bg-[#FBFCFD] p-3">
      <div className="grid gap-3 md:grid-cols-[1.2fr_1.2fr_0.75fr_0.9fr_auto]">
        <label className="block">
          <span className={labelClassName}>ประเภทข้อมูล</span>
          <FullCutFillSelectField
            value={dataset.category}
            onChange={(event) =>
              onChange({
                ...dataset,
                category: event.target.value as FullCutFillSourceCategory,
              })
            }
            className={inputClassName}
          >
            {SOURCE_CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </FullCutFillSelectField>
        </label>
        <TextField
          label="ชื่อรายการ"
          value={dataset.label}
          onChange={(label) => onChange({ ...dataset, label })}
        />
        <TextField
          label="รูปแบบไฟล์"
          value={dataset.format}
          onChange={(format) => onChange({ ...dataset, format })}
        />
        <label className="block">
          <span className={labelClassName}>สถานะ</span>
          <FullCutFillSelectField
            value={dataset.status}
            onChange={(event) =>
              onChange({
                ...dataset,
                status: event.target.value as FullCutFillSourceStatus,
              })
            }
            className={inputClassName}
          >
            {SOURCE_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </FullCutFillSelectField>
        </label>
        <button
          type="button"
          onClick={onRemove}
          className={`${compactButtonBaseClassName} self-end text-[#C2414B] hover:bg-[#FEF2F2]`}
        >
          ลบ
        </button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <TextField
          label="ชื่อไฟล์ / เลขอ้างอิง"
          value={dataset.fileName}
          onChange={(fileName) => onChange({ ...dataset, fileName })}
          hint="เก็บชื่อแหล่งข้อมูลไว้เพื่อการตรวจสอบย้อนกลับ"
        />
        <TextField
          label="หมายเหตุการรับข้อมูล"
          value={dataset.note}
          onChange={(note) => onChange({ ...dataset, note })}
        />
      </div>
      </div>
    </details>
  );
}

export type FullCutFillDraftChange = (
  next:
    | FullCutFillReportData
    | ((prev: FullCutFillReportData) => FullCutFillReportData),
) => void;

interface FullCutFillFactsEditorProps {
  data: FullCutFillReportData;
  onChange: FullCutFillDraftChange;
}

/** Facts-only fields. Draft ownership and save live in FullCutFillReportEditor. */
export function FullCutFillFactsEditor({
  data,
  onChange,
}: FullCutFillFactsEditorProps) {
  const [automationMessage, setAutomationMessage] = useState("");
  const [automationDialogOpen, setAutomationDialogOpen] = useState(false);
  function updateProject<K extends keyof FullCutFillReportData["facts"]["project"]>(
    key: K,
    value: FullCutFillReportData["facts"]["project"][K],
  ) {
    onChange((prev) => ({
      ...prev,
      facts: {
        ...prev.facts,
        project: {
          ...prev.facts.project,
          [key]: value,
        },
      },
    }));
  }

  async function handleCoverImageFile(file: File | null) {
    if (!file) return;
    const dataUrl = await readImageAsDataUrl(file);
    if (!dataUrl) return;
    updateProject("coverImageUrl", dataUrl);
    updateProject("coverImageStoragePath", "");
  }

  function updateSurveySetup<
    K extends keyof FullCutFillReportData["facts"]["surveySetup"],
  >(
    key: K,
    value: FullCutFillReportData["facts"]["surveySetup"][K],
  ) {
    onChange((prev) => ({
      ...prev,
      facts: {
        ...prev.facts,
        surveySetup: { ...prev.facts.surveySetup, [key]: value },
      },
    }));
  }

  function updateQuality<
    K extends keyof FullCutFillReportData["facts"]["quality"],
  >(key: K, value: FullCutFillReportData["facts"]["quality"][K]) {
    onChange((prev) => ({
      ...prev,
      facts: {
        ...prev.facts,
        quality: { ...prev.facts.quality, [key]: value },
      },
    }));
  }

  function updateSourceDataset(
    index: number,
    dataset: FullCutFillSourceDataset,
  ) {
    onChange((prev) => ({
      ...prev,
      facts: {
        ...prev.facts,
        sourceDatasets: prev.facts.sourceDatasets.map((item, itemIndex) =>
          itemIndex === index ? dataset : item,
        ),
      },
    }));
  }

  function removeSourceDataset(index: number) {
    onChange((prev) => ({
      ...prev,
      facts: {
        ...prev.facts,
        sourceDatasets: prev.facts.sourceDatasets.filter(
          (_, itemIndex) => itemIndex !== index,
        ),
      },
    }));
  }

  function addSourceDataset() {
    onChange((prev) => ({
      ...prev,
      facts: {
        ...prev.facts,
        sourceDatasets: [
          ...prev.facts.sourceDatasets,
          {
            id: createFullCutFillId("src"),
            category: "other",
            label: "",
            fileName: "",
            format: "",
            status: "expected",
            note: "",
          },
        ],
      },
    }));
  }

  function addSuggestedSources() {
    onChange((prev) => {
      const existingCategories = new Set(
        prev.facts.sourceDatasets.map((item) => item.category),
      );
      const suggestions = createSuggestedSourceDatasets().filter(
        (item) => !existingCategories.has(item.category),
      );
      return {
        ...prev,
        facts: {
          ...prev.facts,
          sourceDatasets: [...prev.facts.sourceDatasets, ...suggestions],
        },
      };
    });
  }

  function upsertStationCsvSource(fileName: string, rowCount: number) {
    const normalizedFileName = fileName.trim() || "Station CSV";
    onChange((prev) => {
      const existingIndex = prev.facts.sourceDatasets.findIndex(
        (item) =>
          item.category === "station_data" &&
          (item.status === "imported" || item.fileName === normalizedFileName),
      );
      const nextDataset: FullCutFillSourceDataset = {
        id:
          existingIndex === -1
            ? createFullCutFillId("src")
            : prev.facts.sourceDatasets[existingIndex].id,
        category: "station_data",
        label: "ตาราง Station / ปริมาณจาก CSV",
        fileName: normalizedFileName,
        format: ".csv",
        status: "imported",
        note: `นำเข้าแล้ว ${rowCount} แถว`,
      };
      return {
        ...prev,
        facts: {
          ...prev.facts,
          sourceDatasets:
            existingIndex === -1
              ? [...prev.facts.sourceDatasets, nextDataset]
              : prev.facts.sourceDatasets.map((item, index) =>
                  index === existingIndex ? nextDataset : item,
                ),
        },
      };
    });
  }

  function updateSegment(
    index: number,
    next:
      | FullCutFillSurveySegment
      | ((prev: FullCutFillSurveySegment) => FullCutFillSurveySegment),
  ) {
    onChange((prev) => {
      const surveySegments = prev.facts.surveySegments.map((item, i) => {
        if (i !== index) return item;
        return typeof next === "function" ? next(item) : next;
      });
      return deriveFullCutFillComputedFacts({
        ...prev,
        facts: { ...prev.facts, surveySegments },
      });
    });
  }

  function addSegment() {
    onChange((prev) => ({
      ...prev,
      facts: {
        ...prev.facts,
        surveySegments: [
          ...prev.facts.surveySegments,
          createEmptySurveySegment(prev.facts.surveySegments.length),
        ],
      },
    }));
  }

  function removeSegment(index: number) {
    onChange((prev) => ({
      ...prev,
      facts: {
        ...prev.facts,
        surveySegments: prev.facts.surveySegments.filter((_, i) => i !== index),
      },
    }));
  }

  const {
    project,
    sourceDatasets,
    surveySetup,
    surveySegments,
    volumes,
    quality,
  } = data.facts;
  const computedData = deriveFullCutFillComputedFacts(data);
  const computedVolumes = computedData.facts.volumes;
  const computedBoqComparison = computedData.facts.boqComparison;
  const selectedVolumeKey =
    data.facts.stationCalculationMethod === "surface_to_surface"
      ? "surfaceToSurface"
      : "averageEndArea";
  const hasImportedStationCsv = sourceDatasets.some(
    (dataset) =>
      dataset.category === "station_data" &&
      (dataset.status === "imported" || dataset.status === "reviewed"),
  );
  const stationRowCount = surveySegments.reduce(
    (total, segment) => total + segment.stationSeries.length,
    0,
  );
  const navigationItems = [
    {
      href: "#facts-project",
      icon: "project" as const,
      step: 1,
      label: "ข้อมูลโครงการ",
      status: project.projectName.trim() ? "เริ่มกรอกแล้ว" : "ยังไม่เริ่ม",
    },
    {
      href: "#facts-sources",
      icon: "folder" as const,
      step: 2,
      label: "ไฟล์ต้นทาง",
      status: `${sourceDatasets.length} รายการ`,
    },
    {
      href: "#facts-setup",
      icon: "settings" as const,
      step: 3,
      label: "ตั้งค่าคำนวณ",
      status:
        surveySetup.existingSurface.trim() ||
        surveySetup.designSurface.trim()
          ? "เริ่มกรอกแล้ว"
          : "ยังไม่เริ่ม",
    },
    {
      href: "#facts-survey",
      icon: "route" as const,
      step: 4,
      label: "ช่วงและ Station",
      status: `${surveySegments.length} ช่วง · ${stationRowCount} Station`,
    },
    {
      href: "#facts-results",
      icon: "calculator" as const,
      step: 5,
      label: "ผลคำนวณ",
      status:
        volumes.averageEndArea.cutM3 !== null ||
        volumes.surfaceToSurface.cutM3 !== null
          ? "มีผลลัพธ์"
          : "รอข้อมูล",
    },
    {
      href: "#facts-quality",
      icon: "shield" as const,
      step: 6,
      label: "คุณภาพข้อมูล",
      status: quality.status === "not_checked" ? "ยังไม่ตรวจ" : "มีสถานะแล้ว",
    },
  ];
  const scrollToSection = (href: string) => {
    document.querySelector(href)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <div className="space-y-4">
      <section className="overflow-hidden rounded-[7px] border border-[#173B63] bg-[#153B63] p-5 text-white sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[7px] bg-white/10 text-[#9FD0F4]">
              <FactsIcon name="spark" className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-normal text-[#8FC2EC]">
                ขั้นตอนเตรียมข้อมูล
              </p>
              <h2 className="mt-1 text-[22px] font-bold leading-[1.25] text-white">
                ข้อมูลสำรวจสู่รายงาน
              </h2>
              <p className="mt-1.5 max-w-3xl text-[15px] leading-[1.5] text-[#D5E6F5]">
                ลงทะเบียนไฟล์ ตรวจสอบข้อมูลข้อเท็จจริง และให้ระบบสร้างผลลัพธ์เบื้องต้น
                ก่อนปรับเนื้อหาในตัวสร้างรายงาน
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAutomationDialogOpen(true)}
            className={`${compactButtonBaseClassName} gap-1.5 bg-white text-[#174E80] hover:bg-[#EEF7FF]`}
          >
            <FactsIcon name="spark" className="h-3.5 w-3.5" />
            ประมวลผลอัตโนมัติ
          </button>
        </div>
        {automationDialogOpen ? (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-[#0F172A]/55 px-4">
            <div className="w-full max-w-2xl rounded-[8px] bg-white p-5 text-[#26313D] shadow-xl">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-normal text-[#2A6BB5]">
                    สร้างเนื้อหารายงาน
                  </p>
                  <h3 className="mt-1 text-xl font-bold text-[#172033]">
                    เลือกวิธีเริ่มต้นบน Canvas
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-[#64748B]">
                    ระบบจะใช้ข้อมูลใน Facts tab เป็นแหล่งข้อมูลหลัก และจะไม่ใส่ข้อความสุ่มในช่องที่ต้องกรอกเอง
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAutomationDialogOpen(false)}
                  className="rounded-md px-2 py-1 text-sm font-bold text-[#64748B] hover:bg-[#F1F5F9]"
                  aria-label="Close automation options"
                >
                  ✕
                </button>
              </div>

              <div className="mt-5 grid gap-3 md:grid-cols-2">
              <button
                  type="button"
                  onClick={() => {
                    const next = createBlankFullCutFillCanvas(
                      deriveFullCutFillComputedFacts(data),
                    );
                    onChange(next);
                    setAutomationMessage(
                      "เริ่มจาก Canvas ว่างแล้ว โดยยังคงหัวข้อและคำอธิบายของแต่ละ Section ไว้",
                    );
                    setAutomationDialogOpen(false);
                  }}
                  className="rounded-[7px] border border-[#CBD5E1] bg-white p-4 text-left transition hover:border-[#2A6BB5] hover:bg-[#F8FBFF]"
                >
                  <span className="block text-base font-bold text-[#172033]">
                    Create report from scratch
                  </span>
                  <span className="mt-2 block text-sm leading-6 text-[#64748B]">
                    ล้างคอมโพเนนต์ทั้งหมดบน Canvas แต่เก็บ Section 01, 02, 03 และคำอธิบายเดิมไว้
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const result = createGeneratedFullCutFillReport(
                      deriveFullCutFillComputedFacts(data),
                    );
                    onChange(result.data);
                    setAutomationMessage(
                      `สร้างโครงรายงานและวางคอมโพเนนต์ให้แล้ว คำนวณข้อมูล Station ${result.summary.calculatedStationRows} แถว อัปเดตคอมโพเนนต์ ${result.summary.populatedComponents} รายการ และเชื่อมโยงช่วงสำรวจ ${result.summary.linkedComponents} รายการ`,
                    );
                    setAutomationDialogOpen(false);
                  }}
                  className="rounded-[7px] border border-[#1B4F8A] bg-[#0D2E52] p-4 text-left text-white transition hover:bg-[#153C6A]"
                >
                  <span className="block text-base font-bold">
                    Create report for me
                  </span>
                  <span className="mt-2 block text-sm leading-6 text-[#C7DBEF]">
                    วางคอมโพเนนต์ที่จำเป็น เช่น ตารางสรุป ปริมาณงาน กราฟ/รูปภาพ รายการส่งมอบ และตารางอนุมัติ พร้อมเติมข้อมูลที่คำนวณได้
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : null}
        {automationMessage ? (
          <p className="mt-3 rounded-lg bg-white/10 px-3 py-2 text-xs font-medium text-[#D7EDFF]">
            {automationMessage}
          </p>
        ) : null}
      </section>

      <nav
        aria-label="สารบัญข้อมูลโครงการ"
        className="grid overflow-hidden rounded-[7px] border border-[#DCE4EC] bg-white sm:grid-cols-3 lg:grid-cols-6"
      >
        {navigationItems.map(({ href, icon, step, label, status }) => (
          <button
            key={href}
            type="button"
            onClick={() => scrollToSection(href)}
            className="flex min-w-0 items-center gap-2 border-b border-r border-[#E8EDF2] px-3 py-2.5 text-left text-[#475569] hover:bg-[#F4F8FB] hover:text-[#174E80]"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EEF4FB] text-[10px] font-bold text-[#174E80]">
              {step}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-bold leading-[1.25]">{label}</span>
              <span className="mt-0.5 block truncate text-[10px] font-semibold leading-[1.2] text-[#8A99AA]">
                {status}
              </span>
            </span>
            <FactsIcon name={icon} className="ml-auto h-3.5 w-3.5 shrink-0 opacity-55" />
          </button>
        ))}
      </nav>

      <section
        id="facts-project"
        className="scroll-mt-28 rounded-[7px] border border-[#DCE4EC] bg-white p-5 sm:p-7"
      >
        <FactsSectionHeading
          step={1}
          icon="project"
          eyebrow="ข้อมูลเริ่มต้น"
          title="ข้อมูลรายงานและโครงการ"
          description="ข้อมูลประจำโครงการที่ใช้ซ้ำบนหน้าปก หัวกระดาษ และตารางสรุป"
        />
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className={fieldGroupClassName}>
            <h3 className={fieldGroupTitleClassName}>ข้อมูลรายงาน</h3>
            <div className="mt-3 space-y-3">
              <TextField
                label="ID รายงาน"
                value={project.reportTitle}
                onChange={(v) => updateProject("reportTitle", v)}
              />
              <TextField
                label="ชื่อโครงการ"
                value={project.projectName}
                onChange={(v) => updateProject("projectName", v)}
              />
              <label className="block">
                <span className={labelClassName}>ภาพหน้าปก</span>
                <input
                  type="file"
                  accept={ACCEPTED_IMAGE_EXTENSIONS}
                  className="sr-only"
                  onChange={(event) => {
                    void handleCoverImageFile(event.target.files?.[0] ?? null);
                    event.target.value = "";
                  }}
                />
                <span className="flex min-h-[112px] cursor-pointer items-center justify-center overflow-hidden rounded-[7px] border border-dashed border-[#C9D4E2] bg-white text-center text-[13px] font-bold text-[#17639A]">
                  {project.coverImageUrl.trim() ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={project.coverImageUrl}
                      alt="Cover preview"
                      className="h-[112px] w-full object-cover grayscale"
                    />
                  ) : (
                    "Choose cover image (PNG, JPG, WebP)"
                  )}
                </span>
              </label>
            </div>
          </div>

          <div className={fieldGroupClassName}>
            <h3 className={fieldGroupTitleClassName}>คู่สัญญาและผู้จัดทำ</h3>
            <div className="mt-3 space-y-3">
              <TextField
                label="ลูกค้า / เจ้าของโครงการ"
                value={project.clientName}
                onChange={(v) => updateProject("clientName", v)}
              />
              <TextField
                label="จัดทำโดย / บริษัท"
                value={project.preparedBy}
                onChange={(v) => updateProject("preparedBy", v)}
              />
            </div>
          </div>

          <div className={fieldGroupClassName}>
            <h3 className={fieldGroupTitleClassName}>ที่ตั้งและแนวเส้นทาง</h3>
            <div className="mt-3 space-y-3">
              <TextField
                label="จังหวัด"
                value={project.province}
                onChange={(v) => updateProject("province", v)}
              />
              <TextField
                label="หมายเลขทางหลวง / สายทาง"
                value={project.highwayNumber}
                onChange={(v) => updateProject("highwayNumber", v)}
              />
              <label className="block">
                <span className={labelClassName}>
                  รายละเอียดแนวเส้นทาง / ตำแหน่ง
                </span>
                <textarea
                  value={project.routeName}
                  onChange={(e) => updateProject("routeName", e.target.value)}
                  rows={2}
                  className={inputClassName}
                />
              </label>
              <OptionalNumberField
                label="ระยะทางสำรวจรวม"
                unit="กม."
                value={project.totalDistanceKm}
                onChange={(v) => updateProject("totalDistanceKm", v)}
                hint="ใช้เป็นค่า override เท่านั้น หากเว้นว่าง ระบบจะใช้ระยะทางจากช่วงสำรวจหรือ Station ที่นำเข้าได้"
              />
            </div>
          </div>

          <div className={fieldGroupClassName}>
            <h3 className={fieldGroupTitleClassName}>ข้อจำกัดและหมายเหตุ</h3>
            <div className="mt-3 space-y-3">
              <TextField
                label="ข้อจำกัดการบิน / เขตห้ามบิน"
                value={project.flightRestriction}
                onChange={(v) => updateProject("flightRestriction", v)}
                hint="ระบุข้อเท็จจริงของพื้นที่ ส่วนข้อเสนอแนะให้เขียนในตัวสร้างรายงาน"
              />
              <label className="block">
                <span className={labelClassName}>
                  หมายเหตุข้อเท็จจริงของโครงการ
                </span>
                <textarea
                  value={project.projectNotes}
                  onChange={(event) =>
                    updateProject("projectNotes", event.target.value)
                  }
                  rows={2}
                  className={inputClassName}
                  placeholder="กรอกเฉพาะข้อมูลที่ยืนยันแล้ว การวิเคราะห์ให้อยู่ในตัวสร้างรายงาน"
                />
              </label>
            </div>
          </div>
        </div>
      </section>

      <section
        id="facts-sources"
        className="scroll-mt-28 rounded-[7px] border border-[#DCE4EC] bg-white p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <FactsSectionHeading
            step={2}
            icon="folder"
            eyebrow="รับข้อมูลดิบ"
            title="ทะเบียนไฟล์ต้นทาง"
            description="ติดตามไฟล์ที่ได้รับจากทีมภาคสนาม สามารถนำเข้า CSV ในช่วงสำรวจ ส่วน DWG, TIF, LAS/LAZ และ PDF เก็บชื่ออ้างอิงไว้เพื่อตรวจสอบย้อนกลับ"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => scrollToSection("#facts-survey")}
              className={`${compactButtonBaseClassName} border border-[#DCE4EC] bg-[#F8FAFC] text-[#475569] hover:border-[#7FB5DF] hover:text-[#174E80]`}
            >
              นำเข้า CSV Station
            </button>
            <button
              type="button"
              onClick={addSuggestedSources}
              className={`${compactButtonBaseClassName} border border-[#174E80] text-[#174E80] hover:bg-[#EEF7FF]`}
            >
              เพิ่มรายการไฟล์มาตรฐาน
            </button>
            <button
              type="button"
              onClick={addSourceDataset}
              className={`${compactButtonBaseClassName} bg-[#174E80] text-white hover:bg-[#113B61]`}
            >
              + เพิ่มแหล่งข้อมูล
            </button>
          </div>
        </div>
        {!hasImportedStationCsv ? (
          <div className="mt-4 rounded-[7px] border border-[#F8D29B] bg-[#FFF8EC] px-4 py-3 text-[13px] font-semibold leading-[1.45] text-[#9A5B00]">
            ต้องนำเข้าไฟล์ CSV ของ Station ก่อน ระบบจึงจะคำนวณปริมาณและสร้างรายงานพร้อมตรวจได้
          </div>
        ) : null}
        <div className="mt-4 space-y-3">
          {sourceDatasets.length === 0 ? (
            <div className="rounded-[7px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-6 text-center">
              <p className="text-sm font-medium text-[#475569]">
                ยังไม่มีรายการไฟล์ต้นทาง
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                เริ่มต้นด้วยรายการไฟล์มาตรฐานจากรูปแบบรายงาน Cut & Fill
              </p>
            </div>
          ) : (
            sourceDatasets.map((dataset, index) => (
              <SourceDatasetRow
                key={dataset.id}
                dataset={dataset}
                onChange={(next) => updateSourceDataset(index, next)}
                onRemove={() => removeSourceDataset(index)}
              />
            ))
          )}
        </div>
      </section>

      <section
        id="facts-setup"
        className="scroll-mt-28 rounded-[7px] border border-[#DCE4EC] bg-white p-5 sm:p-7"
      >
        <FactsSectionHeading
          step={3}
          icon="settings"
          eyebrow="ยืนยันก่อนคำนวณ"
          title="ตั้งค่าการสำรวจและการคำนวณ"
          description="ข้อมูลพื้นผิว โปรแกรม ระบบพิกัด และระยะหน้าตัดที่ใช้เป็นหลักเกณฑ์การคำนวณ"
        />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <TextField
            label="พื้นผิวภูมิประเทศเดิม"
            value={surveySetup.existingSurface}
            onChange={(value) =>
              updateSurveySetup("existingSurface", value)
            }
          />
          <TextField
            label="พื้นผิวออกแบบ / พื้นผิวอ้างอิง"
            value={surveySetup.designSurface}
            onChange={(value) => updateSurveySetup("designSurface", value)}
          />
          <TextField
            label="โปรแกรมที่ใช้ประมวลผล"
            value={surveySetup.processingSoftware}
            onChange={(value) =>
              updateSurveySetup("processingSoftware", value)
            }
          />
          <OptionalNumberField
            label="ระยะหน้าตัดสำหรับ AEA"
            unit="เมตร"
            value={surveySetup.crossSectionIntervalM}
            onChange={(value) =>
              updateSurveySetup("crossSectionIntervalM", value)
            }
          />
          <TextField
            label="ระบบพิกัดอ้างอิง"
            value={surveySetup.coordinateReferenceSystem}
            onChange={(value) =>
              updateSurveySetup("coordinateReferenceSystem", value)
            }
            hint="ตัวอย่าง UTM Zone หรือรหัส EPSG"
          />
          <TextField
            label="หมุดระดับ / Vertical datum"
            value={surveySetup.verticalDatum}
            onChange={(value) => updateSurveySetup("verticalDatum", value)}
          />
          <TextField
            label="หน่วยปริมาตร"
            value={surveySetup.volumeUnit}
            onChange={(value) => updateSurveySetup("volumeUnit", value)}
          />
        </div>
        <div className="mt-8 border-t border-[#E6EDF4] pt-6">
          <h3 className="text-[16px] font-bold text-[#253041]">
            ข้อมูลอ้างอิงปริมาตรและการบรรทุก
          </h3>
          <p className="mt-1 text-[13px] leading-relaxed text-[#72829A]">
            ใช้เติมข้อมูลใน Calculation methodology เวอร์ชัน Reference volume and haul assumptions
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <TextField
              label="ปริมาณงานดินอ้างอิง"
              value={surveySetup.referenceVolumeMethod}
              onChange={(value) =>
                updateSurveySetup("referenceVolumeMethod", value)
              }
            />
            <TextField
              label="ประเภทวัสดุ"
              value={surveySetup.materialType}
              onChange={(value) => updateSurveySetup("materialType", value)}
            />
            <TextField
              label="ประเภทรถบรรทุก"
              value={surveySetup.truckType}
              onChange={(value) => updateSurveySetup("truckType", value)}
            />
            <TextField
              label="ความจุ"
              value={surveySetup.truckCapacity}
              onChange={(value) => updateSurveySetup("truckCapacity", value)}
            />
            <TextField
              label="ประสิทธิภาพการบรรทุก"
              value={surveySetup.truckEfficiency}
              onChange={(value) => updateSurveySetup("truckEfficiency", value)}
            />
            <TextField
              label="ปริมาตรบรรทุกที่ใช้คำนวณ"
              value={surveySetup.calculationTruckVolume}
              onChange={(value) =>
                updateSurveySetup("calculationTruckVolume", value)
              }
            />
          </div>
        </div>
      </section>

      <section
        id="facts-survey"
        className="scroll-mt-28 rounded-[7px] border border-[#DCE4EC] bg-white p-5 sm:p-7"
      >
        <FactsSectionHeading
          step={4}
          icon="route"
          eyebrow="ขอบเขตงานภาคสนาม"
          title="ช่วงและข้อมูลการสำรวจ"
          description="กำหนดวันที่ ช่วง Station พิกัด และข้อมูลปริมาณรายช่วง โดยเปิดเฉพาะช่วงที่ต้องการแก้ไข"
        />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <TextField
            label="วันที่สำรวจ"
            value={project.surveyDate}
            onChange={(v) => updateProject("surveyDate", v)}
            hint="วันที่เดียวหรือข้อความสั้น"
          />
          <TextField
            label="ช่วงวันที่สำรวจ"
            value={project.surveyDateRange}
            onChange={(v) => updateProject("surveyDateRange", v)}
            hint="ไม่บังคับ"
          />
        </div>
        <div className="mt-6 border-t border-[#E8EDF2] pt-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <label className="block w-full max-w-sm">
              <span className={labelClassName}>
                วิธีคำนวณอัตโนมัติจากข้อมูล Station
              </span>
              <FullCutFillSelectField
                value={data.facts.stationCalculationMethod}
                onChange={(event) =>
                  onChange((prev) =>
                    deriveFullCutFillComputedFacts({
                      ...prev,
                      facts: {
                        ...prev.facts,
                        stationCalculationMethod:
                          event.target.value as TruckTripVolumeMethod,
                      },
                    }),
                  )
                }
                className={inputClassName}
              >
                <option value="average_end_area">Average End Area</option>
                <option value="surface_to_surface">Surface to Surface</option>
              </FullCutFillSelectField>
          </label>
          <button
            type="button"
            onClick={addSegment}
            className={`${compactButtonBaseClassName} bg-[#174E80] text-white hover:bg-[#113B61]`}
          >
            + เพิ่มช่วงสำรวจ
          </button>
        </div>
        <div className="mt-4 space-y-4">
          {surveySegments.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-4 py-6 text-center text-sm text-[#6B7280]">
              ยังไม่มีช่วงสำรวจ
            </p>
          ) : (
            surveySegments.map((segment, index) => (
              <SegmentCard
                key={segment.id}
                segment={segment}
                index={index}
                onChange={(next) => updateSegment(index, next)}
                onRemove={() => removeSegment(index)}
                onCsvImported={upsertStationCsvSource}
              />
            ))
          )}
        </div>
        </div>
      </section>

      <section
        id="facts-results"
        className="scroll-mt-28 rounded-[7px] border border-[#DCE4EC] bg-white p-5 sm:p-7"
      >
        <FactsSectionHeading
          step={5}
          icon="calculator"
          eyebrow="กรอกหลังประมวลผล"
          title="ผลการคำนวณปริมาณดิน"
          description="เก็บผลของ Average End Area และ Surface to Surface แยกจากกัน เพื่อให้ระบบเปรียบเทียบและสร้าง KPI ได้"
        />
        <div className="mt-6 space-y-4">
          <VolumeMethodFields
            title="Average End Area"
            value={computedVolumes.averageEndArea}
            derived={selectedVolumeKey === "averageEndArea"}
          />
          <VolumeMethodFields
            title="Surface to Surface"
            value={computedVolumes.surfaceToSurface}
            derived={selectedVolumeKey === "surfaceToSurface"}
          />
        </div>
        <div className="mt-6 border-t border-[#E8EDF2] pt-5">
        <h3 className="text-[13px] font-bold leading-[1.3] text-[#263442]">
          เปรียบเทียบกับบัญชีปริมาณงาน (BOQ)
        </h3>
        <p className="mt-1 text-[12px] leading-[1.4] text-[#64748B]">
          ไม่บังคับ หากไม่มีข้อมูลให้เว้นว่าง ระบบจะไม่สร้างค่าขึ้นเอง
        </p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="border border-[#F1C7AF] bg-[#FEF6F1] p-4">
            <h4 className="text-sm font-bold text-[#A94208]">เปรียบเทียบดินตัด</h4>
            <div className="mt-3 grid gap-3">
              <DerivedNumberField
                label="ดินตัดจากการคำนวณ LiDAR"
                unit="ลบ.ม."
                value={computedBoqComparison.cut.lidarCutM3}
                hint="คำนวณจาก CSV Station ตามวิธีที่เลือก"
              />
              <OptionalNumberField
                label="ดินตัดตาม BOQ"
                unit="ลบ.ม."
                value={computedBoqComparison.cut.boqCutM3}
                onChange={(boqCutM3) =>
                  onChange((prev) =>
                    deriveFullCutFillComputedFacts({
                      ...prev,
                      facts: {
                        ...prev.facts,
                        boqComparison: {
                          ...prev.facts.boqComparison,
                          cut: { ...prev.facts.boqComparison.cut, boqCutM3 },
                        },
                      },
                    }),
                  )
                }
              />
              <DerivedNumberField
                label="ผลต่าง"
                unit="ลบ.ม."
                value={computedBoqComparison.cut.differenceM3}
                hint="คำนวณจาก LiDAR - BOQ"
              />
            </div>
          </div>
          <div className="border border-[#B9DFC9] bg-[#F1F9F4] p-4">
            <h4 className="text-sm font-bold text-[#087443]">เปรียบเทียบดินถม</h4>
            <div className="mt-3 grid gap-3">
              <OptionalNumberField
                label="ดินถมตาม BOQ"
                unit="ลบ.ม."
                value={computedBoqComparison.fill.boqFillM3}
                onChange={(boqFillM3) =>
                  onChange((prev) =>
                    deriveFullCutFillComputedFacts({
                      ...prev,
                      facts: {
                        ...prev.facts,
                        boqComparison: {
                          ...prev.facts.boqComparison,
                          fill: { ...prev.facts.boqComparison.fill, boqFillM3 },
                        },
                      },
                    }),
                  )
                }
              />
              <DerivedNumberField
                label="ดินถมจากการคำนวณ LiDAR"
                unit="ลบ.ม."
                value={computedBoqComparison.fill.lidarFillM3}
                hint="คำนวณจาก CSV Station ตามวิธีที่เลือก"
              />
              <DerivedNumberField
                label="ผลต่าง"
                unit="ลบ.ม."
                value={computedBoqComparison.fill.differenceM3}
                hint="คำนวณจาก LiDAR - BOQ"
              />
            </div>
          </div>
        </div>
        </div>
      </section>

      <section
        id="facts-quality"
        className="scroll-mt-28 rounded-[7px] border border-[#DCE4EC] bg-white p-5 sm:p-7"
      >
        <FactsSectionHeading
          step={6}
          icon="shield"
          eyebrow="ผลตรวจสอบที่วัดได้"
          title="การควบคุมคุณภาพข้อมูลสำรวจ"
          description="กรอกค่าจากรายงาน GNSS, GCP, Point Cloud หรือ Pix4D ส่วนคำอธิบายและข้อจำกัดให้อยู่ในตัวสร้างรายงาน"
        />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <OptionalNumberField
            label="RMSE Z"
            unit="เมตร"
            value={quality.rmseZM}
            onChange={(value) => updateQuality("rmseZM", value)}
          />
          <OptionalNumberField
            label="จำนวน Check Point"
            value={quality.checkpointCount}
            onChange={(value) => updateQuality("checkpointCount", value)}
          />
          <TextField
            label="ชั้นความถูกต้อง"
            value={quality.accuracyClass}
            onChange={(value) => updateQuality("accuracyClass", value)}
            hint="ตัวอย่าง ASPRS Class 1"
          />
          <TextField
            label="มาตรฐานอ้างอิง"
            value={quality.standardReference}
            onChange={(value) => updateQuality("standardReference", value)}
          />
          <label className="block">
            <span className={labelClassName}>สถานะการตรวจสอบ</span>
            <FullCutFillSelectField
              value={quality.status}
              onChange={(event) =>
                updateQuality(
                  "status",
                  event.target
                    .value as FullCutFillReportData["facts"]["quality"]["status"],
                )
              }
              className={inputClassName}
            >
              <option value="not_checked">ยังไม่ตรวจสอบ</option>
              <option value="passed">ผ่านเกณฑ์</option>
              <option value="needs_review">ต้องตรวจสอบเพิ่มเติม</option>
              <option value="failed">ไม่ผ่านเกณฑ์</option>
            </FullCutFillSelectField>
          </label>
        </div>
      </section>
    </div>
  );
}
