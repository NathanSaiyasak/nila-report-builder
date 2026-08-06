"use client";

import type { FullCutFillDraftChange } from "@/components/full-cut-fill/FullCutFillFactsEditor";
import { FullCutFillSelectField } from "@/components/full-cut-fill/FullCutFillSelect";
import { ImageUploadField } from "@/components/form/ImageUploadField";
import { FullCutFillAdvancedComponentEditor } from "@/components/full-cut-fill/FullCutFillAdvancedComponentEditor";
import {
  addFullCutFillComponent,
  deleteFullCutFillComponent,
  moveFullCutFillComponent,
  updateFullCutFillComponent,
  type FullCutFillComponentCreateInput,
} from "@/lib/full-cut-fill/mutations";
import {
  createPaletteComponentInput,
  type FullCutFillPalettePreset,
} from "@/lib/full-cut-fill/component-palette";
import {
  createComponentFactBinding,
  componentSupportsFactsBinding,
  factBindingStatusLabel,
  getFactBindingPresets,
  inferFactPresetId,
} from "@/lib/full-cut-fill/component-bindings";
import { getDataTableVisualStyleDisabledReason } from "@/lib/full-cut-fill/data-table-style";
import {
  createFullCutFillId,
  createEmptySignatureRow,
} from "@/lib/full-cut-fill/defaults";
import { parseStationMeters } from "@/lib/full-cut-fill/format";
import type {
  ComponentWidthVariant,
  ComponentFactBinding,
  FigureCaptionPlacement,
  FigureDisplayMode,
  FullCutFillComponent,
  FullCutFillComponentType,
  FullCutFillReportData,
  HeadingContent,
  ProjectSummaryVariant,
  FullCutFillSignatureRow,
  FullCutFillSurveySegment,
  RankedIntervalMetric,
  TruckTripVolumeMethod,
  VolumeSummaryMethods,
} from "@/lib/full-cut-fill/types";
import {
  useId,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

const inputClassName =
  "w-full min-w-0 rounded-[5px] border border-[#E5E7EB] px-3 py-2 text-xs text-[#2B2B2B] focus:border-[#0869D8] focus:outline-none focus:ring-1 focus:ring-[#0869D8]";

const labelClassName =
  "mb-1 block text-[11px] font-semibold leading-[1.3] text-[#2B2B2B]";

function PencilIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className="h-3.5 w-3.5"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
    >
      <path d="m13.5 4.5 2 2L7 15H5v-2l8.5-8.5Z" />
      <path d="M11.75 6.25 13.75 8.25" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-3.5 w-3.5"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.4"
    >
      <path d="m5 12 4 4L19 6" />
    </svg>
  );
}

function ScrubHorizontalIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-3.5 w-3.5"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
    >
      <path d="M8 8 4 12l4 4" />
      <path d="m16 8 4 4-4 4" />
      <path d="M5 12h14" />
    </svg>
  );
}

function formatScrubbableNumber(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "";
  }
  return Number(value.toFixed(1)).toString();
}

function clampScrubbableNumber(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function ScrubbableNumberInput({
  value,
  min,
  max,
  step = 1,
  placeholder,
  ariaLabel,
  className = "w-full",
  onChange,
}: {
  value: number | null | undefined;
  min: number;
  max: number;
  step?: number;
  placeholder?: string;
  ariaLabel: string;
  className?: string;
  onChange: (value: number | null) => void;
}) {
  const [draft, setDraft] = useState({
    sourceValue: value,
    text: formatScrubbableNumber(value),
  });
  const dragValueRef = useRef(value ?? min);
  const lastClientXRef = useRef(0);

  const displayValue =
    draft.sourceValue === value ? draft.text : formatScrubbableNumber(value);

  function commitText(rawText = displayValue) {
    if (rawText.trim() === "") {
      setDraft({ sourceValue: null, text: "" });
      onChange(null);
      return;
    }
    const parsed = Number(rawText);
    if (!Number.isFinite(parsed)) {
      setDraft({ sourceValue: value, text: formatScrubbableNumber(value) });
      return;
    }
    const next = clampScrubbableNumber(parsed, min, max);
    setDraft({ sourceValue: next, text: formatScrubbableNumber(next) });
    onChange(next);
  }

  function startDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    dragValueRef.current = value ?? min;
    lastClientXRef.current = event.clientX;

    function applyDelta(deltaX: number) {
      if (deltaX === 0) return;
      const next = clampScrubbableNumber(
        (dragValueRef.current ?? min) + deltaX * step,
        min,
        max,
      );
      dragValueRef.current = next;
      setDraft({ sourceValue: next, text: formatScrubbableNumber(next) });
      onChange(next);
    }

    function handlePointerMove(moveEvent: PointerEvent) {
      const deltaX = moveEvent.clientX - lastClientXRef.current;
      lastClientXRef.current = moveEvent.clientX;
      applyDelta(deltaX);
    }

    function stopDrag() {
      document.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerup", stopDrag);
    }

    document.addEventListener("pointermove", handlePointerMove);
    document.addEventListener("pointerup", stopDrag, { once: true });
  }

  return (
    <div
      className={`flex h-9 min-w-0 overflow-hidden rounded-[5px] border border-[#E5E7EB] bg-white text-xs text-[#2B2B2B] focus-within:border-[#0869D8] focus-within:ring-1 focus-within:ring-[#0869D8] ${className}`}
    >
      <button
        type="button"
        aria-label={`Drag to adjust ${ariaLabel}`}
        title="Drag left or right to adjust"
        onPointerDown={startDrag}
        className="flex w-8 shrink-0 cursor-ew-resize items-center justify-center border-r border-[#E5E7EB] text-[#5F7489] hover:bg-[#F4F8FC] hover:text-[#0F5FA8]"
      >
        <ScrubHorizontalIcon />
      </button>
      <input
        type="text"
        inputMode="decimal"
        value={displayValue}
        placeholder={placeholder}
        aria-label={ariaLabel}
        onChange={(event) =>
          setDraft({ sourceValue: value, text: event.target.value })
        }
        onBlur={() => commitText()}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            commitText();
            event.currentTarget.blur();
          }
        }}
        className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-xs text-[#2B2B2B] outline-none placeholder:text-[#A0AAB4]"
      />
    </div>
  );
}

function getSurveySegmentDistanceKm(segment: FullCutFillSurveySegment) {
  if (
    segment.distanceKm !== null &&
    Number.isFinite(segment.distanceKm) &&
    segment.distanceKm > 0
  ) {
    return segment.distanceKm;
  }
  const startMeters = parseStationMeters(segment.startStation);
  const endMeters = parseStationMeters(segment.endStation);
  if (startMeters === null || endMeters === null || endMeters <= startMeters) {
    return 0;
  }
  return (endMeters - startMeters) / 1000;
}

function getSurveyTotalDistanceKm(segments: FullCutFillSurveySegment[]) {
  const total = segments.reduce(
    (sum, segment) => sum + getSurveySegmentDistanceKm(segment),
    0,
  );
  return total > 0 ? Number(total.toFixed(3)) : null;
}

const COMPONENT_TYPE_OPTIONS: {
  value: FullCutFillComponentType;
  label: string;
}[] = [
  { value: "heading", label: "Heading" },
  { value: "narrative", label: "Narrative" },
  { value: "note", label: "Note" },
  { value: "finding", label: "Finding" },
  { value: "recommendation", label: "Recommendation" },
  { value: "figure", label: "Figure" },
  { value: "project_summary", label: "Project summary" },
  { value: "volume_summary", label: "Volume summary" },
  { value: "mass_balance_summary", label: "Mass balance summary" },
  { value: "earthwork_movement_flow", label: "Earthwork movement flow" },
  { value: "earthwork_balance_overview", label: "Earthwork balance overview" },
  { value: "boq_summary", label: "BOQ summary" },
  { value: "station_table", label: "Station volume table" },
  { value: "interval_volume_chart", label: "Interval volume chart" },
  { value: "ranked_interval_list", label: "Ranked interval list" },
  { value: "haul_plan_table", label: "Haul plan table" },
  { value: "truck_trip_table", label: "Truck-trip table" },
  { value: "truck_type_comparison", label: "Truck type comparison" },
  { value: "stat_card_group", label: "KPI / stat cards" },
  { value: "data_table", label: "Generic data table" },
  { value: "segmented_timeline", label: "Segmented cut/fill timeline" },
  { value: "interval_classification_table", label: "Interval classification table" },
  { value: "process_flow", label: "Process flow diagram" },
  { value: "text_panel", label: "Text panel" },
  { value: "image_pair", label: "Image gallery" },
  { value: "signature_table", label: "Signature / approval table" },
  { value: "deliverable_item", label: "Deliverable item" },
  { value: "attachment_link_row", label: "Attachment link row" },
  { value: "page_break", label: "Page break" },
];

const HAUL_PLAN_ALL_SEGMENTS_ID = "__all_survey_segments__";

function surveySegmentSubheading(
  surveySegments: FullCutFillSurveySegment[],
  segmentId: string,
): string {
  const index = surveySegments.findIndex((segment) => segment.id === segmentId);
  const segment = index === -1 ? surveySegments[0] : surveySegments[index];
  if (!segment) return "";
  const label = segment.label.trim() || `ช่วงที่ ${index + 1 || 1}`;
  return `${label}: กิโลเมตร ${segment.startStation.trim() || "—"} – ${
    segment.endStation.trim() || "—"
  }`;
}

const WIDTH_OPTIONS: { value: ComponentWidthVariant; label: string }[] = [
  { value: "full", label: "Full" },
  { value: "half", label: "Half" },
  { value: "third", label: "Third" },
];

const VOLUME_METHOD_OPTIONS: { value: VolumeSummaryMethods; label: string }[] =
  [
    { value: "both", label: "Both methods" },
    { value: "average_end_area", label: "Average End Area only" },
    { value: "surface_to_surface", label: "Surface to Surface only" },
    { value: "boq_lidar_comparison", label: "LiDAR vs BOQ comparison" },
  ];

const FIGURE_DISPLAY_OPTIONS: { value: FigureDisplayMode; label: string }[] = [
  { value: "full", label: "Full" },
  { value: "contain", label: "Contain" },
];

const FIGURE_CAPTION_PLACEMENT_OPTIONS: {
  value: FigureCaptionPlacement;
  label: string;
}[] = [
  { value: "bottom", label: "Bottom" },
  { value: "top_left", label: "Top left" },
];

const RANKED_INTERVAL_METRIC_OPTIONS: {
  value: RankedIntervalMetric;
  label: string;
}[] = [
  { value: "cut", label: "Cut" },
  { value: "fill", label: "Fill" },
];

function componentTypeLabel(type: FullCutFillComponentType): string {
  return (
    COMPONENT_TYPE_OPTIONS.find((option) => option.value === type)?.label ??
    type
  );
}

function dataTablePresetLabel(
  component: Extract<FullCutFillComponent, { type: "data_table" }>,
): string {
  const { columns, rows, title } = component.content;
  const firstColumn = columns[0] ?? "";
  const secondColumn = columns[1] ?? "";
  const firstRowLabel = rows[0]?.[0] ?? "";
  const rowLabels = rows.map((row) => row[0]);

  if (component.content.methodologyVariant) {
    return "Calculation methodology";
  }
  if (
    firstColumn === "รายการ" &&
    secondColumn === "รายละเอียด" &&
    ((rowLabels.includes("ปริมาณงานดินอ้างอิง") &&
      rowLabels.includes("ปริมาตรบรรทุกที่ใช้คำนวณ")) ||
      (rowLabels.includes("พื้นผิวเดิม") &&
        rowLabels.includes("วิธีคำนวณ")))
  ) {
    return "Calculation methodology";
  }
  if (
    title === "สรุปผลการคำนวณปริมาตร" ||
    (firstColumn === "รายการ" &&
      columns.includes("ปริมาณ") &&
      rowLabels.includes("ดินตัด"))
  ) {
    return "Calculation summary";
  }
  if (
    firstColumn === "ช่วงโครงการ" &&
    columns.some((column) => column.includes("ดินสุทธิ")) &&
    rowLabels.includes("สรุปปริมาตร")
  ) {
    return "Segment volume summary";
  }
  if (
    firstColumn === "ช่วงโครงการ" &&
    columns.includes("Surface 1") &&
    columns.includes("Surface 2")
  ) {
    return "Detailed volume table";
  }
  if (
    firstColumn === "รายการ" &&
    columns.some((column) => column.includes("Surface to Surface")) &&
    columns.some((column) => column.includes("Average End Area"))
  ) {
    return "Method comparison";
  }
  if (
    title === "การจำแนกช่วงดินตัด–ดินถม" ||
    (columns.includes("Station เริ่มต้น") && columns.includes("Station สิ้นสุด"))
  ) {
    return "Cut / fill classification";
  }
  if (
    title === "สรุปคุณภาพและความถูกต้อง" ||
    firstRowLabel === "รายการตรวจสอบ" ||
    firstRowLabel === "ระดับความถูกต้อง"
  ) {
    return "Quality summary";
  }
  return componentTypeLabel(component.type);
}

function componentsForSection(
  data: FullCutFillReportData,
  sectionId: string,
): FullCutFillComponent[] {
  return data.components.filter(
    (component) => component.sectionId === sectionId,
  );
}

function componentDisplayName(component: FullCutFillComponent): string {
  const typeLabel = componentTypeLabel(component.type);
  switch (component.type) {
    case "heading":
      return typeLabel;
    case "narrative": {
      const body = component.content.body.trim();
      if (!body) return typeLabel;
      const preview = body.split("\n")[0] ?? body;
      return `${typeLabel}: ${preview.slice(0, 48)}${preview.length > 48 ? "…" : ""}`;
    }
    case "note":
    case "finding":
    case "recommendation": {
      const title = component.content.title.trim();
      return title ? `${typeLabel}: ${title}` : typeLabel;
    }
    case "figure": {
      const label =
        component.content.figureLabel.trim() ||
        component.content.caption.trim() ||
        component.content.alt.trim();
      return label ? `${typeLabel}: ${label}` : typeLabel;
    }
    case "deliverable_item": {
      const title = component.content.title.trim();
      return title ? `${typeLabel}: ${title}` : typeLabel;
    }
    case "attachment_link_row": {
      const label = component.content.label.trim();
      return label ? `${typeLabel}: ${label}` : typeLabel;
    }
    case "text_panel": {
      const title = component.content.title.trim();
      return title ? `${typeLabel}: ${title}` : typeLabel;
    }
    case "project_summary":
    case "volume_summary":
    case "mass_balance_summary":
    case "earthwork_movement_flow":
    case "earthwork_balance_overview":
    case "boq_summary":
    case "station_table":
    case "interval_volume_chart":
    case "interval_classification_table":
    case "ranked_interval_list":
    case "haul_plan_table":
    case "truck_trip_table":
    case "truck_type_comparison":
    case "stat_card_group":
      return typeLabel;
    case "data_table":
      return dataTablePresetLabel(component);
    case "segmented_timeline":
    case "process_flow":
    case "image_pair":
    case "signature_table":
    case "page_break":
      return typeLabel;
    default: {
      const _exhaustive: never = component;
      return _exhaustive;
    }
  }
}

function assertNever(value: never): never {
  throw new Error(`Unhandled component type: ${JSON.stringify(value)}`);
}

function buildCreateInput(
  type: FullCutFillComponentType,
  fields: {
    headingText: string;
    headingLevel: 1 | 2 | 3;
    narrativeBody: string;
    title: string;
    body: string;
    figureAlt: string;
    figureCaption: string;
    figureLabel: string;
    figureCredit: string;
    figureUrl: string;
    figureDisplayMode: FigureDisplayMode;
    figureCaptionPlacement: FigureCaptionPlacement;
    volumeMethods: VolumeSummaryMethods;
    stationTableSegmentId: string;
    intervalVolumeChartSegmentId: string;
    intervalVolumeChartTitle: string;
    rankedIntervalMetric: RankedIntervalMetric;
    truckType: string;
    truckCapacityM3: number | null;
    truckVolumeMethod: TruckTripVolumeMethod;
    deliverableLinkLabel: string;
    deliverableLinkUrl: string;
    deliverableThumbnailUrl: string;
    attachmentLabel: string;
    attachmentLinkLabel: string;
    attachmentLinkUrl: string;
    pageBreakReason: string;
    width: ComponentWidthVariant;
    visible: boolean;
  },
): FullCutFillComponentCreateInput {
  const base = { width: fields.width, visible: fields.visible };

  switch (type) {
    case "heading":
      return {
        ...base,
        type: "heading",
        content: {
          text: fields.headingText,
          level: fields.headingLevel,
          fontWeight: "bold",
        },
      };
    case "narrative":
      return {
        ...base,
        type: "narrative",
        content: { body: fields.narrativeBody },
      };
    case "note":
      return {
        ...base,
        type: "note",
        content: { title: fields.title, body: fields.body },
      };
    case "finding":
      return {
        ...base,
        type: "finding",
        content: { title: fields.title, body: fields.body },
      };
    case "recommendation":
      return {
        ...base,
        type: "recommendation",
        content: { title: fields.title, body: fields.body },
      };
    case "figure":
      return {
        ...base,
        type: "figure",
        content: {
          url: fields.figureUrl,
          alt: fields.figureAlt,
          caption: fields.figureCaption,
          figureLabel: fields.figureLabel,
          credit: fields.figureCredit,
          displayMode: fields.figureDisplayMode,
          captionPlacement: fields.figureCaptionPlacement,
        },
      };
    case "project_summary":
      return {
        ...base,
        type: "project_summary",
        content: {
          heading: "1.1 ภาพรวมโครงการและขอบเขตการสำรวจ",
          variant: "project_overview",
          figures: [],
        },
      };
    case "volume_summary":
      return {
        ...base,
        type: "volume_summary",
        content: { methods: fields.volumeMethods, metric: "all" },
      };
    case "mass_balance_summary":
      return {
        ...base,
        type: "mass_balance_summary",
        factBinding: {
          presetId: "mass_balance.summary",
          mode: "linked",
          overrides: {},
        },
        content: {
          segmentId: fields.stationTableSegmentId,
          heading: "สรุปการกระจายงานดิน",
          subheading: "ช่วงที่ 1: กิโลเมตร 3+515 – 7+060",
          cutLabel: "Total cut volume",
          fillLabel: "Total fill volume",
          netLabel: "Net volume",
        },
      };
    case "earthwork_movement_flow":
      return {
        ...base,
        type: "earthwork_movement_flow",
        factBinding: {
          presetId: "earthwork.movement_flow",
          mode: "linked",
          overrides: {},
        },
        content: {
          cutTitle: "แหล่งดินตัด",
          cutDescription: "ปริมาณดินตัดทั้งหมดที่คำนวณได้จาก Cut Sections ตามแนวโครงการ",
          movementTitle: "การเคลื่อนย้ายภายในโครงการ",
          movementDescription:
            "นำดินตัดที่ผ่านการตรวจสอบกลับมาใช้เป็นดินถมภายในโครงการ เพื่อลดต้นทุนและปริมาณดินส่วนเกิน",
          fillTitle: "พื้นที่รับดินถม",
          fillDescription: "ปริมาณดินถมทั้งหมดที่ต้องการจาก Fill Sections ตามแนวโครงการ",
        },
      };
    case "earthwork_balance_overview":
      return {
        ...base,
        type: "earthwork_balance_overview",
        factBinding: {
          presetId: "earthwork.balance_overview",
          mode: "linked",
          overrides: {},
        },
        content: {
          title: "ภาพรวมสมดุลมวลดิน",
          body:
            "ปริมาณดินตัดรวมสูงกว่าความต้องการดินถมประมาณ **2.25 เท่า** ในเชิงปริมาตร โครงการจึงมีดินตัดเพียงพอสำหรับรองรับงานถมทั้งหมด อย่างไรก็ตาม การใช้ดินตัดทดแทนดินถมขึ้นอยู่กับคุณสมบัติของวัสดุ ลำดับการก่อสร้าง และความพร้อมของเส้นทางขนย้าย",
          cutLabel: "แหล่งดินตัดทั้งหมด",
          fillLabel: "ความต้องการดินถมทั้งหมด",
          netLabel: "ปริมาณดินส่วนเกินโดยประมาณ",
        },
      };
    case "boq_summary":
      return { ...base, type: "boq_summary", content: { view: "both" } };
    case "station_table":
      return {
        ...base,
        type: "station_table",
        content: { segmentId: fields.stationTableSegmentId },
      };
    case "interval_volume_chart":
      return {
        ...base,
        type: "interval_volume_chart",
        content: {
          segmentId: fields.intervalVolumeChartSegmentId,
          title: fields.intervalVolumeChartTitle,
        },
      };
    case "ranked_interval_list":
      return {
        ...base,
        type: "ranked_interval_list",
        content: {
          metric: fields.rankedIntervalMetric,
          heading:
            fields.rankedIntervalMetric === "cut"
              ? "จัดอันดับจาก **ปริมาณดินตัด** ที่เกิดขึ้นในแต่ละช่วงกิโลเมตร"
              : "จัดอันดับจาก **ปริมาณดินถม** ที่เกิดขึ้นในแต่ละช่วงกิโลเมตร",
          },
      };
    case "haul_plan_table":
      return {
        ...base,
        type: "haul_plan_table",
        content: { segmentId: fields.stationTableSegmentId, rowCount: 3 },
      };
    case "truck_trip_table":
      return {
        ...base,
        type: "truck_trip_table",
        content: {
          truckType: fields.truckType,
          capacityM3: fields.truckCapacityM3,
          volumeMethod: fields.truckVolumeMethod,
        },
      };
    case "truck_type_comparison":
      return {
        ...base,
        type: "truck_type_comparison",
        content: { volumeMethod: fields.truckVolumeMethod },
      };
    case "stat_card_group":
      return { ...base, type: "stat_card_group", content: { cards: [] } };
    case "data_table":
      return {
        ...base,
        type: "data_table",
        content: {
          title: "",
          columns: ["Column 1", "Column 2"],
          rows: [["", ""]],
          totalsRow: ["Total", ""],
          showTotals: false,
          sortable: true,
        },
      };
    case "segmented_timeline":
      return {
        ...base,
        type: "segmented_timeline",
        content: {
          segmentId: fields.stationTableSegmentId,
          segments: [],
          deriveFromFacts: true,
        },
      };
    case "interval_classification_table":
      return {
        ...base,
        type: "interval_classification_table",
        content: { segmentId: fields.stationTableSegmentId },
      };
    case "process_flow":
      return { ...base, type: "process_flow", content: { title: "", nodes: [] } };
    case "text_panel":
      return {
        ...base,
        type: "text_panel",
        content: { title: fields.title, body: fields.body },
      };
    case "image_pair":
      return { ...base, type: "image_pair", content: {} };
    case "signature_table":
      return { ...base, type: "signature_table", content: {} };
    case "deliverable_item":
      return {
        ...base,
        type: "deliverable_item",
        content: {
          title: fields.title,
          description: fields.body,
          linkLabel: fields.deliverableLinkLabel,
          linkUrl: fields.deliverableLinkUrl,
          thumbnailUrl: fields.deliverableThumbnailUrl,
        },
      };
    case "attachment_link_row":
      return {
        ...base,
        type: "attachment_link_row",
        content: {
          label: fields.attachmentLabel || "ลิงก์เอกสารแนบทั้งหมด",
          linkLabel: fields.attachmentLinkLabel || "คลิก",
          linkUrl: fields.attachmentLinkUrl,
        },
      };
    case "page_break":
      return {
        ...base,
        type: "page_break",
        content: fields.pageBreakReason
          ? { reason: fields.pageBreakReason }
          : {},
      };
    default:
      return assertNever(type);
  }
}

interface FullCutFillSectionComponentsProps {
  sectionId: string;
  sectionName: string;
  data: FullCutFillReportData;
  onChange: FullCutFillDraftChange;
}

/** Component list + add/edit/reorder/delete for one section. */
export function FullCutFillSectionComponents({
  sectionId,
  sectionName,
  data,
  onChange,
}: FullCutFillSectionComponentsProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const components = componentsForSection(data, sectionId);
  const surveySegments = data.facts.surveySegments;

  function handleDrop(
    event: DragEvent<HTMLElement>,
    targetIndex: number,
  ) {
    event.preventDefault();
    event.stopPropagation();
    const paletteType = event.dataTransfer.getData(
      "application/x-nila-component-type",
    ) as FullCutFillComponentType;
    const componentId = event.dataTransfer.getData(
      "application/x-nila-component-id",
    );
    if (componentId) {
      onChange((prev) =>
        moveFullCutFillComponent(prev, componentId, sectionId, targetIndex),
      );
      return;
    }
    if (COMPONENT_TYPE_OPTIONS.some((option) => option.value === paletteType)) {
      onChange((prev) =>
        addFullCutFillComponent(
          prev,
          sectionId,
          createPaletteComponentInput(paletteType, prev.facts.surveySegments),
          targetIndex,
        ),
      );
    }
  }

  return (
    <div
      className="mt-5 border-t border-[#E5E7EB] pt-5"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => handleDrop(event, components.length)}
      data-component-drop-section={sectionId}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-bold text-[#2B2B2B]">Components</h4>
          <p className="mt-1 text-xs text-[#6B7280]">
            Layout blocks for this section. Orphan components are not shown
            here.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm(true)}
          className="rounded-lg border border-[#0869D8] px-3 py-1.5 text-xs font-semibold text-[#0869D8] hover:bg-[#EFF6FF]"
        >
          Add component
        </button>
      </div>

      {showAddForm && (
        <div className="mt-3">
          <FullCutFillAddComponentForm
            sectionName={sectionName}
            surveySegments={surveySegments}
            onCancel={() => setShowAddForm(false)}
            onAdd={(input) => {
              onChange((prev) =>
                addFullCutFillComponent(prev, sectionId, input),
              );
              setShowAddForm(false);
            }}
          />
        </div>
      )}

      {components.length === 0 ? (
        <div className="mt-3 rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-4 py-6 text-center">
          <p className="text-sm font-medium text-[#2B2B2B]">
            No components in this section yet.
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Add a narrative, note, figure, summary, or page break.
          </p>
          {!showAddForm && (
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="mt-3 rounded-lg border border-[#0869D8] px-3 py-1.5 text-xs font-semibold text-[#0869D8] hover:bg-[#EFF6FF]"
            >
              Add component
            </button>
          )}
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {components.map((component, index) => (
            <FullCutFillComponentCard
              key={component.id}
              component={component}
              index={index}
              totalCount={components.length}
              facts={data.facts}
              surveySegments={surveySegments}
              onChange={onChange}
              onDropAt={(event) => handleDrop(event, index)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function FullCutFillAddComponentForm({
  sectionName,
  surveySegments,
  onCancel,
  onAdd,
}: {
  sectionName: string;
  surveySegments: FullCutFillSurveySegment[];
  onCancel: () => void;
  onAdd: (input: FullCutFillComponentCreateInput) => void;
}) {
  const formId = useId();
  const typeErrorId = `${formId}-type-error`;
  const submittingRef = useRef(false);

  const [type, setType] = useState<FullCutFillComponentType>("narrative");
  const [typeError, setTypeError] = useState("");
  const [headingText, setHeadingText] = useState("");
  const [headingLevel, setHeadingLevel] = useState<1 | 2 | 3>(1);
  const [narrativeBody, setNarrativeBody] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [figureAlt, setFigureAlt] = useState("");
  const [figureCaption, setFigureCaption] = useState("");
  const [figureLabel, setFigureLabel] = useState("");
  const [figureCredit, setFigureCredit] = useState("");
  const [figureUrl, setFigureUrl] = useState("");
  const [figureDisplayMode, setFigureDisplayMode] =
    useState<FigureDisplayMode>("full");
  const [figureCaptionPlacement, setFigureCaptionPlacement] =
    useState<FigureCaptionPlacement>("bottom");
  const [volumeMethods, setVolumeMethods] =
    useState<VolumeSummaryMethods>("both");
  const [stationTableSegmentId, setStationTableSegmentId] = useState(
    () => surveySegments[0]?.id ?? "",
  );
  const [intervalVolumeChartSegmentId, setIntervalVolumeChartSegmentId] = useState(
    () => surveySegments[0]?.id ?? "",
  );
  const [intervalVolumeChartTitle, setIntervalVolumeChartTitle] = useState("");
  const [rankedIntervalMetric, setRankedIntervalMetric] =
    useState<RankedIntervalMetric>("cut");
  const [truckType, setTruckType] = useState("");
  const [truckCapacity, setTruckCapacity] = useState("");
  const [truckVolumeMethod, setTruckVolumeMethod] =
    useState<TruckTripVolumeMethod>("surface_to_surface");
  const [deliverableLinkLabel, setDeliverableLinkLabel] = useState("");
  const [deliverableLinkUrl, setDeliverableLinkUrl] = useState("");
  const [deliverableThumbnailUrl, setDeliverableThumbnailUrl] = useState("");
  const [attachmentLabel, setAttachmentLabel] = useState(
    "ลิงก์เอกสารแนบทั้งหมด",
  );
  const [attachmentLinkLabel, setAttachmentLinkLabel] = useState("คลิก");
  const [attachmentLinkUrl, setAttachmentLinkUrl] = useState("");
  const [pageBreakReason, setPageBreakReason] = useState("");
  const [width, setWidth] = useState<ComponentWidthVariant>("full");
  const [visible, setVisible] = useState(true);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submittingRef.current) return;

    if (!COMPONENT_TYPE_OPTIONS.some((option) => option.value === type)) {
      setTypeError("Choose a valid component type.");
      return;
    }

    submittingRef.current = true;
    setTypeError("");

    try {
      onAdd(
        buildCreateInput(type, {
          headingText: headingText.trim(),
          headingLevel,
          narrativeBody,
          title: title.trim(),
          body,
          figureAlt,
          figureCaption,
          figureLabel: figureLabel.trim(),
          figureCredit,
          figureUrl,
          figureDisplayMode,
          figureCaptionPlacement,
          volumeMethods,
          stationTableSegmentId,
          intervalVolumeChartSegmentId,
          intervalVolumeChartTitle: intervalVolumeChartTitle.trim(),
          rankedIntervalMetric,
          truckType: truckType.trim(),
          truckCapacityM3:
            truckCapacity.trim() && Number(truckCapacity) > 0
              ? Number(truckCapacity)
              : null,
          truckVolumeMethod,
          deliverableLinkLabel: deliverableLinkLabel.trim(),
          deliverableLinkUrl: deliverableLinkUrl.trim(),
          deliverableThumbnailUrl,
          attachmentLabel: attachmentLabel.trim(),
          attachmentLinkLabel: attachmentLinkLabel.trim(),
          attachmentLinkUrl: attachmentLinkUrl.trim(),
          pageBreakReason: pageBreakReason.trim(),
          width,
          visible,
        }),
      );
      // Leave guard locked until successful unmount by parent.
    } catch {
      submittingRef.current = false;
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4"
      aria-label={`Add component to ${sectionName}`}
    >
      <h5 className="text-sm font-bold text-[#2B2B2B]">New component</h5>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className={labelClassName}>Component type</span>
          <FullCutFillSelectField
            value={type}
            onChange={(e) => {
              setType(e.target.value as FullCutFillComponentType);
              if (typeError) setTypeError("");
            }}
            aria-invalid={typeError ? true : undefined}
            aria-describedby={typeError ? typeErrorId : undefined}
            className={inputClassName}
          >
            {COMPONENT_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </FullCutFillSelectField>
          {typeError && (
            <p
              id={typeErrorId}
              className="mt-1 text-xs font-medium text-[#EF4B4D]"
            >
              {typeError}
            </p>
          )}
        </label>

        {type === "heading" && (
          <>
            <label className="block sm:col-span-2">
              <span className={labelClassName}>Heading text</span>
              <input
                type="text"
                value={headingText}
                onChange={(e) => setHeadingText(e.target.value)}
                className={inputClassName}
              />
            </label>
            <label className="block">
              <span className={labelClassName}>Heading level</span>
              <FullCutFillSelectField
                value={headingLevel}
                onChange={(e) =>
                  setHeadingLevel(Number(e.target.value) as 1 | 2 | 3)
                }
                className={inputClassName}
              >
                <option value={1}>Level 1</option>
                <option value={2}>Level 2</option>
                <option value={3}>Level 3</option>
              </FullCutFillSelectField>
            </label>
          </>
        )}

        {type === "narrative" && (
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Free text (Markdown)</span>
            <span className="mb-1 block text-xs text-[#6B7280]">
              Supports headings, bullets, **bold**, *italic*, and links.
            </span>
            <textarea
              value={narrativeBody}
              onChange={(e) => setNarrativeBody(e.target.value)}
              rows={4}
              className={inputClassName}
            />
          </label>
        )}

        {(type === "note" ||
          type === "finding" ||
          type === "recommendation" ||
          type === "text_panel") && (
          <>
            <label className="block sm:col-span-2">
              <span className={labelClassName}>Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={inputClassName}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className={labelClassName}>Body</span>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={4}
                className={inputClassName}
              />
            </label>
          </>
        )}

        {(type === "truck_trip_table" || type === "truck_type_comparison") && (
          <>
            {type === "truck_trip_table" && (
              <>
                <label className="block">
                  <span className={labelClassName}>Truck type</span>
                  <input
                    type="text"
                    value={truckType}
                    onChange={(e) => setTruckType(e.target.value)}
                    className={inputClassName}
                    placeholder="Editable truck description"
                  />
                </label>
                <label className="block">
                  <span className={labelClassName}>Capacity (m³ / trip)</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={truckCapacity}
                    onChange={(e) => setTruckCapacity(e.target.value)}
                    className={inputClassName}
                  />
                </label>
              </>
            )}
            <label className="block sm:col-span-2">
              <span className={labelClassName}>Volume source</span>
              <FullCutFillSelectField
                value={truckVolumeMethod}
                onChange={(e) =>
                  setTruckVolumeMethod(
                    e.target.value as TruckTripVolumeMethod,
                  )
                }
                className={inputClassName}
              >
                <option value="surface_to_surface">Surface to Surface</option>
                <option value="average_end_area">Average End Area</option>
              </FullCutFillSelectField>
            </label>
          </>
        )}

        {type === "deliverable_item" && (
          <>
            <label className="block sm:col-span-2">
              <span className={labelClassName}>Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={inputClassName}
                placeholder='e.g. "Volume Report (.pdf)"'
              />
            </label>
            <label className="block sm:col-span-2">
              <span className={labelClassName}>Description</span>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={3}
                className={inputClassName}
              />
            </label>
            <label className="block">
              <span className={labelClassName}>Link label</span>
              <input
                type="text"
                value={deliverableLinkLabel}
                onChange={(e) => setDeliverableLinkLabel(e.target.value)}
                className={inputClassName}
                placeholder="e.g. View file"
              />
            </label>
            <label className="block">
              <span className={labelClassName}>
                Link URL{" "}
                <span className="font-normal text-[#6B7280]">(optional)</span>
              </span>
              <input
                type="text"
                value={deliverableLinkUrl}
                onChange={(e) => setDeliverableLinkUrl(e.target.value)}
                className={inputClassName}
              />
            </label>
            <div className="sm:col-span-2">
              <ImageUploadField
                label="Deliverable thumbnail"
                value={deliverableThumbnailUrl}
                onChange={setDeliverableThumbnailUrl}
                previewClassName="h-32 w-full"
                objectFit="cover"
              />
            </div>
          </>
        )}

        {type === "attachment_link_row" && (
          <>
            <label className="block sm:col-span-2">
              <span className={labelClassName}>Left text</span>
              <input
                type="text"
                value={attachmentLabel}
                onChange={(e) => setAttachmentLabel(e.target.value)}
                className={inputClassName}
              />
            </label>
            <label className="block">
              <span className={labelClassName}>Link text</span>
              <input
                type="text"
                value={attachmentLinkLabel}
                onChange={(e) => setAttachmentLinkLabel(e.target.value)}
                className={inputClassName}
              />
            </label>
            <label className="block">
              <span className={labelClassName}>
                Link URL{" "}
                <span className="font-normal text-[#6B7280]">(optional)</span>
              </span>
              <input
                type="text"
                value={attachmentLinkUrl}
                onChange={(e) => setAttachmentLinkUrl(e.target.value)}
                className={inputClassName}
              />
            </label>
          </>
        )}

        {type === "figure" && (
          <>
            <div className="sm:col-span-2">
              <ImageUploadField
                label="Figure image"
                value={figureUrl}
                onChange={setFigureUrl}
                hint="PNG, JPG, or WebP. Uploaded to report storage when the report is saved."
              />
            </div>
            <label className="block">
              <span className={labelClassName}>Figure label</span>
              <input
                type="text"
                value={figureLabel}
                onChange={(e) => setFigureLabel(e.target.value)}
                className={inputClassName}
                placeholder='e.g. "Figure 3"'
              />
            </label>
            <label className="block">
              <span className={labelClassName}>Display mode</span>
              <FullCutFillSelectField
                value={figureDisplayMode}
                onChange={(e) =>
                  setFigureDisplayMode(e.target.value as FigureDisplayMode)
                }
                className={inputClassName}
              >
                {FIGURE_DISPLAY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </FullCutFillSelectField>
            </label>
            <label className="block">
              <span className={labelClassName}>Caption placement</span>
              <FullCutFillSelectField
                value={figureCaptionPlacement}
                onChange={(e) =>
                  setFigureCaptionPlacement(
                    e.target.value as FigureCaptionPlacement,
                  )
                }
                className={inputClassName}
              >
                {FIGURE_CAPTION_PLACEMENT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </FullCutFillSelectField>
            </label>
            <label className="block sm:col-span-2">
              <span className={labelClassName}>Caption</span>
              <textarea
                value={figureCaption}
                onChange={(e) => setFigureCaption(e.target.value)}
                rows={2}
                className={inputClassName}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className={labelClassName}>Alt text</span>
              <input
                type="text"
                value={figureAlt}
                onChange={(e) => setFigureAlt(e.target.value)}
                className={inputClassName}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className={labelClassName}>Credit</span>
              <input
                type="text"
                value={figureCredit}
                onChange={(e) => setFigureCredit(e.target.value)}
                className={inputClassName}
              />
            </label>
          </>
        )}

        {type === "project_summary" && (
          <p className="sm:col-span-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#6B7280]">
            Uses project identity fields from the Facts tab at render time. No
            numeric values are stored on this component.
          </p>
        )}

        {type === "volume_summary" && (
          <>
            <p className="sm:col-span-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#6B7280]">
              Displays volume results from the Facts tab. Choose which methods
              to show — values stay in Facts.
            </p>
            <label className="block sm:col-span-2">
              <span className={labelClassName}>Methods to display</span>
              <FullCutFillSelectField
                value={volumeMethods}
                onChange={(e) =>
                  setVolumeMethods(e.target.value as VolumeSummaryMethods)
                }
                className={inputClassName}
              >
                {VOLUME_METHOD_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </FullCutFillSelectField>
            </label>
          </>
        )}

        {type === "boq_summary" && (
          <p className="sm:col-span-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#6B7280]">
            Uses BOQ comparison values from the Facts tab at render time. No
            numeric values are stored on this component.
          </p>
        )}

        {(type === "station_table" ||
          type === "interval_classification_table" ||
          type === "haul_plan_table") && (
          <>
            <p className="sm:col-span-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#6B7280]">
              {type === "station_table"
                ? "Renders the station-by-station volume series from the Facts tab for the chosen segment. Add stations to a segment in the Facts tab first."
                : type === "haul_plan_table"
                  ? "Pairs fill-demand intervals with nearby cut-source intervals from the chosen segment in Facts."
                  : "Classifies each station interval from Facts as cut or fill for the chosen segment."}
            </p>
            {surveySegments.length === 0 ? (
              <p className="sm:col-span-2 rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2 text-xs text-[#6B7280]">
                No survey segments yet — add one in the Facts tab.
              </p>
            ) : (
              <label className="block sm:col-span-2">
                <span className={labelClassName}>Segment</span>
                <FullCutFillSelectField
                  value={stationTableSegmentId}
                  onChange={(e) => setStationTableSegmentId(e.target.value)}
                  className={inputClassName}
                >
                  {type === "haul_plan_table" && surveySegments.length > 1 && (
                    <option value={HAUL_PLAN_ALL_SEGMENTS_ID}>
                      ช่วงที่ 1 และ ช่วงที่ 2
                    </option>
                  )}
                  {surveySegments.map((segment, index) => (
                    <option key={segment.id} value={segment.id}>
                      {segment.label.trim() || `Segment ${index + 1}`}
                    </option>
                  ))}
                </FullCutFillSelectField>
              </label>
            )}
          </>
        )}

        {type === "interval_volume_chart" && (
          <>
            <p className="sm:col-span-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#6B7280]">
              Plots interval volume per station from the Facts tab for the
              chosen segment. Add stations to a segment in the Facts tab
              first.
            </p>
            <label className="block sm:col-span-2">
              <span className={labelClassName}>Chart title</span>
              <input
                type="text"
                value={intervalVolumeChartTitle}
                onChange={(e) => setIntervalVolumeChartTitle(e.target.value)}
                className={inputClassName}
                placeholder="Interval Volume Chart — ช่วงที่ 1"
              />
            </label>
            {surveySegments.length === 0 ? (
              <p className="sm:col-span-2 rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2 text-xs text-[#6B7280]">
                No survey segments yet — add one in the Facts tab.
              </p>
            ) : (
              <label className="block sm:col-span-2">
                <span className={labelClassName}>Segment</span>
                <FullCutFillSelectField
                  value={intervalVolumeChartSegmentId}
                  onChange={(e) => setIntervalVolumeChartSegmentId(e.target.value)}
                  className={inputClassName}
                >
                  {surveySegments.map((segment, index) => (
                    <option key={segment.id} value={segment.id}>
                      {segment.label.trim() || `Segment ${index + 1}`}
                    </option>
                  ))}
                </FullCutFillSelectField>
              </label>
            )}
          </>
        )}

        {type === "ranked_interval_list" && (
          <>
            <p className="sm:col-span-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#6B7280]">
              Ranks the top 5 station-to-station intervals by cut or fill
              volume, pooled across all segments in the Facts tab.
            </p>
            <label className="block sm:col-span-2">
              <span className={labelClassName}>Metric</span>
              <FullCutFillSelectField
                value={rankedIntervalMetric}
                onChange={(e) =>
                  setRankedIntervalMetric(e.target.value as RankedIntervalMetric)
                }
                className={inputClassName}
              >
                {RANKED_INTERVAL_METRIC_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </FullCutFillSelectField>
            </label>
          </>
        )}

        {type === "signature_table" && (
          <p className="sm:col-span-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#6B7280]">
            Creates an empty sign-off table. Add name/role/date rows after
            creating this component.
          </p>
        )}

        {type === "page_break" && (
          <>
            <p className="sm:col-span-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#6B7280]">
              Starts following content on a new measured A4 page.
            </p>
            <label className="block sm:col-span-2">
              <span className={labelClassName}>
                Reason{" "}
                <span className="font-normal text-[#6B7280]">(optional)</span>
              </span>
              <input
                type="text"
                value={pageBreakReason}
                onChange={(e) => setPageBreakReason(e.target.value)}
                className={inputClassName}
              />
            </label>
          </>
        )}

        <label className="block">
          <span className={labelClassName}>Width</span>
          <FullCutFillSelectField
            value={width}
            onChange={(e) => setWidth(e.target.value as ComponentWidthVariant)}
            className={inputClassName}
          >
            {WIDTH_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </FullCutFillSelectField>
        </label>
        <label className="flex items-center gap-2 self-end pb-2">
          <input
            type="checkbox"
            checked={visible}
            onChange={(e) => setVisible(e.target.checked)}
            className="h-4 w-4 rounded border-[#D1D5DB] text-[#0869D8] focus:ring-[#0869D8]"
          />
          <span className="text-sm font-medium text-[#2B2B2B]">
            Visible in report
          </span>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="submit"
          className="rounded-xl bg-[#0869D8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0557B8]"
        >
          Add component
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-semibold text-[#2B2B2B] hover:bg-[#F3F4F6]"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function FullCutFillComponentCard({
  component,
  index,
  totalCount,
  facts,
  surveySegments,
  onChange,
  onDropAt,
}: {
  component: FullCutFillComponent;
  index: number;
  totalCount: number;
  facts: FullCutFillReportData["facts"];
  surveySegments: FullCutFillSurveySegment[];
  onChange: FullCutFillDraftChange;
  onDropAt: (event: DragEvent<HTMLElement>) => void;
}) {
  const name = componentDisplayName(component);
  const isFirst = index === 0;
  const isLast = index === totalCount - 1;
  const typeLabel = componentTypeLabel(component.type);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  function handleDelete() {
    setDeleteDialogOpen(true);
  }

  function confirmDelete() {
    onChange((prev) => deleteFullCutFillComponent(prev, component.id));
    setDeleteDialogOpen(false);
  }

  function moveWithinSection(delta: -1 | 1) {
    onChange((prev) => {
      const inSection = prev.components.filter(
        (item) => item.sectionId === component.sectionId,
      );
      const currentIndex = inSection.findIndex(
        (item) => item.id === component.id,
      );
      if (currentIndex === -1) return prev;
      return moveFullCutFillComponent(
        prev,
        component.id,
        component.sectionId,
        currentIndex + delta,
      );
    });
  }

  return (
    <div
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData(
          "application/x-nila-component-id",
          component.id,
        );
      }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={onDropAt}
      className={
        component.visible
          ? "rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4"
          : "rounded-lg border border-dashed border-[#D1D5DB] bg-white p-4 opacity-90"
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h5 className="break-words text-sm font-bold text-[#2B2B2B]">
              {name}
            </h5>
            <span className="rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-[#0557B8] ring-1 ring-[#BFDBFE]">
              {typeLabel}
            </span>
            <span
              className={
                component.visible
                  ? "rounded-md bg-[#ECFDF5] px-2 py-0.5 text-xs font-semibold text-[#008542]"
                  : "rounded-md bg-[#F3F4F6] px-2 py-0.5 text-xs font-semibold text-[#6B7280]"
              }
            >
              {component.visible ? "Visible" : "Hidden"}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => moveWithinSection(-1)}
            aria-label={`Move ${name} up`}
            className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#2B2B2B] hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Move up
          </button>
          <button
            type="button"
            disabled={isLast}
            onClick={() => moveWithinSection(1)}
            aria-label={`Move ${name} down`}
            className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#2B2B2B] hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Move down
          </button>
          <button
            type="button"
            onClick={handleDelete}
            aria-label={`Delete ${name}`}
            className="rounded-lg border border-[#FECACA] bg-white px-3 py-1.5 text-xs font-semibold text-[#EF4B4D] hover:bg-[#FEF2F2]"
          >
            Delete
          </button>
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <ComponentTypeFields
          component={component}
          facts={facts}
          surveySegments={surveySegments}
          onChange={onChange}
        />
        <label className="block">
          <span className={labelClassName}>Width</span>
          <FullCutFillSelectField
            value={component.width}
            onChange={(e) =>
              onChange((prev) =>
                updateFullCutFillComponent(prev, component.id, component.type, {
                  width: e.target.value as ComponentWidthVariant,
                }),
              )
            }
            className={inputClassName}
          >
            {WIDTH_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </FullCutFillSelectField>
        </label>
        <label className="flex items-center gap-2 self-end pb-2">
          <input
            type="checkbox"
            checked={component.visible}
            onChange={(e) =>
              onChange((prev) =>
                updateFullCutFillComponent(prev, component.id, component.type, {
                  visible: e.target.checked,
                }),
              )
            }
            className="h-4 w-4 rounded border-[#D1D5DB] text-[#0869D8] focus:ring-[#0869D8]"
          />
          <span className="text-sm font-medium text-[#2B2B2B]">
            Visible in report
          </span>
        </label>
      </div>
      {deleteDialogOpen ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0F172A]/45 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`delete-component-${component.id}`}
        >
          <div className="w-full max-w-sm rounded-[8px] bg-white p-5 shadow-xl">
            <h3
              id={`delete-component-${component.id}`}
              className="text-base font-bold text-[#1F2937]"
            >
              Delete component
            </h3>
            <p className="mt-2 text-sm leading-6 text-[#64748B]">
              &quot;{name}&quot; will be removed from this report draft.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteDialogOpen(false)}
                className="rounded-[6px] border border-[#D1D5DB] bg-white px-4 py-2 text-sm font-bold text-[#334155] hover:bg-[#F8FAFC]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-[6px] border border-[#FCA5A5] bg-[#FEE2E2] px-4 py-2 text-sm font-bold text-[#B91C1C] hover:bg-[#FECACA]"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function applyFactPreset(
  data: FullCutFillReportData,
  component: FullCutFillComponent,
  presetId: string,
): FullCutFillReportData {
  const factBinding = createComponentFactBinding(presetId);
  const parts = presetId.split(".");

  switch (component.type) {
    case "project_summary":
      return updateFullCutFillComponent(
        data,
        component.id,
        "project_summary",
        {
          content: {
            variant: (parts[1] || "project_overview") as ProjectSummaryVariant,
          },
          factBinding,
        },
      );
    case "volume_summary":
      return updateFullCutFillComponent(data, component.id, "volume_summary", {
        content: {
          methods: (parts[1] || "both") as VolumeSummaryMethods,
          metric: (parts[2] || "all") as
            | "all"
            | "cut_fill"
            | "cut"
            | "fill"
            | "net",
        },
        factBinding,
      });
    case "mass_balance_summary":
      return updateFullCutFillComponent(
        data,
        component.id,
        "mass_balance_summary",
        {
          content: component.content,
          factBinding,
        },
      );
    case "boq_summary":
      return updateFullCutFillComponent(data, component.id, "boq_summary", {
        content: {
          view: (parts[1] || "both") as
            | "both"
            | "cut"
            | "fill"
            | "difference"
            | "variance",
        },
        factBinding,
      });
    case "data_table": {
      if (presetId === "table.manual") {
        return updateFullCutFillComponent(data, component.id, "data_table", {
          content: {
            methodologyVariant: undefined,
          },
          factBinding: { presetId, mode: "manual", overrides: {} },
        });
      }
      const tablePreset = parts.slice(1).join(".") as FullCutFillPalettePreset;
      const nextInput = createPaletteComponentInput(
        "data_table",
        data.facts.surveySegments,
        tablePreset,
      );
      const nextContent = nextInput.content as Extract<
        FullCutFillComponent,
        { type: "data_table" }
      >["content"];
      const currentStyle = component.content.style;
      return updateFullCutFillComponent(data, component.id, "data_table", {
        content: {
          ...nextContent,
          style:
            currentStyle &&
            !getDataTableVisualStyleDisabledReason(nextContent, currentStyle)
              ? currentStyle
              : nextContent.style,
          methodologyVariant:
            tablePreset === "survey_setup"
              ? "setup"
              : tablePreset === "reference_volume_methodology"
                ? "reference_volume"
                : undefined,
        },
        factBinding,
      });
    }
    case "station_table":
      return updateFullCutFillComponent(data, component.id, "station_table", {
        content: { segmentId: parts.slice(1).join(".") },
        factBinding,
      });
    case "interval_volume_chart":
      return updateFullCutFillComponent(
        data,
        component.id,
        "interval_volume_chart",
        {
          content: {
            ...component.content,
            segmentId: parts.slice(1).join("."),
          },
          factBinding,
        },
      );
    case "ranked_interval_list":
      return updateFullCutFillComponent(
        data,
        component.id,
        "ranked_interval_list",
        {
          content: {
            metric: (parts[1] || "cut") as RankedIntervalMetric,
            heading: component.content.heading,
          },
          factBinding,
        },
      );
    case "haul_plan_table":
      return updateFullCutFillComponent(
        data,
        component.id,
        "haul_plan_table",
        {
          content: {
            segmentId: parts.slice(1).join("."),
            rowCount: component.content.rowCount,
          },
          factBinding,
        },
      );
    case "truck_trip_table":
    case "truck_type_comparison":
      return updateFullCutFillComponent(
        data,
        component.id,
        component.type,
        {
          content: {
            volumeMethod: (parts[1] ||
              (component.type === "truck_type_comparison"
                ? "average_end_area"
                : "surface_to_surface")) as TruckTripVolumeMethod,
          },
          factBinding,
        },
      );
    case "segmented_timeline":
      return updateFullCutFillComponent(
        data,
        component.id,
        "segmented_timeline",
        {
          content: {
            segmentId: parts.slice(1).join("."),
            deriveFromFacts: true,
          },
          factBinding,
        },
      );
    case "stat_card_group":
      if (presetId.startsWith("kpi.earthwork_distribution")) {
        const segmentId = parts.slice(2).join(".");
        return updateFullCutFillComponent(
          data,
          component.id,
          "stat_card_group",
          {
            content: {
              heading: component.content.heading || "สรุปการกระจายงานดิน",
              subheading:
                component.content.subheading ||
                surveySegmentSubheading(data.facts.surveySegments, segmentId),
              cards: [
                {
                  id: "earthwork-distribution-cut",
                  label: "ดินตัด",
                  value: "—",
                  unit: "ช่วง",
                  tag: "",
                  tone: "cut",
                },
                {
                  id: "earthwork-distribution-fill",
                  label: "ดินถม",
                  value: "—",
                  unit: "ช่วง",
                  tag: "",
                  tone: "fill",
                },
              ],
            },
            factBinding,
          },
        );
      }
      return updateFullCutFillComponent(
        data,
        component.id,
        "stat_card_group",
        {
          factBinding:
            presetId === "kpi.manual"
              ? { presetId, mode: "manual", overrides: {} }
              : factBinding,
        },
      );
    default:
      return data;
  }
}

interface OverrideField {
  key: string;
  label: string;
  value: string | number | null;
  inputType?: "text" | "number";
}

function factOverrideFields(
  component: FullCutFillComponent,
  data: FullCutFillReportData,
): OverrideField[] {
  if (component.type === "project_summary") {
    const { project } = data.facts;
    const totalDistanceKm =
      project.totalDistanceKm ?? getSurveyTotalDistanceKm(data.facts.surveySegments);
    return [
      { key: "project.projectName", label: "ชื่อโครงการ", value: project.projectName },
      { key: "project.highwayNumber", label: "หมายเลขทางหลวง", value: project.highwayNumber },
      { key: "project.province", label: "จังหวัด", value: project.province },
      {
        key: "project.totalDistanceKm",
        label: "ระยะทางรวม",
        value: totalDistanceKm,
        inputType: "number",
      },
      {
        key: "project.flightRestriction",
        label: "เขตห้ามการบิน",
        value: project.flightRestriction,
      },
      { key: "project.projectNotes", label: "หมายเหตุ", value: project.projectNotes },
    ];
  }

  if (component.type === "volume_summary") {
    if (component.content.methods === "boq_lidar_comparison") {
      const methodLabel =
        data.facts.stationCalculationMethod === "surface_to_surface"
          ? "Surface to Surface"
          : "Average End Area";
      const { cut, fill } = data.facts.boqComparison;
      const cutLidar =
        cut.lidarCutM3 ??
        (data.facts.stationCalculationMethod === "surface_to_surface"
          ? data.facts.volumes.surfaceToSurface.cutM3
          : data.facts.volumes.averageEndArea.cutM3);
      const fillLidar =
        fill.lidarFillM3 ??
        (data.facts.stationCalculationMethod === "surface_to_surface"
          ? data.facts.volumes.surfaceToSurface.fillM3
          : data.facts.volumes.averageEndArea.fillM3);
      return [
        {
          key: "boqComparison.heading",
          label: "Heading",
          value: `เปรียบเทียบข้อมูลปริมาณดินจากการสำรวจด้วย LiDAR (โดยใช้วิธี ${methodLabel}) กับ BOQ`,
        },
        { key: "boqComparison.cut.lidarCutM3", label: "LiDAR cut", value: cutLidar, inputType: "number" },
        { key: "boqComparison.cut.boqCutM3", label: "BOQ cut", value: cut.boqCutM3, inputType: "number" },
        {
          key: "boqComparison.cut.note",
          label: "Cut note",
          value: "ปริมาณดินตัดจากการคำนวณด้วย LiDAR – สัญญา",
        },
        { key: "boqComparison.fill.lidarFillM3", label: "LiDAR fill", value: fillLidar, inputType: "number" },
        { key: "boqComparison.fill.boqFillM3", label: "BOQ fill", value: fill.boqFillM3, inputType: "number" },
        {
          key: "boqComparison.fill.note",
          label: "Fill note",
          value: "ปริมาณดินถมจากการคำนวณด้วย LiDAR – สัญญา",
        },
      ];
    }
    const groups = [
      ["volumes.averageEndArea", "Average End Area", data.facts.volumes.averageEndArea],
      ["volumes.surfaceToSurface", "Surface to Surface", data.facts.volumes.surfaceToSurface],
    ] as const;
    return groups
      .filter(([prefix]) => {
        if (component.content.methods === "both") return true;
        return component.content.methods === "average_end_area"
          ? prefix.endsWith("averageEndArea")
          : prefix.endsWith("surfaceToSurface");
      })
      .flatMap(([prefix, label, values]) =>
        [
          ["heading", `${label} – title`, `สำรวจโดยใช้วิธี ${label} ในระยะ 25 เมตร`],
          ["cutM3", "ดินตัด", values.cutM3],
          ["fillM3", "ดินถม", values.fillM3],
          ["netM3", "สุทธิ", values.netM3],
          ["note", `${label} – note`, "ปริมาณที่แสดงได้รวมถนนตลอดช่วงสำรวจ"],
        ]
          .filter(([key]) => {
            const metric = String(key).replace("M3", "");
            return (
              metric === "heading" ||
              metric === "note" ||
              component.content.metric === "all" ||
              (component.content.metric === "cut_fill" &&
                (metric === "cut" || metric === "fill")) ||
              component.content.metric === metric
            );
          })
          .map(([key, metricLabel, value]) => ({
            key: `${prefix}.${key}`,
            label:
              key === "heading" || key === "note"
                ? String(metricLabel)
                : `${label} – ${metricLabel}`,
            value: value as string | number | null,
            inputType:
              key === "heading" || key === "note"
                ? "text"
                : ("number" as const),
          })),
      );
  }

  if (component.type === "boq_summary") {
    const { cut, fill } = data.facts.boqComparison;
    return [
      { key: "boqComparison.cut.lidarCutM3", label: "LiDAR cut", value: cut.lidarCutM3 },
      { key: "boqComparison.cut.boqCutM3", label: "BOQ cut", value: cut.boqCutM3 },
      { key: "boqComparison.cut.differenceM3", label: "Cut difference", value: cut.differenceM3 },
      { key: "boqComparison.fill.lidarFillM3", label: "LiDAR fill", value: fill.lidarFillM3 },
      { key: "boqComparison.fill.boqFillM3", label: "BOQ fill", value: fill.boqFillM3 },
      { key: "boqComparison.fill.differenceM3", label: "Fill difference", value: fill.differenceM3 },
    ];
  }

  if (
    component.type === "stat_card_group" &&
    (component.factBinding?.presetId === "kpi.mass_balance" ||
      inferFactPresetId(
        component.type,
        component.content as unknown as Record<string, unknown>,
      ) === "kpi.mass_balance")
  ) {
    const method = data.facts.volumes.averageEndArea;
    return [
      {
        key: "volumes.averageEndArea.cutM3",
        label: "ดินตัดสะสม",
        value: method.cutM3,
        inputType: "number",
      },
      {
        key: "volumes.averageEndArea.fillM3",
        label: "ดินถมสะสม",
        value: method.fillM3,
        inputType: "number",
      },
      {
        key: "volumes.averageEndArea.netM3",
        label: "ปริมาณสุทธิ",
        value: method.netM3,
        inputType: "number",
      },
    ];
  }

  return [];
}

function ContentSourcePanel({
  component,
  data,
  onChange,
}: {
  component: FullCutFillComponent;
  data: FullCutFillReportData;
  onChange: FullCutFillDraftChange;
}) {
  const presets = getFactBindingPresets(component, data.facts);
  const inferredPreset = inferFactPresetId(
    component.type,
    component.content as unknown as Record<string, unknown>,
  );
  const activePreset = component.factBinding?.presetId || inferredPreset;
  const [selectedPreset, setSelectedPreset] = useState(activePreset);
  const [pendingOverride, setPendingOverride] = useState<OverrideField | null>(
    null,
  );
  const [editingOverrideKey, setEditingOverrideKey] = useState<string | null>(
    null,
  );

  if (presets.length === 0) {
    return componentSupportsFactsBinding(component.type) ? (
      <section className="col-span-full w-full min-w-0 rounded-[5px] border border-[#E7D6AF] bg-[#FFF9EC] p-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A6418]">
          Missing Facts data
        </p>
        <p className="mt-1 text-xs leading-relaxed text-[#6E6655]">
          Complete the related information in Facts before binding this
          component.
        </p>
      </section>
    ) : null;
  }

  const binding =
    component.factBinding ??
    (activePreset === "kpi.manual"
      ? { presetId: activePreset, mode: "manual", overrides: {} }
      : createComponentFactBinding(activePreset));
  const isManualBinding = binding.mode === "manual";
  const overrideFields = factOverrideFields(component, data);
  const badgeClass =
    binding.mode === "customized"
      ? "bg-[#FFF7E6] text-[#8A5A00]"
      : binding.mode === "manual"
        ? "bg-[#F3F4F6] text-[#5B6470]"
        : "bg-[#EAF7EF] text-[#17663B]";

  function updateOverride(field: OverrideField, value: string) {
    const nextValue =
      field.inputType === "number"
        ? value.trim() === ""
          ? null
          : Number(value)
        : value;
    if (typeof nextValue === "number" && !Number.isFinite(nextValue)) return;
    const nextBinding: ComponentFactBinding = {
      ...binding,
      mode: "customized",
      overrides: { ...binding.overrides, [field.key]: nextValue },
    };
    onChange((prev) =>
      updateFullCutFillComponent(prev, component.id, component.type, {
        factBinding: nextBinding,
      }),
    );
  }

  function restoreOverride(key: string) {
    const nextOverrides = { ...binding.overrides };
    delete nextOverrides[key];
    onChange((prev) =>
      updateFullCutFillComponent(prev, component.id, component.type, {
        factBinding: {
          ...binding,
          mode: Object.keys(nextOverrides).length ? "customized" : "linked",
          overrides: nextOverrides,
        },
      }),
    );
    setEditingOverrideKey(null);
  }

  return (
    <>
      <section
        className="col-span-full w-full min-w-0 self-stretch overflow-hidden rounded-[5px] border border-[#BFDCCB] bg-[#F5FBF7] p-3"
        style={{ gridColumn: "1 / -1", width: "100%" }}
      >
        <div className="grid min-w-0 grid-cols-1 gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-normal text-[#28704A]">
              Content source
            </p>
            {isManualBinding ? (
              <p className="mt-1 text-xs text-[#5F6E65]">
                Manual content that can be edited freely.
              </p>
            ) : null}
          </div>
          <span className={`w-fit max-w-full px-2 py-1 text-[10px] font-bold ${badgeClass}`}>
            {factBindingStatusLabel(binding)}
          </span>
        </div>

        <label className="mt-3 block">
          <span className={labelClassName}>Information to display</span>
          <FullCutFillSelectField
            value={selectedPreset}
            onChange={(event) => setSelectedPreset(event.target.value)}
            className={inputClassName}
          >
            {presets.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </FullCutFillSelectField>
        </label>
        {selectedPreset !== activePreset ? (
          <button
            type="button"
            onClick={() =>
              onChange((prev) =>
                applyFactPreset(prev, component, selectedPreset),
              )
            }
            className="mt-3 w-full rounded-[3px] border border-[#238655] bg-[#238655] px-3 py-2 text-xs font-bold text-white hover:bg-[#1C7248]"
          >
            Apply content
          </button>
        ) : null}

        {overrideFields.length > 0 ? (
          <div className="mt-4 border-t border-[#D7E8DE] pt-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#34483C]">
                Generated values
              </p>
              {Object.keys(binding.overrides).length > 0 ? (
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) =>
                      updateFullCutFillComponent(
                        prev,
                        component.id,
                        component.type,
                        {
                          factBinding: createComponentFactBinding(activePreset),
                        },
                      ),
                    )
                  }
                  className="text-[10px] font-bold text-[#28704A]"
                >
                  Restore all
                </button>
              ) : null}
            </div>
            <div className="mt-2 space-y-2">
              {overrideFields.map((field) => {
                const hasOverride = Object.prototype.hasOwnProperty.call(
                  binding.overrides,
                  field.key,
                );
                const overrideValue = binding.overrides[field.key];
                const displayed =
                  hasOverride &&
                  (typeof overrideValue === "number" ||
                    typeof overrideValue === "string")
                    ? overrideValue
                    : field.value;
                const editing = editingOverrideKey === field.key;
                return (
                  <label key={field.key} className="block">
                    <span className="mb-1 flex items-center justify-between gap-2 text-[10px] font-semibold text-[#5C6861]">
                      {field.label}
                      {hasOverride ? (
                        <button
                          type="button"
                          onClick={() => restoreOverride(field.key)}
                          className="text-[#28704A]"
                        >
                          Restore
                        </button>
                      ) : null}
                    </span>
                    <div className="flex gap-1">
                      <input
                        type={field.inputType ?? "text"}
                        value={displayed ?? ""}
                        readOnly={!editing}
                        onChange={(event) =>
                          updateOverride(field, event.target.value)
                        }
                        className={`${inputClassName} ${
                          editing
                            ? "border-[#D59B32] bg-[#FFFDF7]"
                            : "bg-white text-[#647067]"
                        }`}
                      />
                      <button
                        type="button"
                        aria-label={
                          editing
                            ? `Finish editing ${field.label}`
                            : `Edit ${field.label}`
                        }
                        title={editing ? "Done" : "Edit"}
                        onClick={() =>
                          editing
                            ? setEditingOverrideKey(null)
                            : hasOverride
                              ? setEditingOverrideKey(field.key)
                              : setPendingOverride(field)
                        }
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[5px] border border-[#D7E1EA] bg-white text-[#6F8195] hover:bg-[#F4F8FC] hover:text-[#3D647E]"
                      >
                        {editing ? <CheckIcon /> : <PencilIcon />}
                      </button>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        ) : null}
      </section>

      {pendingOverride ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0D2235]/25 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="customize-fact-title"
        >
          <div className="w-full max-w-sm rounded-[5px] border border-[#E5D4AE] bg-white p-5">
            <p
              id="customize-fact-title"
              className="text-sm font-bold text-[#2F3732]"
            >
              Customize generated content?
            </p>
            <p className="mt-2 text-xs leading-[1.4] text-[#667069]">
              This value currently updates from Facts. Editing it creates a
              custom override for this field; other linked values will continue
              updating normally.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingOverride(null)}
                className="rounded-[5px] border border-[#D5DBD7] bg-white px-3 py-2 text-xs font-bold text-[#515C55]"
              >
                Keep linked
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingOverrideKey(pendingOverride.key);
                  setPendingOverride(null);
                }}
                className="rounded-[5px] border border-[#D5A044] bg-[#FFF7E7] px-3 py-2 text-xs font-bold text-[#7A520C]"
              >
                Customize value
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function FullCutFillComponentInspector({
  component,
  data,
  onChange,
  onDelete,
}: {
  component: FullCutFillComponent;
  data: FullCutFillReportData;
  onChange: FullCutFillDraftChange;
  onDelete?: () => void;
}) {
  const components = componentsForSection(data, component.sectionId);
  const index = components.findIndex((item) => item.id === component.id);
  const name = componentDisplayName(component);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  function moveWithinSection(delta: -1 | 1) {
    if (index === -1) return;
    onChange((prev) =>
      moveFullCutFillComponent(
        prev,
        component.id,
        component.sectionId,
        index + delta,
      ),
    );
  }

  function handleDelete() {
    if (onDelete) {
      onDelete();
      return;
    }
    setDeleteDialogOpen(true);
  }

  function confirmDelete() {
    onChange((prev) => deleteFullCutFillComponent(prev, component.id));
    setDeleteDialogOpen(false);
  }

  return (
    <aside
      className="fcf-component-inspector flex min-h-full w-full min-w-0 flex-col overflow-x-hidden bg-white"
      aria-label={`Edit ${name}`}
    >
      <div className="p-3">
        <p className="text-[10px] font-bold uppercase tracking-normal text-[#008542]">
          Selected widget
        </p>
        <h3 className="mt-1 break-words text-sm font-bold text-[#2B2B2B]">
          {name}
        </h3>
        <div className="mt-2 grid w-full grid-cols-2 gap-2">
          <button
            type="button"
            disabled={index <= 0}
            onClick={() => moveWithinSection(-1)}
            className="fcf-inspector-move-button flex h-8 min-w-0 items-center justify-center gap-1.5 rounded-[5px] border border-[#D1D5DB] px-2 text-[#2B2B2B] hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span aria-hidden="true">↑</span>
            <span>Move up</span>
          </button>
          <button
            type="button"
            disabled={index === -1 || index >= components.length - 1}
            onClick={() => moveWithinSection(1)}
            className="fcf-inspector-move-button flex h-8 min-w-0 items-center justify-center gap-1.5 rounded-[5px] border border-[#D1D5DB] px-2 text-[#2B2B2B] hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span aria-hidden="true">↓</span>
            <span>Move down</span>
          </button>
        </div>
      </div>

      <div className="fcf-inspector-content flex min-h-0 w-full min-w-0 flex-1 flex-col p-3 pt-1">
        <div
          className="grid w-full min-w-0 gap-3"
          style={{
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          }}
        >
          <ContentSourcePanel
            key={component.id}
            component={component}
            data={data}
            onChange={onChange}
          />
          <ComponentTypeFields
            component={component}
            facts={data.facts}
            surveySegments={data.facts.surveySegments}
            onChange={onChange}
          />
        </div>
        <div className="sticky bottom-0 mt-auto bg-white pb-3 pt-4">
          <button
            type="button"
            onClick={handleDelete}
            className="w-full rounded-[5px] border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2.5 text-[10px] font-bold text-[#D9363E] transition hover:bg-[#FEE2E2]"
          >
            Delete widget
          </button>
        </div>
      </div>
      {deleteDialogOpen ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0F172A]/45 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`delete-inspector-component-${component.id}`}
        >
          <div className="w-full max-w-sm rounded-[8px] bg-white p-5 shadow-xl">
            <h3
              id={`delete-inspector-component-${component.id}`}
              className="text-base font-bold text-[#1F2937]"
            >
              Delete widget
            </h3>
            <p className="mt-2 text-sm leading-6 text-[#64748B]">
              &quot;{name}&quot; will be removed from this report draft.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteDialogOpen(false)}
                className="rounded-[6px] border border-[#D1D5DB] bg-white px-4 py-2 text-sm font-bold text-[#334155] hover:bg-[#F8FAFC]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-[6px] border border-[#FCA5A5] bg-[#FEE2E2] px-4 py-2 text-sm font-bold text-[#B91C1C] hover:bg-[#FECACA]"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </aside>
  );
}

function ComponentTypeFields({
  component,
  facts,
  surveySegments,
  onChange,
}: {
  component: FullCutFillComponent;
  facts: FullCutFillReportData["facts"];
  surveySegments: FullCutFillSurveySegment[];
  onChange: FullCutFillDraftChange;
}) {
  function massBalanceSegmentSubheading(segmentId: string): string {
    const index = surveySegments.findIndex((segment) => segment.id === segmentId);
    const segment = index === -1 ? surveySegments[0] : surveySegments[index];
    if (!segment) return "";
    const label = segment.label.trim() || `ช่วงที่ ${index + 1 || 1}`;
    return `${label}: กิโลเมตร ${segment.startStation.trim() || "—"} – ${
      segment.endStation.trim() || "—"
    }`;
  }

  if (
    component.type === "volume_summary" ||
    component.type === "boq_summary"
  ) {
    return null;
  }

  function statCardGroupTextDefaults(): {
    heading: string;
    subheading: string;
  } {
    if (component.type !== "stat_card_group") {
      return { heading: "", subheading: "" };
    }

    const presetId = component.factBinding?.presetId ?? "";
    if (presetId.startsWith("kpi.earthwork_distribution")) {
      const segmentId = presetId.split(".").slice(2).join(".");
      return {
        heading: "สรุปการกระจายงานดิน",
        subheading: surveySegmentSubheading(surveySegments, segmentId),
      };
    }

    if (presetId === "kpi.mass_balance") {
      return {
        heading: "ผลรวม ณ กิโลเมตร สุดท้าย (อ้างอิงวิธี Average End Area)",
        subheading: "",
      };
    }

    return { heading: "", subheading: "" };
  }

  switch (component.type) {
    case "interval_volume_chart":
      return (
        <>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Chart title</span>
            <input
              type="text"
              value={component.content.title ?? ""}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(
                    prev,
                    component.id,
                    "interval_volume_chart",
                    {
                      content: { title: e.target.value },
                    },
                  ),
                )
              }
              className={inputClassName}
              placeholder="Interval Volume Chart — ช่วงที่ 1"
            />
          </label>
        </>
      );
    case "heading":
      return (
        <>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Heading text</span>
            <input
              type="text"
              value={component.content.text}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "heading", {
                    content: { text: e.target.value },
                  }),
                )
              }
              className={inputClassName}
            />
          </label>
          <label className="block">
            <span className={labelClassName}>Heading level</span>
            <FullCutFillSelectField
              value={component.content.level}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "heading", {
                    content: {
                      level: Number(e.target.value) as 1 | 2 | 3,
                    },
                  }),
                )
              }
              className={inputClassName}
            >
              <option value={1}>Level 1</option>
              <option value={2}>Level 2</option>
              <option value={3}>Level 3</option>
            </FullCutFillSelectField>
          </label>
          <label className="block">
            <span className={labelClassName}>Font weight</span>
            <FullCutFillSelectField
              value={component.content.fontWeight}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "heading", {
                    content: {
                      fontWeight: e.target
                        .value as HeadingContent["fontWeight"],
                    },
                  }),
                )
              }
              className={inputClassName}
            >
              <option value="normal">Regular</option>
              <option value="medium">Medium</option>
              <option value="semibold">Semi bold</option>
              <option value="bold">Bold</option>
            </FullCutFillSelectField>
          </label>
        </>
      );
    case "narrative":
      return (
        <label className="block sm:col-span-2">
          <span className={labelClassName}>Free text (Markdown)</span>
          <span className="mb-1 block text-xs text-[#6B7280]">
            Supports headings, bullets, **bold**, *italic*, and links.
          </span>
          <textarea
            value={component.content.body}
            onChange={(e) =>
              onChange((prev) =>
                updateFullCutFillComponent(prev, component.id, "narrative", {
                  content: { body: e.target.value },
                }),
              )
            }
            rows={4}
            className={inputClassName}
          />
        </label>
      );
    case "text_panel":
      return (
        <>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Title</span>
            <input
              type="text"
              value={component.content.title}
              onChange={(event) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "text_panel", {
                    content: { title: event.target.value },
                  }),
                )
              }
              className={inputClassName}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Body</span>
            <textarea
              value={component.content.body}
              onChange={(event) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "text_panel", {
                    content: { body: event.target.value },
                  }),
                )
              }
              rows={7}
              className={inputClassName}
            />
          </label>
        </>
      );
    case "note":
    case "finding":
    case "recommendation": {
      const type = component.type;
      return (
        <>
          {type !== "note" ? (
            <label className="block sm:col-span-2">
              <span className={labelClassName}>
                Number override{" "}
                <span className="font-normal text-[#64748B]">
                  (leave blank for automatic)
                </span>
              </span>
              <input
                type="text"
                value={component.content.numberLabel ?? ""}
                onChange={(e) =>
                  onChange((prev) =>
                    updateFullCutFillComponent(prev, component.id, type, {
                      content: { numberLabel: e.target.value },
                    }),
                  )
                }
                placeholder="Automatic"
                className={inputClassName}
              />
            </label>
          ) : null}
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Title</span>
            <input
              type="text"
              value={component.content.title}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, type, {
                    content: { title: e.target.value },
                  }),
                )
              }
              className={inputClassName}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Body</span>
            <textarea
              value={component.content.body}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, type, {
                    content: { body: e.target.value },
                  }),
                )
              }
              rows={4}
              className={inputClassName}
            />
          </label>
        </>
      );
    }
    case "figure":
      return (
        <>
          <div className="sm:col-span-2">
            <ImageUploadField
              label="Figure image"
              value={component.content.url}
              onChange={(dataUrl) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "figure", {
                    // Replacing or removing the image clears the previous
                    // durable references so the old asset cannot resurface.
                    content: { url: dataUrl, storagePath: "", assetId: "" },
                  }),
                )
              }
              hint="PNG, JPG, or WebP. Replace or remove the image at any time."
            />
          </div>
          <label className="block">
            <span className={labelClassName}>Figure label</span>
            <input
              type="text"
              value={component.content.figureLabel}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "figure", {
                    content: { figureLabel: e.target.value },
                  }),
                )
              }
              className={inputClassName}
            />
          </label>
          <label className="block">
            <span className={labelClassName}>Display mode</span>
            <FullCutFillSelectField
              value={component.content.displayMode}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "figure", {
                    content: {
                      displayMode: e.target.value as FigureDisplayMode,
                    },
                  }),
                )
              }
              className={inputClassName}
            >
              {FIGURE_DISPLAY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </FullCutFillSelectField>
          </label>
          <label className="block">
            <span className={labelClassName}>Caption placement</span>
            <FullCutFillSelectField
              value={component.content.captionPlacement ?? "bottom"}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "figure", {
                    content: {
                      captionPlacement:
                        e.target.value as FigureCaptionPlacement,
                    },
                  }),
                )
              }
              className={inputClassName}
            >
              {FIGURE_CAPTION_PLACEMENT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </FullCutFillSelectField>
          </label>
          <label className="block">
            <span className={labelClassName}>Frame height (mm)</span>
            <ScrubbableNumberInput
              min={24}
              max={220}
              step={1}
              value={component.content.frameHeightMm}
              placeholder="Automatic"
              ariaLabel="Frame height in millimeters"
              onChange={(frameHeightMm) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "figure", {
                    content: {
                      frameHeightMm,
                    },
                  }),
                )
              }
            />
          </label>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Caption</span>
            <textarea
              value={component.content.caption}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "figure", {
                    content: { caption: e.target.value },
                  }),
                )
              }
              rows={2}
              className={inputClassName}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Alt text</span>
            <input
              type="text"
              value={component.content.alt}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "figure", {
                    content: { alt: e.target.value },
                  }),
                )
              }
              className={inputClassName}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Credit</span>
            <input
              type="text"
              value={component.content.credit}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "figure", {
                    content: { credit: e.target.value },
                  }),
                )
              }
              className={inputClassName}
            />
          </label>
        </>
      );
    case "project_summary": {
      const extraFigures = component.content.figures.filter(
        (figure) =>
          !surveySegments.some((segment) => segment.id === figure.segmentId),
      );
      const toCoordinateValue = (raw: string) => {
        const trimmed = raw.trim();
        if (!trimmed) return null;
        const numeric = Number(trimmed);
        return Number.isFinite(numeric) ? numeric : null;
      };
      const updateSegmentCoordinate = (
        segmentId: string,
        key:
          | "startLatitude"
          | "startLongitude"
          | "endLatitude"
          | "endLongitude",
        raw: string,
      ) => {
        const value = toCoordinateValue(raw);
        onChange((prev) => ({
          ...prev,
          facts: {
            ...prev.facts,
            surveySegments: prev.facts.surveySegments.map((segment) =>
              segment.id === segmentId ? { ...segment, [key]: value } : segment,
            ),
          },
        }));
      };
      const addSummaryFigure = () => {
        const nextIndex = extraFigures.length + 1;
        onChange((prev) =>
          updateFullCutFillComponent(prev, component.id, "project_summary", {
            content: {
              figures: [
                ...component.content.figures,
                {
                  id: createFullCutFillId("summary-figure"),
                  segmentId: "",
                  figure: {
                    assetId: "",
                    storagePath: "",
                    url: "",
                    alt: "",
                    caption: "",
                    figureLabel: `รูปภาพเพิ่มเติม ${nextIndex}`,
                    credit: "",
                    displayMode: "contain",
                    captionPlacement: "bottom",
                    frameHeightMm: 58,
                  },
                },
              ],
            },
          }),
        );
      };
      return (
        <>
          <div className="sm:col-span-2 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className={labelClassName}>พิกัดช่วงสำรวจ</p>
                <p className="text-xs leading-relaxed text-[#6B7280]">
                  ใช้แสดง Latitude / Longitude ใต้กิโลเมตรเริ่มต้นและสิ้นสุด
                </p>
              </div>
            </div>
            {surveySegments.length === 0 ? (
              <p className="border border-dashed border-[#D1D5DB] px-3 py-3 text-xs text-[#6B7280]">
                เพิ่มช่วงสำรวจในข้อมูลโครงการก่อนจึงจะใส่พิกัดได้
              </p>
            ) : (
              surveySegments.map((segment, index) => (
                <div
                  key={segment.id}
                  className="grid gap-3 rounded-[5px] border border-[#D8E1DB] bg-white p-3 sm:grid-cols-2"
                >
                  <p className="text-sm font-bold text-[#2B2B2B] sm:col-span-2">
                    {segment.label || `ช่วงที่ ${index + 1}`}
                  </p>
                  <label className="block">
                    <span className={labelClassName}>Start latitude</span>
                    <input
                      type="number"
                      step="any"
                      value={segment.startLatitude ?? ""}
                      placeholder="14.874947"
                      onChange={(event) =>
                        updateSegmentCoordinate(
                          segment.id,
                          "startLatitude",
                          event.target.value,
                        )
                      }
                      className={inputClassName}
                    />
                  </label>
                  <label className="block">
                    <span className={labelClassName}>Start longitude</span>
                    <input
                      type="number"
                      step="any"
                      value={segment.startLongitude ?? ""}
                      placeholder="105.092980"
                      onChange={(event) =>
                        updateSegmentCoordinate(
                          segment.id,
                          "startLongitude",
                          event.target.value,
                        )
                      }
                      className={inputClassName}
                    />
                  </label>
                  <label className="block">
                    <span className={labelClassName}>End latitude</span>
                    <input
                      type="number"
                      step="any"
                      value={segment.endLatitude ?? ""}
                      placeholder="14.874947"
                      onChange={(event) =>
                        updateSegmentCoordinate(
                          segment.id,
                          "endLatitude",
                          event.target.value,
                        )
                      }
                      className={inputClassName}
                    />
                  </label>
                  <label className="block">
                    <span className={labelClassName}>End longitude</span>
                    <input
                      type="number"
                      step="any"
                      value={segment.endLongitude ?? ""}
                      placeholder="105.092980"
                      onChange={(event) =>
                        updateSegmentCoordinate(
                          segment.id,
                          "endLongitude",
                          event.target.value,
                        )
                      }
                      className={inputClassName}
                    />
                  </label>
                </div>
              ))
            )}
          </div>
          <div className="sm:col-span-2 space-y-3">
            <div>
              <p className={labelClassName}>
                รูปภาพ Project summary
              </p>
              <p className="text-xs leading-relaxed text-[#6B7280]">
                เพิ่มรูปตามช่วงสำรวจหรือรูปเพิ่มเติมได้
                และปรับความสูงของกรอบรูปได้เป็นมิลลิเมตร
              </p>
            </div>
            {surveySegments.map((segment, index) => {
              const item = component.content.figures.find(
                (figure) => figure.segmentId === segment.id,
              );
              if (!item) {
                return (
                  <div
                    key={segment.id}
                    className="rounded-[5px] border border-[#D8E1DB] bg-white p-3"
                  >
                    <p className="mb-2 text-sm font-bold text-[#2B2B2B]">
                      {segment.label || `ช่วงที่ ${index + 1}`}
                    </p>
                    <ImageUploadField
                      label={`Upload ${segment.label || `ช่วงที่ ${index + 1}`}`}
                      value=""
                      onChange={(url) =>
                        onChange((prev) =>
                          updateFullCutFillComponent(
                            prev,
                            component.id,
                            "project_summary",
                            {
                              content: {
                                figures: [
                                  ...component.content.figures,
                                  {
                                    id: createFullCutFillId("summary-figure"),
                                    segmentId: segment.id,
                                    figure: {
                                      assetId: "",
                                      storagePath: "",
                                      url,
                                      alt: "",
                                      caption: "",
                                      figureLabel:
                                        segment.label || `ช่วงที่ ${index + 1}`,
                                      credit: "",
                                      displayMode: "contain",
                                      captionPlacement: "bottom",
                                      frameHeightMm: 58,
                                    },
                                  },
                                ],
                              },
                            },
                          ),
                        )
                      }
                      previewClassName="h-36 w-full"
                      objectFit="contain"
                    />
                    <label className="mt-3 block">
                      <span className={labelClassName}>Frame height (mm)</span>
                      <ScrubbableNumberInput
                        min={24}
                        max={220}
                        value={58}
                        ariaLabel={`Frame height for ${segment.label || `survey segment ${index + 1}`}`}
                        onChange={(value) => {
                          const frameHeightMm = value ?? 58;
                          onChange((prev) =>
                            updateFullCutFillComponent(
                              prev,
                              component.id,
                              "project_summary",
                              {
                                content: {
                                  figures: [
                                    ...component.content.figures,
                                    {
                                      id: createFullCutFillId("summary-figure"),
                                      segmentId: segment.id,
                                      figure: {
                                        assetId: "",
                                        storagePath: "",
                                        url: "",
                                        alt: "",
                                        caption: "",
                                        figureLabel:
                                          segment.label ||
                                          `ช่วงที่ ${index + 1}`,
                                        credit: "",
                                        displayMode: "contain",
                                        captionPlacement: "bottom",
                                        frameHeightMm,
                                      },
                                    },
                                  ],
                                },
                              },
                            ),
                          );
                        }}
                      />
                    </label>
                  </div>
                );
              }
              return (
                <div
                  key={item.id}
                  className="grid gap-3 rounded-[5px] border border-[#D8E1DB] bg-white p-3 sm:grid-cols-2"
                >
                  <div className="sm:col-span-2 flex items-center justify-between gap-3">
                    <p className="text-sm font-bold text-[#2B2B2B]">
                      {segment.label || `ช่วงที่ ${index + 1}`}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) =>
                          updateFullCutFillComponent(
                            prev,
                            component.id,
                            "project_summary",
                            {
                              content: {
                                figures: component.content.figures.filter(
                                  (figure) => figure.id !== item.id,
                                ),
                              },
                            },
                          ),
                        )
                      }
                      className="text-xs font-semibold text-[#D9363E]"
                    >
                      Remove
                    </button>
                  </div>
                  <ImageUploadField
                    label="Image"
                    value={item.figure.url}
                    onChange={(url) =>
                      onChange((prev) =>
                        updateFullCutFillComponent(
                          prev,
                          component.id,
                          "project_summary",
                          {
                            content: {
                              figures: component.content.figures.map((figure) =>
                                figure.id === item.id
                                  ? {
                                      ...figure,
                                      figure: {
                                        ...figure.figure,
                                        url,
                                        storagePath: "",
                                        assetId: "",
                                      },
                                    }
                                  : figure,
                              ),
                            },
                          },
                        ),
                      )
                    }
                    previewClassName="h-36 w-full"
                    objectFit="contain"
                  />
                  <div className="space-y-3">
                    <label className="block">
                      <span className={labelClassName}>Label</span>
                      <input
                        value={item.figure.figureLabel}
                        onChange={(event) =>
                          onChange((prev) =>
                            updateFullCutFillComponent(
                              prev,
                              component.id,
                              "project_summary",
                              {
                                content: {
                                  figures: component.content.figures.map(
                                    (figure) =>
                                      figure.id === item.id
                                        ? {
                                            ...figure,
                                            figure: {
                                              ...figure.figure,
                                              figureLabel: event.target.value,
                                            },
                                          }
                                        : figure,
                                  ),
                                },
                              },
                            ),
                          )
                        }
                        className={inputClassName}
                      />
                    </label>
                    <label className="block">
                      <span className={labelClassName}>Frame height (mm)</span>
                      <ScrubbableNumberInput
                        min={24}
                        max={220}
                        value={item.figure.frameHeightMm}
                        placeholder="Automatic"
                        ariaLabel={`Frame height for ${segment.label || item.figure.figureLabel || "Project summary image"}`}
                        onChange={(frameHeightMm) => {
                          onChange((prev) =>
                            updateFullCutFillComponent(
                              prev,
                              component.id,
                              "project_summary",
                              {
                                content: {
                                  figures: component.content.figures.map(
                                    (figure) =>
                                      figure.id === item.id
                                        ? {
                                            ...figure,
                                            figure: {
                                              ...figure.figure,
                                              frameHeightMm,
                                            },
                                          }
                                        : figure,
                                  ),
                                },
                              },
                            ),
                          );
                        }}
                      />
                    </label>
                  </div>
                </div>
              );
            })}
            {surveySegments.length === 0 ? (
              <p className="border border-dashed border-[#D1D5DB] px-3 py-3 text-xs text-[#6B7280]">
                เพิ่มช่วงสำรวจในข้อมูลโครงการก่อนจึงจะเพิ่มรูปแยกตามช่วงได้
              </p>
            ) : null}
            {extraFigures.map((item, index) => (
              <div
                key={item.id}
                className="grid gap-3 rounded-[5px] border border-[#D8E1DB] bg-white p-3 sm:grid-cols-2"
              >
                <div className="sm:col-span-2 flex items-center justify-between gap-3">
                  <p className="text-sm font-bold text-[#2B2B2B]">
                    {item.figure.figureLabel || `รูปภาพเพิ่มเติม ${index + 1}`}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) =>
                        updateFullCutFillComponent(
                          prev,
                          component.id,
                          "project_summary",
                          {
                            content: {
                              figures: component.content.figures.filter(
                                (figure) => figure.id !== item.id,
                              ),
                            },
                          },
                        ),
                      )
                    }
                    className="text-xs font-semibold text-[#D9363E]"
                  >
                    Remove
                  </button>
                </div>
                <ImageUploadField
                  label="Image"
                  value={item.figure.url}
                  onChange={(url) =>
                    onChange((prev) =>
                      updateFullCutFillComponent(
                        prev,
                        component.id,
                        "project_summary",
                        {
                          content: {
                            figures: component.content.figures.map((figure) =>
                              figure.id === item.id
                                ? {
                                    ...figure,
                                    figure: {
                                      ...figure.figure,
                                      url,
                                      storagePath: "",
                                      assetId: "",
                                    },
                                  }
                                : figure,
                            ),
                          },
                        },
                      ),
                    )
                  }
                  previewClassName="h-36 w-full"
                  objectFit="contain"
                />
                <div className="space-y-3">
                  <label className="block">
                    <span className={labelClassName}>Label</span>
                    <input
                      value={item.figure.figureLabel}
                      onChange={(event) =>
                        onChange((prev) =>
                          updateFullCutFillComponent(
                            prev,
                            component.id,
                            "project_summary",
                            {
                              content: {
                                figures: component.content.figures.map(
                                  (figure) =>
                                    figure.id === item.id
                                      ? {
                                          ...figure,
                                          figure: {
                                            ...figure.figure,
                                            figureLabel: event.target.value,
                                          },
                                        }
                                      : figure,
                                ),
                              },
                            },
                          ),
                        )
                      }
                      className={inputClassName}
                    />
                  </label>
                  <label className="block">
                    <span className={labelClassName}>Frame height (mm)</span>
                    <ScrubbableNumberInput
                      min={24}
                      max={220}
                      value={item.figure.frameHeightMm}
                      placeholder="Automatic"
                      ariaLabel={`Frame height for ${item.figure.figureLabel || "Project summary image"}`}
                      onChange={(frameHeightMm) => {
                        onChange((prev) =>
                          updateFullCutFillComponent(
                            prev,
                            component.id,
                            "project_summary",
                            {
                              content: {
                                figures: component.content.figures.map(
                                  (figure) =>
                                    figure.id === item.id
                                      ? {
                                          ...figure,
                                          figure: {
                                            ...figure.figure,
                                            frameHeightMm,
                                          },
                                        }
                                      : figure,
                                ),
                              },
                            },
                          ),
                        );
                      }}
                    />
                  </label>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={addSummaryFigure}
              className="inline-flex h-8 items-center justify-center rounded-[5px] border border-[#0F5E9C] bg-white px-3 text-xs font-semibold text-[#0F5E9C] transition hover:bg-[#EFF6FF]"
            >
              + Add image
            </button>
          </div>
        </>
      );
    }
    case "mass_balance_summary":
      return (
        <>
          <p className="sm:col-span-2 rounded-[5px] border border-[#FBBF24] bg-[#FFFBEB] px-3 py-2 text-xs leading-relaxed text-[#92400E]">
            Automated values are calculated from Facts. Editing these fields
            only changes the displayed text labels.
          </p>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Survey segment</span>
            <FullCutFillSelectField
              value={component.content.segmentId || surveySegments[0]?.id || ""}
              onChange={(e) => {
                const segmentId = e.target.value;
                onChange((prev) =>
                  updateFullCutFillComponent(
                    prev,
                    component.id,
                    "mass_balance_summary",
                    {
                      content: {
                        segmentId,
                        subheading: massBalanceSegmentSubheading(segmentId),
                      },
                    },
                  ),
                );
              }}
              className={inputClassName}
            >
              {surveySegments.length === 0 ? (
                <option value="">No survey segments</option>
              ) : null}
              {surveySegments.map((segment, index) => (
                <option key={segment.id} value={segment.id}>
                  {segment.label.trim() || `ช่วงที่ ${index + 1}`}
                </option>
              ))}
            </FullCutFillSelectField>
          </label>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Heading</span>
            <input
              type="text"
              value={component.content.heading ?? ""}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(
                    prev,
                    component.id,
                    "mass_balance_summary",
                    { content: { heading: e.target.value } },
                  ),
                )
              }
              className={inputClassName}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Subheading</span>
            <input
              type="text"
              value={component.content.subheading ?? ""}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(
                    prev,
                    component.id,
                    "mass_balance_summary",
                    { content: { subheading: e.target.value } },
                  ),
                )
              }
              className={inputClassName}
            />
          </label>
          {(
            [
              ["cutLabel", "Cut card label"],
              ["fillLabel", "Fill card label"],
              ["netLabel", "Net card label"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="block sm:col-span-2">
              <span className={labelClassName}>{label}</span>
              <input
                type="text"
                value={component.content[key] ?? ""}
                onChange={(e) =>
                  onChange((prev) =>
                    updateFullCutFillComponent(
                      prev,
                      component.id,
                      "mass_balance_summary",
                      { content: { [key]: e.target.value } },
                    ),
                  )
                }
                className={inputClassName}
              />
            </label>
          ))}
        </>
      );
    case "earthwork_movement_flow":
      return (
        <>
          <p className="sm:col-span-2 rounded-[5px] border border-[#FBBF24] bg-[#FFFBEB] px-3 py-2 text-xs leading-relaxed text-[#92400E]">
            Automated values are calculated from Facts. Editing these fields
            only changes the displayed text labels and descriptions.
          </p>
          {(
            [
              ["cutTitle", "Cut source title", "input"],
              ["cutDescription", "Cut source description", "textarea"],
              ["movementTitle", "Movement title", "input"],
              ["movementDescription", "Movement description", "textarea"],
              ["fillTitle", "Fill area title", "input"],
              ["fillDescription", "Fill area description", "textarea"],
            ] as const
          ).map(([key, label, control]) => (
            <label key={key} className="block sm:col-span-2">
              <span className={labelClassName}>{label}</span>
              {control === "textarea" ? (
                <textarea
                  rows={3}
                  value={component.content[key] ?? ""}
                  onChange={(e) =>
                    onChange((prev) =>
                      updateFullCutFillComponent(
                        prev,
                        component.id,
                        "earthwork_movement_flow",
                        { content: { [key]: e.target.value } },
                      ),
                    )
                  }
                  className={inputClassName}
                />
              ) : (
                <input
                  type="text"
                  value={component.content[key] ?? ""}
                  onChange={(e) =>
                    onChange((prev) =>
                      updateFullCutFillComponent(
                        prev,
                        component.id,
                        "earthwork_movement_flow",
                        { content: { [key]: e.target.value } },
                      ),
                    )
                  }
                  className={inputClassName}
                />
              )}
            </label>
          ))}
        </>
      );
    case "earthwork_balance_overview":
      return (
        <>
          <p className="sm:col-span-2 rounded-[5px] border border-[#FBBF24] bg-[#FFFBEB] px-3 py-2 text-xs leading-relaxed text-[#92400E]">
            Automated values are calculated from Facts. Editing these fields
            only changes the displayed text labels and explanation.
          </p>
          {(
            [
              ["title", "Title", "input"],
              ["body", "Explanation", "textarea"],
              ["cutLabel", "Cut card label", "input"],
              ["fillLabel", "Fill card label", "input"],
              ["netLabel", "Net card label", "input"],
            ] as const
          ).map(([key, label, control]) => (
            <label key={key} className="block sm:col-span-2">
              <span className={labelClassName}>{label}</span>
              {control === "textarea" ? (
                <textarea
                  rows={5}
                  value={component.content[key] ?? ""}
                  onChange={(e) =>
                    onChange((prev) =>
                      updateFullCutFillComponent(
                        prev,
                        component.id,
                        "earthwork_balance_overview",
                        { content: { [key]: e.target.value } },
                      ),
                    )
                  }
                  className={inputClassName}
                />
              ) : (
                <input
                  type="text"
                  value={component.content[key] ?? ""}
                  onChange={(e) =>
                    onChange((prev) =>
                      updateFullCutFillComponent(
                        prev,
                        component.id,
                        "earthwork_balance_overview",
                        { content: { [key]: e.target.value } },
                      ),
                    )
                  }
                  className={inputClassName}
                />
              )}
            </label>
          ))}
          <span className="sm:col-span-2 text-[10px] leading-relaxed text-[#6B7280]">
            Use **bold** in the explanation to emphasize generated narrative
            values such as the ratio.
          </span>
        </>
      );
    case "ranked_interval_list":
      return (
        <>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Heading</span>
            <input
              type="text"
              value={component.content.heading ?? ""}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(
                    prev,
                    component.id,
                    "ranked_interval_list",
                    { content: { heading: e.target.value } },
                  ),
                )
              }
              className={inputClassName}
            />
            <span className="mt-1 block text-[10px] leading-relaxed text-[#6B7280]">
              Use **bold** around the phrase that should use the metric color.
            </span>
          </label>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Metric</span>
            <FullCutFillSelectField
              value={component.content.metric}
              onChange={(e) => {
                const metric = e.target.value as RankedIntervalMetric;
                onChange((prev) =>
                  updateFullCutFillComponent(
                    prev,
                    component.id,
                    "ranked_interval_list",
                    {
                      content: {
                        metric,
                        heading: component.content.heading?.trim()
                          ? component.content.heading
                          : metric === "cut"
                            ? "จัดอันดับจาก **ปริมาณดินตัด** ที่เกิดขึ้นในแต่ละช่วงกิโลเมตร"
                            : "จัดอันดับจาก **ปริมาณดินถม** ที่เกิดขึ้นในแต่ละช่วงกิโลเมตร",
                      },
                    },
                  ),
                );
              }}
              className={inputClassName}
            >
              {RANKED_INTERVAL_METRIC_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </FullCutFillSelectField>
          </label>
        </>
      );
    case "truck_trip_table":
      return (
        <>
          <p className="sm:col-span-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#6B7280]">
            Estimated trips use ceil(volume / capacity). Cut and fill volumes
            are read from Facts and are not copied into this component.
          </p>
          <label className="block">
            <span className={labelClassName}>Truck type</span>
            <input
              type="text"
              value={component.content.truckType}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(
                    prev,
                    component.id,
                    "truck_trip_table",
                    { content: { truckType: e.target.value } },
                  ),
                )
              }
              className={inputClassName}
            />
          </label>
          <label className="block">
            <span className={labelClassName}>Capacity (m³ / trip)</span>
            <input
              type="number"
              min="0"
              step="any"
              value={component.content.capacityM3 ?? ""}
              onChange={(e) => {
                const value = e.target.value;
                onChange((prev) =>
                  updateFullCutFillComponent(
                    prev,
                    component.id,
                    "truck_trip_table",
                    {
                      content: {
                        capacityM3:
                          value.trim() && Number(value) > 0
                            ? Number(value)
                            : null,
                      },
                    },
                  ),
                );
              }}
              className={inputClassName}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Volume source</span>
            <FullCutFillSelectField
              value={component.content.volumeMethod}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(
                    prev,
                    component.id,
                    "truck_trip_table",
                    {
                      content: {
                        volumeMethod:
                          e.target.value as TruckTripVolumeMethod,
                      },
                    },
                  ),
                )
              }
              className={inputClassName}
            >
              <option value="surface_to_surface">Surface to Surface</option>
              <option value="average_end_area">Average End Area</option>
            </FullCutFillSelectField>
          </label>
        </>
      );
    case "truck_type_comparison":
      return (
        <>
          <p className="sm:col-span-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#6B7280]">
            Compares estimated trip counts across standard truck capacities.
            Cut and fill volumes are read from Facts.
          </p>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Volume source</span>
            <FullCutFillSelectField
              value={component.content.volumeMethod}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(
                    prev,
                    component.id,
                    "truck_type_comparison",
                    {
                      content: {
                        volumeMethod:
                          e.target.value as TruckTripVolumeMethod,
                      },
                    },
                  ),
                )
              }
              className={inputClassName}
            >
              <option value="average_end_area">Average End Area</option>
              <option value="surface_to_surface">Surface to Surface</option>
            </FullCutFillSelectField>
          </label>
        </>
      );
    case "haul_plan_table":
      return (
        <>
          <p className="sm:col-span-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#6B7280]">
            Automated values are derived from consecutive station intervals in
            Facts. Fill-demand intervals are matched with nearby cut-source
            intervals.
          </p>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Survey segment</span>
            <FullCutFillSelectField
              value={component.content.segmentId}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(
                    prev,
                    component.id,
                    "haul_plan_table",
                    {
                      content: {
                        segmentId: e.target.value,
                        rowCount: component.content.rowCount,
                      },
                    },
                  ),
                )
              }
              className={inputClassName}
            >
              {surveySegments.length > 1 && (
                <option value={HAUL_PLAN_ALL_SEGMENTS_ID}>
                  ช่วงที่ 1 และ ช่วงที่ 2
                </option>
              )}
              {surveySegments.map((segment, index) => (
                <option key={segment.id} value={segment.id}>
                  {segment.label.trim() || `Segment ${index + 1}`}
                </option>
              ))}
            </FullCutFillSelectField>
          </label>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Rows to display</span>
            <input
              type="number"
              min="1"
              max="8"
              step="1"
              value={component.content.rowCount ?? 3}
              onChange={(e) => {
                const rowCount = Number(e.target.value);
                onChange((prev) =>
                  updateFullCutFillComponent(
                    prev,
                    component.id,
                    "haul_plan_table",
                    {
                      content: {
                        segmentId: component.content.segmentId,
                        rowCount: Number.isFinite(rowCount)
                          ? Math.max(1, Math.min(8, Math.round(rowCount)))
                          : 3,
                      },
                    },
                  ),
                );
              }}
              className={inputClassName}
            />
          </label>
        </>
      );
    case "stat_card_group": {
      const isAutomated =
        component.factBinding?.presetId !== undefined &&
        component.factBinding.presetId !== "kpi.manual";

      if (!isAutomated) {
        return (
          <FullCutFillAdvancedComponentEditor
            component={component}
            facts={facts}
            surveySegments={surveySegments}
            onChange={onChange}
          />
        );
      }

      const defaults = statCardGroupTextDefaults();
      const headingValue =
        component.content.heading?.trim() || defaults.heading;
      const subheadingValue =
        component.content.subheading?.trim() || defaults.subheading;

      return (
        <>
          <p className="sm:col-span-2 rounded-[5px] border border-[#FBBF24] bg-[#FFFBEB] px-3 py-2 text-xs leading-relaxed text-[#92400E]">
            Automated card values are calculated from Facts. Editing these
            fields only changes the displayed group text.
          </p>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Group heading</span>
            <input
              type="text"
              value={headingValue}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(
                    prev,
                    component.id,
                    "stat_card_group",
                    { content: { heading: e.target.value } },
                  ),
                )
              }
              className={inputClassName}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Group subheading</span>
            <input
              type="text"
              value={subheadingValue}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(
                    prev,
                    component.id,
                    "stat_card_group",
                    { content: { subheading: e.target.value } },
                  ),
                )
              }
              className={inputClassName}
            />
          </label>
        </>
      );
    }
    case "station_table":
    case "data_table":
    case "segmented_timeline":
    case "interval_classification_table":
    case "process_flow":
    case "image_pair":
      return (
        <FullCutFillAdvancedComponentEditor
          component={component}
          facts={facts}
          surveySegments={surveySegments}
          onChange={onChange}
        />
      );
    case "signature_table": {
      const rows = component.content.rows;

      // Reads the component's *current* rows from `prev` at application
      // time (not from the `component` prop closure) so rapid clicks each
      // apply against the latest state instead of a stale render.
      function currentRows(
        prev: FullCutFillReportData,
      ): FullCutFillSignatureRow[] {
        const comp = prev.components.find((c) => c.id === component.id);
        return comp && comp.type === "signature_table"
          ? comp.content.rows
          : rows;
      }

      function applyRows(
        updater: (
          prevRows: FullCutFillSignatureRow[],
        ) => FullCutFillSignatureRow[],
      ) {
        onChange((prev) =>
          updateFullCutFillComponent(prev, component.id, "signature_table", {
            content: { rows: updater(currentRows(prev)) },
          }),
        );
      }

      function addRow() {
        applyRows((prevRows) => [...prevRows, createEmptySignatureRow()]);
      }
      function addTable() {
        applyRows((prevRows) => [
          ...prevRows,
          {
            ...createEmptySignatureRow(),
            groupLabel: `Approval table ${
              new Set(prevRows.map((row) => row.groupLabel.trim())).size + 1
            }`,
          },
        ]);
      }
      function updateRow(
        index: number,
        patch: Partial<FullCutFillSignatureRow>,
      ) {
        applyRows((prevRows) =>
          prevRows.map((r, i) => (i === index ? { ...r, ...patch } : r)),
        );
      }
      function removeRow(index: number) {
        applyRows((prevRows) => prevRows.filter((_, i) => i !== index));
      }

      return (
        <div className="sm:col-span-2 space-y-3">
          <p className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#6B7280]">
            Sign-off rows for this report. Group label clusters rows under a
            sub-heading (e.g. &quot;Prepared by&quot;) — leave blank for no
            heading.
          </p>
          {rows.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-4 py-4 text-center text-sm text-[#6B7280]">
              No rows yet.
            </p>
          ) : (
            <div className="space-y-3">
              {rows.map((row, index) => (
                <div
                  key={row.id}
                  className="space-y-2 border border-[#E5E7EB] bg-white p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#2B2B2B]">
                      Row {index + 1}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeRow(index)}
                      aria-label={`Remove row ${index + 1}`}
                      className="text-xs font-semibold text-[#EF4B4D] hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  <label className="block">
                    <span className={labelClassName}>Group</span>
                    <input
                      type="text"
                      value={row.groupLabel}
                      onChange={(e) =>
                        updateRow(index, { groupLabel: e.target.value })
                      }
                      aria-label={`Group label, row ${index + 1}`}
                      className={inputClassName}
                    />
                  </label>
                  <label className="block">
                    <span className={labelClassName}>Name</span>
                    <input
                      type="text"
                      value={row.name}
                      onChange={(e) =>
                        updateRow(index, { name: e.target.value })
                      }
                      aria-label={`Name, row ${index + 1}`}
                      className={inputClassName}
                    />
                  </label>
                  <label className="block">
                    <span className={labelClassName}>Role</span>
                    <input
                      type="text"
                      value={row.role}
                      onChange={(e) =>
                        updateRow(index, { role: e.target.value })
                      }
                      aria-label={`Role, row ${index + 1}`}
                      className={inputClassName}
                    />
                  </label>
                  <label className="block">
                    <span className={labelClassName}>Signature / status</span>
                    <input
                      type="text"
                      value={row.signature}
                      onChange={(e) =>
                        updateRow(index, { signature: e.target.value })
                      }
                      aria-label={`Signature, row ${index + 1}`}
                      className={inputClassName}
                      placeholder="Signed / pending"
                    />
                  </label>
                  <label className="block">
                    <span className={labelClassName}>Date</span>
                    <input
                      type="text"
                      value={row.date}
                      onChange={(e) =>
                        updateRow(index, { date: e.target.value })
                      }
                      aria-label={`Date, row ${index + 1}`}
                      className={inputClassName}
                    />
                  </label>
                </div>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={addRow}
            className="rounded-lg border border-[#0869D8] px-3 py-1.5 text-xs font-semibold text-[#0869D8] hover:bg-[#EFF6FF]"
          >
            + Add row
          </button>
          <button
            type="button"
            onClick={addTable}
            className="ml-2 rounded-lg border border-[#0869D8] px-3 py-1.5 text-xs font-semibold text-[#0869D8] hover:bg-[#EFF6FF]"
          >
            + Add table
          </button>
        </div>
      );
    }
    case "deliverable_item":
      return (
        <>
          <div className="sm:col-span-2">
            <ImageUploadField
              label="Deliverable thumbnail"
              value={component.content.thumbnailUrl}
              onChange={(thumbnailUrl) =>
                onChange((prev) =>
                  updateFullCutFillComponent(
                    prev,
                    component.id,
                    "deliverable_item",
                    { content: { thumbnailUrl } },
                  ),
                )
              }
              previewClassName="h-40 w-full"
              objectFit="cover"
            />
          </div>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Title</span>
            <input
              type="text"
              value={component.content.title}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "deliverable_item", {
                    content: { title: e.target.value },
                  }),
                )
              }
              className={inputClassName}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Description</span>
            <textarea
              value={component.content.description}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "deliverable_item", {
                    content: { description: e.target.value },
                  }),
                )
              }
              rows={3}
              className={inputClassName}
            />
          </label>
          <label className="block">
            <span className={labelClassName}>Link label</span>
            <input
              type="text"
              value={component.content.linkLabel}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "deliverable_item", {
                    content: { linkLabel: e.target.value },
                  }),
                )
              }
              className={inputClassName}
            />
          </label>
          <label className="block">
            <span className={labelClassName}>
              Link URL{" "}
              <span className="font-normal text-[#6B7280]">(optional)</span>
            </span>
            <input
              type="text"
              value={component.content.linkUrl}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "deliverable_item", {
                    content: { linkUrl: e.target.value },
                  }),
                )
              }
              className={inputClassName}
            />
          </label>
        </>
      );
    case "attachment_link_row":
      return (
        <>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>Left text</span>
            <input
              type="text"
              value={component.content.label}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(
                    prev,
                    component.id,
                    "attachment_link_row",
                    { content: { label: e.target.value } },
                  ),
                )
              }
              className={inputClassName}
            />
          </label>
          <label className="block">
            <span className={labelClassName}>Link text</span>
            <input
              type="text"
              value={component.content.linkLabel}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(
                    prev,
                    component.id,
                    "attachment_link_row",
                    { content: { linkLabel: e.target.value } },
                  ),
                )
              }
              className={inputClassName}
            />
          </label>
          <label className="block">
            <span className={labelClassName}>
              Link URL{" "}
              <span className="font-normal text-[#6B7280]">(optional)</span>
            </span>
            <input
              type="text"
              value={component.content.linkUrl}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(
                    prev,
                    component.id,
                    "attachment_link_row",
                    { content: { linkUrl: e.target.value } },
                  ),
                )
              }
              className={inputClassName}
            />
          </label>
        </>
      );
    case "page_break":
      return (
        <>
          <p className="sm:col-span-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#6B7280]">
            Starts following content on a new measured A4 page. Page numbering
            remains derived by the preview.
          </p>
          <label className="block sm:col-span-2">
            <span className={labelClassName}>
              Reason{" "}
              <span className="font-normal text-[#6B7280]">(optional)</span>
            </span>
            <input
              type="text"
              value={component.content.reason ?? ""}
              onChange={(e) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "page_break", {
                    content: { reason: e.target.value },
                  }),
                )
              }
              className={inputClassName}
            />
          </label>
        </>
      );
    default:
      return assertNever(component);
  }
}
