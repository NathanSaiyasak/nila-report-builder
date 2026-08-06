"use client";

/**
 * Shared Full Cut & Fill type-specific block renderers (Checkpoint 2F/2G).
 * Used by continuous semantic preview and A4 page composition.
 */

import {
  FullCutFillFigureView,
  FullCutFillSelfSettlingFigure,
  type FigureRuntimeOutcome,
} from "@/components/full-cut-fill/FullCutFillFigureView";
import {
  GenericDataTableView,
  ImagePairView,
  IntervalClassificationTableView,
  ProcessFlowView,
  SegmentedTimelineView,
  StatCardGroupView,
  TextPanelView,
} from "@/components/full-cut-fill/FullCutFillAdvancedBlocks";
import {
  normalizeRichTextMarkdown,
  renderInlineMarkdown,
} from "@/components/full-cut-fill/FullCutFillInlineMarkdown";
import {
  formatOptionalNumber,
  formatOptionalNumberWithUnit,
  parseStationMeters,
} from "@/lib/full-cut-fill/format";
import {
  calculationMethodologyContent,
  detectCalculationMethodologyVariant,
} from "@/lib/full-cut-fill/calculation-methodology";
import { computeRankedIntervals } from "@/lib/full-cut-fill/ranked-intervals";
import type { ResolvedFigureAsset } from "@/lib/full-cut-fill/figure-assets";
import type {
  ComponentWidthVariant,
  FullCutFillComponent,
  ComponentFactBinding,
  FullCutFillFacts,
  HeadingContent,
  ProjectSummaryContent,
  FullCutFillReportData,
  FullCutFillSection,
  FullCutFillSignatureRow,
  FullCutFillSurveySegment,
  FullCutFillVolumeMethodResult,
  HaulPlanTableContent,
  RankedIntervalMetric,
  EarthworkBalanceOverviewContent,
  EarthworkMovementFlowContent,
  MassBalanceSummaryContent,
  GenericDataTableContent,
  StatCardGroupContent,
  TableSizingContent,
  VolumeSummaryMethods,
  VolumeSummaryMetric,
  BoqSummaryView,
  TruckTripTableContent,
  TruckTypeComparisonContent,
} from "@/lib/full-cut-fill/types";
import { resolveCalloutNumbers } from "@/lib/full-cut-fill/component-numbering";
import { sectionThemeStyle } from "@/lib/full-cut-fill/section-theme";
import { Fragment, type CSSProperties, type ReactNode } from "react";

function assertNever(value: never): never {
  throw new Error(`Unhandled component type: ${JSON.stringify(value)}`);
}

function formatThaiNumber(
  value: number | null | undefined,
  unit?: string,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  const formatted = value.toLocaleString("en-US", {
    maximumFractionDigits: 3,
  });
  return unit ? `${formatted} ${unit}` : formatted;
}

function formatThaiDistanceKm(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return `${value.toLocaleString("en-US", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  })} กิโลเมตร`;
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

function removeStationRangeText(value: string) {
  return value.replace(/\s*กม\.[\s\S]*$/u, "").trim();
}

function finiteNumber(value: number | null | undefined): value is number {
  return value !== null && value !== undefined && Number.isFinite(value);
}

function signedNetClassLabel(value: number | null): string {
  if (!finiteNumber(value)) return "—";
  if (value > 0) return `${formatThaiNumber(value)} (Cut)`;
  if (value < 0) return `${formatThaiNumber(Math.abs(value))} (Fill)`;
  return "Balanced";
}

function segmentVolumeTotals(segment: FullCutFillSurveySegment): {
  cut: number | null;
  fill: number | null;
  net: number | null;
} {
  const lastPoint = segment.stationSeries.at(-1);
  if (
    lastPoint &&
    (finiteNumber(lastPoint.cumCutM3) || finiteNumber(lastPoint.cumFillM3))
  ) {
    const cut = finiteNumber(lastPoint.cumCutM3) ? Math.abs(lastPoint.cumCutM3) : 0;
    const fill = finiteNumber(lastPoint.cumFillM3)
      ? Math.abs(lastPoint.cumFillM3)
      : 0;
    return { cut, fill, net: cut - fill };
  }

  let cutTotal = 0;
  let fillTotal = 0;
  let hasVolume = false;
  for (const point of segment.stationSeries) {
    if (finiteNumber(point.intervalCutM3)) {
      cutTotal += Math.abs(point.intervalCutM3);
      hasVolume = true;
    }
    if (finiteNumber(point.intervalFillM3)) {
      fillTotal += Math.abs(point.intervalFillM3);
      hasVolume = true;
    }
  }

  if (!hasVolume) return { cut: null, fill: null, net: null };
  return { cut: cutTotal, fill: fillTotal, net: cutTotal - fillTotal };
}

function calculationSummaryTableContent(
  facts: FullCutFillFacts,
  previous: GenericDataTableContent,
): GenericDataTableContent {
  return {
    ...previous,
    rows: [
      [
        "Average End Area",
        formatThaiNumber(facts.volumes.averageEndArea.cutM3),
        formatThaiNumber(facts.volumes.averageEndArea.fillM3),
        signedNetClassLabel(facts.volumes.averageEndArea.netM3),
      ],
      [
        "Surface to Surface",
        formatThaiNumber(facts.volumes.surfaceToSurface.cutM3),
        formatThaiNumber(facts.volumes.surfaceToSurface.fillM3),
        signedNetClassLabel(facts.volumes.surfaceToSurface.netM3),
      ],
    ],
    totalsRow: previous.totalsRow,
  };
}

function segmentVolumeSummaryTableContent(
  facts: FullCutFillFacts,
  previous: GenericDataTableContent,
): GenericDataTableContent {
  const rows =
    facts.surveySegments.length > 0
      ? facts.surveySegments.map((segment, index) => {
          const totals = segmentVolumeTotals(segment);
          return [
            segmentLabelWithRange(segment, index),
            formatThaiNumber(totals.cut),
            formatThaiNumber(totals.fill),
            signedNetClassLabel(totals.net),
          ];
        })
      : [
          [
            "รวมทั้งโครงการ",
            formatThaiNumber(facts.volumes.averageEndArea.cutM3),
            formatThaiNumber(facts.volumes.averageEndArea.fillM3),
            signedNetClassLabel(facts.volumes.averageEndArea.netM3),
          ],
        ];
  const totals = rows.reduce(
    (summary, row) => {
      const cut = Number(row[1].replace(/,/g, ""));
      const fill = Number(row[2].replace(/,/g, ""));
      return {
        cut: Number.isFinite(cut) ? summary.cut + cut : summary.cut,
        fill: Number.isFinite(fill) ? summary.fill + fill : summary.fill,
      };
    },
    { cut: 0, fill: 0 },
  );

  return {
    ...previous,
    rows,
    totalsRow: [
      previous.totalsRow[0] || "สรุปปริมาตร",
      formatThaiNumber(totals.cut),
      formatThaiNumber(totals.fill),
      signedNetClassLabel(totals.cut - totals.fill),
    ],
  };
}

function detailedSegmentTableContent(
  facts: FullCutFillFacts,
  previous: GenericDataTableContent,
): GenericDataTableContent {
  const setup = facts.surveySetup;
  const rows =
    facts.surveySegments.length > 0
      ? facts.surveySegments.map((segment, index) => {
          const useGlobalSurfaceTotals = facts.surveySegments.length === 1;
          const segmentTotals = segmentVolumeTotals(segment);
          const cut = useGlobalSurfaceTotals
            ? facts.volumes.surfaceToSurface.cutM3
            : segmentTotals.cut;
          const fill = useGlobalSurfaceTotals
            ? facts.volumes.surfaceToSurface.fillM3
            : segmentTotals.fill;
          const net = useGlobalSurfaceTotals
            ? facts.volumes.surfaceToSurface.netM3
            : segmentTotals.net;
          return [
            segmentLabelWithRange(segment, index),
            setup.existingSurface || "—",
            setup.designSurface || "—",
            "—",
            formatThaiNumber(cut),
            formatThaiNumber(fill),
            signedNetClassLabel(net),
          ];
        })
      : [
          [
            "รวมทั้งโครงการ",
            setup.existingSurface || "—",
            setup.designSurface || "—",
            "—",
            formatThaiNumber(facts.volumes.surfaceToSurface.cutM3),
            formatThaiNumber(facts.volumes.surfaceToSurface.fillM3),
            signedNetClassLabel(facts.volumes.surfaceToSurface.netM3),
          ],
        ];
  const totals = rows.reduce(
    (summary, row) => {
      const cut = Number(row[4].replace(/,/g, ""));
      const fill = Number(row[5].replace(/,/g, ""));
      return {
        cut: Number.isFinite(cut) ? summary.cut + cut : summary.cut,
        fill: Number.isFinite(fill) ? summary.fill + fill : summary.fill,
      };
    },
    { cut: 0, fill: 0 },
  );

  return {
    ...previous,
    rows,
    totalsRow: [
      previous.totalsRow[0] || "รวม",
      "",
      "",
      "",
      formatThaiNumber(totals.cut),
      formatThaiNumber(totals.fill),
      signedNetClassLabel(totals.cut - totals.fill),
    ],
  };
}

function normalizeTableRow(row: string[], columnCount: number): string[] {
  return Array.from({ length: columnCount }, (_, index) => row[index] ?? "");
}

function mergeManualDataTableContent(
  manual: GenericDataTableContent,
  generated: GenericDataTableContent,
  preferGeneratedRows = false,
): GenericDataTableContent {
  const columnCount = Math.max(1, manual.columns.length || generated.columns.length);
  const manualRows = manual.rows.map((row) => normalizeTableRow(row, columnCount));
  const generatedRows = generated.rows.map((row) =>
    normalizeTableRow(row, columnCount),
  );
  const rows = preferGeneratedRows
    ? manualRows.length > generatedRows.length
      ? [...generatedRows, ...manualRows.slice(generatedRows.length)]
      : generatedRows
    : manualRows.length >= generatedRows.length
      ? manualRows
      : generatedRows.map((row, index) => manualRows[index] ?? row);

  return {
    ...generated,
    ...manual,
    columns: manual.columns.length > 0 ? manual.columns : generated.columns,
    rows,
    totalsRow:
      manual.totalsRow.length > 0
        ? normalizeTableRow(manual.totalsRow, columnCount)
        : normalizeTableRow(generated.totalsRow, columnCount),
  };
}

export function resolveDataTableContent(
  component: Extract<FullCutFillComponent, { type: "data_table" }>,
  facts: FullCutFillFacts,
): GenericDataTableContent {
  const useManualContent =
    component.factBinding?.mode === "manual" ||
    component.factBinding?.mode === "customized";
  const methodologyVariant = detectCalculationMethodologyVariant(
    component.content,
  );
  if (methodologyVariant) {
    const generated = calculationMethodologyContent(
      facts,
      methodologyVariant,
      component.content,
    );
    return useManualContent
      ? mergeManualDataTableContent(component.content, generated)
      : generated;
  }

  const presetId = component.factBinding?.presetId;
  if (presetId === "table.calculation_summary") {
    const generated = calculationSummaryTableContent(facts, component.content);
    return useManualContent
      ? mergeManualDataTableContent(component.content, generated)
      : generated;
  }
  if (presetId === "table.segment_volume_summary") {
    const generated = segmentVolumeSummaryTableContent(facts, component.content);
    return useManualContent
      ? mergeManualDataTableContent(component.content, generated, true)
      : generated;
  }
  if (presetId === "table.segment_summary") {
    const generated = detailedSegmentTableContent(facts, component.content);
    return useManualContent
      ? mergeManualDataTableContent(component.content, generated, true)
      : generated;
  }

  return component.content;
}

/**
 * Render context. `continuous` keeps the accepted 2F viewport-responsive
 * behaviour; `a4` uses page-stable widths so measured pagination and visible A4
 * output never depend on browser viewport media queries (Checkpoint 2H).
 */
export type FullCutFillRenderLayout = "continuous" | "a4";

function widthClassName(
  width: ComponentWidthVariant,
  layout: FullCutFillRenderLayout,
): string {
  switch (width) {
    case "half":
      return layout === "a4" ? "w-1/2" : "col-span-6 w-full sm:col-span-3";
    case "third":
      return layout === "a4" ? "w-1/3" : "col-span-6 w-full sm:col-span-2";
    case "full":
      return layout === "a4" ? "w-full" : "col-span-6 w-full";
    default:
      return assertNever(width);
  }
}

function twoColumnGridClass(
  layout: FullCutFillRenderLayout,
  breakpoint: "sm" | "lg",
): string {
  if (layout === "a4") return "grid-cols-2";
  return breakpoint === "sm" ? "sm:grid-cols-2" : "lg:grid-cols-2";
}

function HeadingText({
  level,
  text,
  fontWeight,
}: {
  level: 1 | 2 | 3;
  text: string;
  fontWeight: HeadingContent["fontWeight"];
}) {
  const weightClass =
    fontWeight === "normal"
      ? "font-normal"
      : fontWeight === "medium"
        ? "font-medium"
        : fontWeight === "semibold"
          ? "font-semibold"
          : "font-bold";
  const className = `break-words text-[var(--fcf-accent,#145C3A)] ${weightClass}`;
  if (level === 1) return <h3 className={`${className} text-xl`}>{renderInlineMarkdown(text)}</h3>;
  if (level === 2) return <h4 className={`${className} text-base`}>{renderInlineMarkdown(text)}</h4>;
  return <h5 className={`${className} text-sm`}>{renderInlineMarkdown(text)}</h5>;
}

function MarkdownNarrative({ body }: { body: string }) {
  const lines = normalizeRichTextMarkdown(body).split("\n");
  return (
    <div className="space-y-1 break-words text-sm leading-relaxed text-[#2B2B2B]">
      {lines.map((line, index) => {
        if (line.startsWith("### ")) {
          return <h5 key={index} className="font-bold">{renderInlineMarkdown(line.slice(4))}</h5>;
        }
        if (line.startsWith("## ")) {
          return <h4 key={index} className="text-base font-bold">{renderInlineMarkdown(line.slice(3))}</h4>;
        }
        if (line.startsWith("# ")) {
          return <h3 key={index} className="text-lg font-bold">{renderInlineMarkdown(line.slice(2))}</h3>;
        }
        if (line.startsWith("- ")) {
          return (
            <div key={index} className="flex gap-2 pl-2">
              <span aria-hidden="true">•</span>
              <span>{renderInlineMarkdown(line.slice(2))}</span>
            </div>
          );
        }
        return <p key={index} className="min-h-[1em]">{renderInlineMarkdown(line)}</p>;
      })}
    </div>
  );
}

export function componentsForSection(
  data: FullCutFillReportData,
  sectionId: string,
): FullCutFillComponent[] {
  return data.components.filter(
    (component) =>
      component.sectionId === sectionId && component.visible !== false,
  );
}

export function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 border-b border-[#DFE7E1] pb-2">
      <dt className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#738078]">
        {label}
      </dt>
      <dd className="mt-0.5 break-words text-[13px] font-semibold text-[#26362C]">
        {value || "—"}
      </dd>
    </div>
  );
}

function VolumeMethodBlock({
  title,
  value,
  metric,
  binding,
  overridePrefix,
}: {
  title: string;
  value: FullCutFillVolumeMethodResult;
  metric: VolumeSummaryMetric;
  binding?: ComponentFactBinding;
  overridePrefix: string;
}) {
  const overrideNumber = (key: string, fallback: number | null) => {
    const override = binding?.overrides[`${overridePrefix}.${key}`];
    return typeof override === "number" ? override : fallback;
  };
  const overrideString = (key: string, fallback: string) => {
    const override = binding?.overrides[`${overridePrefix}.${key}`];
    return typeof override === "string" ? override : fallback;
  };
  const heading = overrideString(
    "heading",
    `สำรวจโดยใช้วิธี ${title} ในระยะ 25 เมตร`,
  );
  const note = overrideString(
    "note",
    "ปริมาณที่แสดงได้รวมถนนตลอดช่วงสำรวจ",
  );
  const resolved = {
    ...value,
    cutM3: overrideNumber("cutM3", value.cutM3),
    fillM3: overrideNumber("fillM3", value.fillM3),
    netM3: overrideNumber("netM3", value.netM3),
  };
  const netLabel =
    resolved.netClassification === "cut"
      ? "Cut"
      : resolved.netClassification === "fill"
        ? "Fill"
        : resolved.netClassification === "balanced"
          ? "สมดุล"
          : "";
  const netValue =
    resolved.netM3 === null
      ? "—"
      : formatOptionalNumber(Math.abs(resolved.netM3), {
          maximumFractionDigits: 2,
        });
  const cards = [
    {
      key: "cut",
      label: "ปริมาณดินตัดรวม",
      value: formatThaiNumber(resolved.cutM3),
      tone: "text-[#F05A43]",
    },
    {
      key: "fill",
      label: "ปริมาณดินถมรวม",
      value: formatThaiNumber(resolved.fillM3),
      tone: "text-[#008542]",
    },
    {
      key: "net",
      label: "ปริมาณสุทธิ",
      value: netValue,
      suffix: netLabel ? ` (${netLabel})` : "",
      tone: "text-[#20292C]",
    },
  ].filter(
    (card) =>
      metric === "all" ||
      (metric === "cut_fill" &&
        (card.key === "cut" || card.key === "fill")) ||
      card.key === metric,
  );

  return (
    <section className="border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_40%,white)] bg-[color-mix(in_srgb,var(--fcf-accent,#00813C)_10%,white)] p-3">
      <h4 className="text-[13px] font-bold text-[#2E3431]">
        {heading}
      </h4>
      <dl
        className="mt-3 grid gap-2"
        style={{
          gridTemplateColumns: `repeat(${cards.length}, minmax(0, 1fr))`,
        }}
      >
        {cards.map((card) => (
          <div
            key={card.key}
            className="border border-[#D4E0D8] bg-white p-2.5"
          >
            <dt className={`text-[10px] font-medium ${card.tone}`}>
              {card.label}
            </dt>
            <dd
              className={`mt-1 whitespace-nowrap text-[17px] font-bold ${card.tone}`}
            >
              {card.value}{" "}
              <span className="text-[12px] font-medium">ลบ.ม.</span>
              {card.suffix}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[10px] text-[#4C5551]">
        <span className="font-bold">หมายเหตุ:</span>{" "}
        {note}
      </p>
    </section>
  );
}

function VolumeMethodComparison({
  facts,
  metric,
  binding,
}: {
  facts: FullCutFillFacts;
  metric: VolumeSummaryMetric;
  binding?: ComponentFactBinding;
}) {
  const resolveValue = (
    prefix: "volumes.averageEndArea" | "volumes.surfaceToSurface",
    key: "cutM3" | "fillM3" | "netM3",
    fallback: number | null,
  ) => {
    const override = binding?.overrides[`${prefix}.${key}`];
    return typeof override === "number" ? override : fallback;
  };
  const average = {
    cut: resolveValue(
      "volumes.averageEndArea",
      "cutM3",
      facts.volumes.averageEndArea.cutM3,
    ),
    fill: resolveValue(
      "volumes.averageEndArea",
      "fillM3",
      facts.volumes.averageEndArea.fillM3,
    ),
    net: resolveValue(
      "volumes.averageEndArea",
      "netM3",
      facts.volumes.averageEndArea.netM3,
    ),
  };
  const surface = {
    cut: resolveValue(
      "volumes.surfaceToSurface",
      "cutM3",
      facts.volumes.surfaceToSurface.cutM3,
    ),
    fill: resolveValue(
      "volumes.surfaceToSurface",
      "fillM3",
      facts.volumes.surfaceToSurface.fillM3,
    ),
    net: resolveValue(
      "volumes.surfaceToSurface",
      "netM3",
      facts.volumes.surfaceToSurface.netM3,
    ),
  };
  const rows = [
    {
      key: "cut" as const,
      label: "ปริมาตรดินตัด",
      tone: "text-[#F05A43]",
    },
    {
      key: "fill" as const,
      label: "ปริมาตรดินถม",
      tone: "text-[#008542]",
    },
    {
      key: "net" as const,
      label: "ปริมาตรสุทธิ",
      tone: "text-[#20292C]",
    },
  ].filter(
    (row) =>
      metric === "all" ||
      (metric === "cut_fill" &&
        (row.key === "cut" || row.key === "fill")) ||
      row.key === metric,
  );

  return (
    <section className="border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_40%,white)] bg-[color-mix(in_srgb,var(--fcf-accent,#00813C)_10%,white)] p-3">
      <h4 className="text-[13px] font-bold text-[#2E3431]">
        เปรียบเทียบปริมาณดินจากวิธี Average End Area และ Surface to Surface
      </h4>
      <div className="mt-3 space-y-3">
        {rows.map((row, index) => {
          const averageValue = average[row.key];
          const surfaceValue = surface[row.key];
          const difference =
            averageValue !== null && surfaceValue !== null
              ? Math.abs(averageValue - surfaceValue)
              : null;
          const averageMagnitude =
            averageValue === null ? null : Math.abs(averageValue);
          const surfaceMagnitude =
            surfaceValue === null ? null : Math.abs(surfaceValue);
          const relation =
            averageMagnitude === null || surfaceMagnitude === null
              ? ""
              : averageMagnitude === surfaceMagnitude
                ? "เท่ากัน"
                : averageMagnitude > surfaceMagnitude
                  ? "Average End Area มากกว่า Surface to Surface"
                  : "Average End Area น้อยกว่า Surface to Surface";

          return (
            <div
              key={row.key}
              className={index > 0 ? "border-t border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_40%,white)] pt-3" : ""}
            >
              <div className={`bg-white px-3 py-1.5 text-center text-[11px] font-bold ${row.tone}`}>
                {row.label}
              </div>
              <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
                {[
                  {
                    label: "Average End Area",
                    value: averageMagnitude,
                  },
                  {
                    label: "Surface to Surface",
                    value: surfaceMagnitude,
                  },
                  {
                    label: "ส่วนต่างระหว่างสองวิธี",
                    value: difference,
                  },
                ].map((card, cardIndex) => (
                  <Fragment key={card.label}>
                    {cardIndex > 0 ? (
                      <span className="text-base font-bold text-[#42504A]">
                        {cardIndex === 1 ? "−" : "="}
                      </span>
                    ) : null}
                    <div className="min-w-0 bg-white px-3 py-2">
                      <p className="text-[10px] text-[#37423D]">{card.label}</p>
                      <p className="mt-0.5 whitespace-nowrap text-[16px] font-bold text-[#20292C]">
                        {formatThaiNumber(card.value)}{" "}
                        <span className="text-[11px] font-medium">ลบ.ม.</span>
                      </p>
                    </div>
                  </Fragment>
                ))}
              </div>
              <p className="mt-2 text-[10px] text-[#4C5551]">
                <span className="font-bold">หมายเหตุ:</span>{" "}
                {relation || "ยังไม่มีข้อมูลครบทั้งสองวิธี"}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Callout({
  kind,
  title,
  body,
  bodyStartsOnNewLine = false,
  numberLabel,
}: {
  kind: "note" | "finding" | "recommendation";
  title: string;
  body: string;
  bodyStartsOnNewLine?: boolean;
  numberLabel?: string;
}) {
  const renderBody = (value: string) =>
    normalizeRichTextMarkdown(value).split("\n").map((line, index) =>
      line.startsWith("- ") ? (
        <span key={index} className="flex min-h-[1em] gap-2">
          <span aria-hidden="true">•</span>
          <span>{renderInlineMarkdown(line.slice(2))}</span>
        </span>
      ) : (
        <span key={index} className="block min-h-[1em]">
          {renderInlineMarkdown(line)}
        </span>
      ),
    );

  if (kind === "note") {
    const normalizedTitle = normalizeRichTextMarkdown(title);
    const displayTitle = normalizedTitle
      .replace(/\n+$/g, "")
      .replace(/\n+/g, " ")
      .trimEnd();
    const displayBody = normalizeRichTextMarkdown(body).replace(/^\n+/g, "");
    const hasTitle = displayTitle.trim().length > 0;
    const hasBody = displayBody.length > 0;
    const isEmptyNote = !hasTitle && !hasBody;
    const bodyStartsOnNextLine =
      hasTitle && hasBody && bodyStartsOnNewLine;
    return (
      <aside
        className="border-l-4 border-[var(--fcf-accent,#008542)] bg-[#F6F6F6] px-4 py-3"
        aria-label="Note"
      >
        <p className="whitespace-pre-wrap break-words text-sm text-[#2B2B2B]">
          {isEmptyNote ? (
            <>
              <span className="block italic text-[#94A3B8]">Title</span>
              <span className="mt-1 block italic text-[#94A3B8]">Body</span>
            </>
          ) : (
            <>
              {hasTitle ? (
                <strong
                  className={`font-bold text-[var(--fcf-accent,#145C3A)] ${
                    bodyStartsOnNextLine ? "block" : ""
                  }`}
                >
                  {renderInlineMarkdown(displayTitle)}
                </strong>
              ) : null}
              {!bodyStartsOnNextLine && hasTitle && hasBody ? " " : null}
              <span
                className={`${hasBody ? "" : "italic text-[#94A3B8]"} ${
                  bodyStartsOnNextLine ? "block" : ""
                }`}
              >
                {hasBody ? renderInlineMarkdown(displayBody) : "Body"}
              </span>
            </>
          )}
        </p>
      </aside>
    );
  }

  const isFinding = kind === "finding";
  if (isFinding) {
    return (
      <aside
        className="border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_45%,white)] bg-[color-mix(in_srgb,var(--fcf-accent,#00813C)_6%,white)] px-3 py-3"
        aria-label="Finding"
      >
        <div className="flex items-center gap-2">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[1px] bg-[var(--fcf-accent,#00813C)] text-[9px] font-bold text-white">
            {numberLabel || "1"}
          </span>
          <h4
            className={`break-words text-[13px] ${
              title.trim()
                ? "font-bold text-[#2E3431]"
                : "font-normal italic text-[#94A3B8]"
            }`}
          >
            {title.trim() ? renderInlineMarkdown(title) : "Title"}
          </h4>
        </div>
        <div
          className={`mt-2 whitespace-pre-wrap break-words text-[12px] leading-[1.4] ${
            body ? "text-[#2B2B2B]" : "italic text-[#94A3B8]"
          }`}
        >
          {body ? renderBody(body) : "Body"}
        </div>
      </aside>
    );
  }

  return (
    <aside
      className="border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_45%,white)] bg-[color-mix(in_srgb,var(--fcf-accent,#00813C)_10%,white)]"
      aria-label="Recommendation"
    >
      <div className="flex items-center gap-2 bg-[color-mix(in_srgb,var(--fcf-accent,#00813C)_25%,white)] px-3 py-2">
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[1px] bg-[var(--fcf-accent,#00813C)] text-[9px] font-bold text-white">
          {numberLabel || "1"}
        </span>
        <h4
          className={`break-words text-[13px] ${
            title.trim()
              ? "font-bold text-[#2E3431]"
              : "font-normal italic text-[#7F9487]"
          }`}
        >
          {title.trim() ? renderInlineMarkdown(title) : "Title"}
        </h4>
      </div>
      <div
        className={`whitespace-pre-wrap break-words px-3 py-2.5 text-[12px] leading-[1.4] ${
          body ? "text-[#2B2B2B]" : "italic text-[#94A3B8]"
        }`}
      >
        {body ? renderBody(body) : "Body"}
      </div>
    </aside>
  );
}

function renderProjectTableValue(value: string): ReactNode {
  return value.split("\n").map((line, index) => {
    const isStructuralLabel = /^(ช่วงที่ \d+|เริ่มต้น|สิ้นสุด)$/.test(
      line.trim(),
    );
    const isCoordinatePair =
      /^Latitude: [-\d.]+ \| Longitude: [-\d.]+$/.test(line.trim());
    const startsNewGroup = index > 0 && isStructuralLabel;
    return (
      <span
        key={`${line}-${index}`}
        className={`block ${startsNewGroup ? "mt-[10px]" : ""} ${
          isCoordinatePair
            ? "whitespace-nowrap text-[8pt] leading-[10pt] tracking-[-0.01em]"
            : ""
        }`}
      >
        {isStructuralLabel ? <strong className="font-bold">{line}</strong> : line}
      </span>
    );
  });
}

function ProjectSummaryBoqLidarComparisonView({
  facts,
  binding,
}: {
  facts: FullCutFillFacts;
  binding?: ComponentFactBinding;
}) {
  const methodLabel =
    facts.stationCalculationMethod === "surface_to_surface"
      ? "Surface to Surface"
      : "Average End Area";
  const overrideString = (key: string, fallback: string) => {
    const override = binding?.overrides[key];
    return typeof override === "string" ? override : fallback;
  };
  const overrideNumber = (key: string, fallback: number | null) => {
    const override = binding?.overrides[key];
    return typeof override === "number" ? override : fallback;
  };
  const cutLidar =
    overrideNumber(
      "boqComparison.cut.lidarCutM3",
      facts.boqComparison.cut.lidarCutM3 ??
        (facts.stationCalculationMethod === "surface_to_surface"
      ? facts.volumes.surfaceToSurface.cutM3
          : facts.volumes.averageEndArea.cutM3),
    );
  const fillLidar =
    overrideNumber(
      "boqComparison.fill.lidarFillM3",
      facts.boqComparison.fill.lidarFillM3 ??
        (facts.stationCalculationMethod === "surface_to_surface"
      ? facts.volumes.surfaceToSurface.fillM3
          : facts.volumes.averageEndArea.fillM3),
    );
  const cutBoq = overrideNumber(
    "boqComparison.cut.boqCutM3",
    facts.boqComparison.cut.boqCutM3,
  );
  const fillBoq = overrideNumber(
    "boqComparison.fill.boqFillM3",
    facts.boqComparison.fill.boqFillM3,
  );
  const cutDifference =
    cutLidar !== null && cutBoq !== null ? Math.abs(cutLidar - cutBoq) : null;
  const fillDifference =
    fillLidar !== null && fillBoq !== null
      ? Math.abs(fillLidar - fillBoq)
      : null;
  const formatM3 = (value: number | null | undefined) =>
    value === null || value === undefined || !Number.isFinite(value)
      ? "—"
      : `${value.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} ลบ.ม.`;
  const comparisonWord = (
    lidar: number | null,
    boq: number | null,
  ): "มากกว่า" | "น้อยกว่า" | "เท่ากับ" | null => {
    if (lidar === null || boq === null) return null;
    if (lidar > boq) return "มากกว่า";
    if (lidar < boq) return "น้อยกว่า";
    return "เท่ากับ";
  };
  const comparisonNote = (
    kind: "ตัด" | "ถม",
    word: "มากกว่า" | "น้อยกว่า" | "เท่ากับ" | null,
  ) => `ปริมาณดิน${kind}จากการคำนวณด้วย LiDAR ${word ?? "–"} สัญญา`;
  const heading = overrideString(
    "boqComparison.heading",
    `เปรียบเทียบข้อมูลปริมาณดินจากการสำรวจด้วย LiDAR (โดยใช้วิธี ${methodLabel}) กับ BOQ`,
  );
  const formulaSections = [
    {
      id: "cut",
      title: "ปริมาณดินตัด",
      tone: "cut" as const,
      leftLabel: "ปริมาณดินจาก LiDAR",
      leftValue: cutLidar,
      rightLabel: "ปริมาณดินจาก BOQ",
      rightValue: cutBoq,
      difference: cutDifference,
      noteWord: comparisonWord(cutLidar, cutBoq),
      noteKey: "boqComparison.cut.note",
    },
    {
      id: "fill",
      title: "ปริมาณดินถม",
      tone: "fill" as const,
      leftLabel: "ปริมาณดินจาก BOQ",
      leftValue: fillBoq,
      rightLabel: "ปริมาณดินจาก LiDAR",
      rightValue: fillLidar,
      difference: fillDifference,
      noteWord: comparisonWord(fillLidar, fillBoq),
      noteKey: "boqComparison.fill.note",
    },
  ];

  return (
    <div className="fcf-font-size-fixed border border-[#9BC7AD] bg-[#E8F5ED] px-3 py-3 text-[#1F2A27]">
      <h4 className="text-[13px] font-bold leading-[18px] text-[#24322D]">
        {renderInlineMarkdown(heading)}
      </h4>
      <div className="mt-3 space-y-4">
        {formulaSections.map((section, index) => (
          <div key={section.id}>
            {index > 0 ? (
              <div className="mb-4 border-t border-[#7EC59E]" />
            ) : null}
            <div
              className={`rounded-[4px] bg-white px-3 py-1.5 text-center text-[11px] font-bold ${
                section.tone === "cut" ? "text-[#F05A3D]" : "text-[#00813C]"
              }`}
            >
              {section.title}
            </div>
            <div className="mt-3 grid grid-cols-[1fr_18px_1fr_18px_1fr] items-center gap-2">
              <FormulaMetricCard
                label={section.leftLabel}
                value={formatM3(section.leftValue)}
              />
              <FormulaOperator operator="-" />
              <FormulaMetricCard
                label={section.rightLabel}
                value={formatM3(section.rightValue)}
              />
              <FormulaOperator operator="=" />
              <FormulaMetricCard
                label="ส่วนต่างระหว่าง BOQ และ LiDAR"
                value={formatM3(section.difference)}
              />
            </div>
            <p className="mt-2 text-[10px] leading-[14px] text-[#24322D]">
              <strong className="font-bold">หมายเหตุ:</strong>{" "}
              {renderInlineMarkdown(
                overrideString(
                  section.noteKey,
                  comparisonNote(
                    section.id === "cut" ? "ตัด" : "ถม",
                    section.noteWord,
                  ),
                ),
              )}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function FormulaMetricCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-h-[54px] rounded-[4px] bg-white px-3 py-2">
      <p className="text-[10px] leading-[13px] text-[#24322D]">{label}</p>
      <p className="mt-1 whitespace-nowrap text-[17px] font-bold leading-[21px] text-[#17242A]">
        {value}
      </p>
    </div>
  );
}

function FormulaOperator({ operator }: { operator: "-" | "=" }) {
  return (
    <div className="text-center text-[16px] font-bold leading-none text-[#24322D]">
      {operator}
    </div>
  );
}

function ProjectSummaryView({
  facts,
  content,
  layout,
  binding,
  renderFigureResizeHandle,
}: {
  facts: FullCutFillFacts;
  content: ProjectSummaryContent;
  layout: FullCutFillRenderLayout;
  binding?: ComponentFactBinding;
  renderFigureResizeHandle?: (figureId: string) => ReactNode;
}) {
  const { project, surveySegments } = facts;
  const overrideString = (key: string, fallback: string) => {
    const override = binding?.overrides[`project.${key}`];
    return typeof override === "string" ? override : fallback;
  };
  const overrideNumber = (key: string, fallback: number | null) => {
    const override = binding?.overrides[`project.${key}`];
    return typeof override === "number" ? override : fallback;
  };
  const totalDistanceKm =
    overrideNumber("totalDistanceKm", project.totalDistanceKm) ??
    getSurveyTotalDistanceKm(surveySegments);
  const firstSegment = surveySegments[0];
  const lastSegment = surveySegments[surveySegments.length - 1];
  const stationIntervalCount = surveySegments.reduce(
    (total, segment) =>
      total + Math.max(0, segment.stationSeries.length - 1),
    0,
  );
  const formatProvince = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return "";
    return trimmed.startsWith("จ.") ? trimmed : `จ.${trimmed}`;
  };
  const projectValue = [
    overrideString("projectName", project.projectName).trim(),
    overrideString("highwayNumber", project.highwayNumber).trim(),
    removeStationRangeText(overrideString("routeName", project.routeName)),
    formatProvince(overrideString("province", project.province)),
  ]
    .filter(Boolean)
    .join("\n");
  const coordinateText = (
    latitude: number | null | undefined,
    longitude: number | null | undefined,
  ) =>
    latitude === null ||
    latitude === undefined ||
    longitude === null ||
    longitude === undefined
      ? ""
      : `Latitude: ${latitude.toFixed(6)} | Longitude: ${longitude.toFixed(6)}`;

  const overviewRows = [
    { label: "โครงการ", value: projectValue || "—" },
    {
      label: "ระยะทางรวม",
      value: formatThaiDistanceKm(totalDistanceKm),
    },
    {
      label: "กิโลเมตร เริ่มต้น",
      value: [
        firstSegment?.startStation || "—",
        coordinateText(
          firstSegment?.startLatitude,
          firstSegment?.startLongitude,
        ),
      ]
        .filter(Boolean)
        .join("\n"),
    },
    {
      label: "กิโลเมตร สิ้นสุด",
      value: [
        lastSegment?.endStation || "—",
        coordinateText(lastSegment?.endLatitude, lastSegment?.endLongitude),
      ]
        .filter(Boolean)
        .join("\n"),
    },
    {
      label: "เขตห้ามการบิน",
      value:
        overrideString("flightRestriction", project.flightRestriction).trim() ||
        "ไม่ระบุ",
    },
    {
      label: "หมายเหตุ",
      value: overrideString("projectNotes", project.projectNotes).trim() || "—",
    },
  ];

  const surveyRows = [
    { label: "โครงการ", value: projectValue || "—" },
    {
      label: "ระยะทางรวม",
      value: formatThaiDistanceKm(totalDistanceKm),
    },
    {
      label: "ช่วงสำรวจ",
      value:
        surveySegments
          .map(
            (segment, index) =>
              `ช่วงที่ ${index + 1}\nกม. ${segment.startStation || "—"} – กม. ${segment.endStation || "—"}\nระยะทาง ${formatThaiNumber(segment.distanceKm, "กม.")}`,
          )
          .join("\n") || "—",
    },
    ...surveySegments.slice(0, 2).map((segment, index) => ({
      label: `ช่วงที่ ${index + 1}`,
      value: [
        `เริ่มต้น\nกม. ${segment.startStation || "—"}`,
        coordinateText(segment.startLatitude, segment.startLongitude),
        `สิ้นสุด\nกม. ${segment.endStation || "—"}`,
        coordinateText(segment.endLatitude, segment.endLongitude),
      ]
        .filter(Boolean)
        .join("\n"),
    })),
    {
      label: "เขตห้ามการบิน",
      value:
        overrideString("flightRestriction", project.flightRestriction).trim() ||
        "ไม่ระบุ",
    },
    {
      label: "หมายเหตุ",
      value: overrideString("projectNotes", project.projectNotes).trim() || "—",
    },
  ];

  const routeValue = [
    overrideString("highwayNumber", project.highwayNumber).trim(),
    removeStationRangeText(overrideString("routeName", project.routeName)),
    formatProvince(overrideString("province", project.province)),
  ]
    .filter(Boolean)
    .join("\n");
  const intervalDistance = (segment: FullCutFillSurveySegment) => {
    const stationMeters = segment.stationSeries
      .map((row) => parseStationMeters(row.station))
      .filter((value): value is number => value !== null)
      .sort((left, right) => left - right);
    const distances = stationMeters
      .slice(1)
      .map((value, index) => value - stationMeters[index])
      .filter((value) => value > 0);
    if (distances.length === 0) return "—";
    const sorted = [...distances].sort((left, right) => left - right);
    const middle = Math.floor(sorted.length / 2);
    const median =
      sorted.length % 2 === 0
        ? (sorted[middle - 1] + sorted[middle]) / 2
        : sorted[middle];
    return `ประมาณ ${median.toLocaleString("en-US", {
      maximumFractionDigits: 0,
    })} เมตร`;
  };
  const distributionRows = [
    {
      label: "แนวโครงการ",
      value: routeValue || "—",
    },
    ...surveySegments.map((segment, index) => ({
      label: `ช่วงโครงการที่ ${index + 1}`,
      value: `กม. ${segment.startStation || "—"} – ${segment.endStation || "—"}`,
    })),
    {
      label: "ระยะทางรวม",
      value: formatThaiDistanceKm(totalDistanceKm),
    },
    ...surveySegments.map((segment, index) => ({
      label: `ระยะคำนวณช่วงที่ ${index + 1}`,
      value: intervalDistance(segment),
    })),
    {
      label: "จำนวนช่วงคำนวณในตาราง",
      value: stationIntervalCount
        ? `${stationIntervalCount.toLocaleString("en-US")} ช่วง`
        : "—",
    },
  ];

  const rows =
    content.variant === "survey_scope"
      ? surveyRows
      : content.variant === "earthwork_distribution"
        ? distributionRows
        : overviewRows;
  const displayedFigures =
    content.variant === "earthwork_distribution"
      ? [
          ...surveySegments.map((segment, index) => {
            const existing = content.figures.find(
              (item) => item.segmentId === segment.id,
            );
            return (
              existing ?? {
                id: `empty-${segment.id}`,
                segmentId: segment.id,
                figure: {
                  assetId: "",
                  storagePath: "",
                  url: "",
                  alt: "",
                  caption: "",
                  figureLabel: segment.label || `ช่วงที่ ${index + 1}`,
                  credit: "",
                  displayMode: "contain" as const,
                  captionPlacement: "bottom" as const,
                  frameHeightMm: 58,
                },
              }
            );
          }),
          ...content.figures.filter(
            (item) =>
              !surveySegments.some((segment) => segment.id === item.segmentId),
          ),
        ]
      : content.figures;
  const displayedFigureHeightMm = displayedFigures.reduce(
    (total, item) => total + (item.figure.frameHeightMm ?? 58),
    0,
  );
  const displayedFigureChromePx =
    displayedFigures.length > 0
      ? displayedFigures.length * 32 + 6
      : 0;

  return (
    <div className="fcf-font-size-fixed bg-white">
      <div
        className={`grid gap-5 ${
          layout === "a4"
            ? "grid-cols-[62fr_38fr]"
            : "lg:grid-cols-[62fr_38fr]"
        }`}
      >
        <div>
          <dl
            className={
              content.variant === "earthwork_distribution"
                ? "grid"
                : ""
            }
            style={
              content.variant === "earthwork_distribution"
                ? {
                    gridTemplateRows: `repeat(${rows.length}, minmax(max-content, 1fr))`,
                    height:
                      displayedFigures.length > 0
                        ? `calc(${displayedFigureHeightMm}mm + ${displayedFigureChromePx}px)`
                        : undefined,
                    minHeight: `${Math.max(1, rows.length) * 52}px`,
                  }
                : undefined
            }
          >
            {rows.map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-[44%_minmax(0,1fr)] items-center gap-5 border-b border-[#D6DBD8] py-1.5 first:pt-0"
              >
                <dt
                  className={`text-[12pt] font-bold leading-[16pt] text-[#343A36] ${
                    row.label === "จำนวนช่วงคำนวณในตาราง"
                      ? "whitespace-nowrap"
                      : ""
                  }`}
                >
                  {row.label}
                </dt>
                <dd
                  className={`break-words text-[#343A36] ${
                    content.variant === "survey_scope" &&
                    /^(ช่วงสำรวจ|ช่วงที่ \d+)$/.test(row.label)
                      ? "text-[9pt] leading-[12pt]"
                      : "text-[12pt] leading-[16pt]"
                  }`}
                >
                  {renderProjectTableValue(row.value || "—")}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        {content.figures.length > 0 ||
        content.variant === "earthwork_distribution" ? (
          <div>
            {displayedFigures.map((item, index) => {
              const segment = surveySegments.find(
                (candidate) => candidate.id === item.segmentId,
              );
              const isGeneratedPlaceholder = item.id.startsWith("empty-");
              const figure = {
                ...item.figure,
                figureLabel: item.figure.figureLabel.trim()
                  ? item.figure.figureLabel
                  : isGeneratedPlaceholder
                    ? segment?.label || `ช่วงที่ ${index + 1}`
                    : "",
              };
              return (
                <div
                  key={item.id}
                  className="relative"
                  data-project-summary-figure-id={item.id}
                >
                  <FullCutFillSelfSettlingFigure
                    componentId={`${item.id}-project-summary`}
                    content={figure}
                    layout={layout}
                    compactFrame
                    compactFrameFlushTop={index > 0}
                  />
                  {renderFigureResizeHandle?.(item.id)}
                </div>
              );
            })}
          </div>
        ) : (
          <figure className="relative min-h-64 overflow-hidden bg-[#E5E7EB]">
            <div
              className="absolute inset-0 bg-cover bg-center grayscale"
              style={{
                backgroundImage: "url('/design/nila-cut-fill-route-map.png')",
              }}
            />
            <figcaption className="absolute inset-x-0 bottom-0 bg-[#0D2E52]/78 px-3 py-2 text-[9px] font-semibold text-white">
              ภาพรวมแนวเส้นทางโครงการ
            </figcaption>
          </figure>
        )}
      </div>
    </div>
  );
}

function VolumeSummaryView({
  facts,
  methods,
  metric,
  binding,
}: {
  facts: FullCutFillFacts;
  methods: VolumeSummaryMethods;
  metric: VolumeSummaryMetric;
  binding?: ComponentFactBinding;
  layout: FullCutFillRenderLayout;
}) {
  if (methods === "boq_lidar_comparison") {
    return (
      <ProjectSummaryBoqLidarComparisonView facts={facts} binding={binding} />
    );
  }
  if (methods === "both") {
    return (
      <VolumeMethodComparison
        facts={facts}
        metric={metric}
        binding={binding}
      />
    );
  }

  const showAverage =
    methods === "average_end_area";
  const showSurface =
    methods === "surface_to_surface";

  return (
    <div className="space-y-3">
      {showAverage ? (
        <VolumeMethodBlock
          title="Average End Area"
          value={facts.volumes.averageEndArea}
          metric={metric}
          binding={binding}
          overridePrefix="volumes.averageEndArea"
        />
      ) : null}
      {showSurface ? (
        <VolumeMethodBlock
          title="Surface to Surface"
          value={facts.volumes.surfaceToSurface}
          metric={metric}
          binding={binding}
          overridePrefix="volumes.surfaceToSurface"
        />
      ) : null}
    </div>
  );
}

function BoqSummaryView({
  facts,
  layout,
  view,
  binding,
}: {
  facts: FullCutFillFacts;
  layout: FullCutFillRenderLayout;
  view: BoqSummaryView;
  binding?: ComponentFactBinding;
}) {
  const numberOverride = (key: string, fallback: number | null) => {
    const override = binding?.overrides[`boqComparison.${key}`];
    return typeof override === "number" ? override : fallback;
  };
  const cut = {
    ...facts.boqComparison.cut,
    lidarCutM3: numberOverride(
      "cut.lidarCutM3",
      facts.boqComparison.cut.lidarCutM3,
    ),
    boqCutM3: numberOverride("cut.boqCutM3", facts.boqComparison.cut.boqCutM3),
    differenceM3: numberOverride(
      "cut.differenceM3",
      facts.boqComparison.cut.differenceM3,
    ),
  };
  const fill = {
    ...facts.boqComparison.fill,
    lidarFillM3: numberOverride(
      "fill.lidarFillM3",
      facts.boqComparison.fill.lidarFillM3,
    ),
    boqFillM3: numberOverride(
      "fill.boqFillM3",
      facts.boqComparison.fill.boqFillM3,
    ),
    differenceM3: numberOverride(
      "fill.differenceM3",
      facts.boqComparison.fill.differenceM3,
    ),
  };
  const showCut = view !== "fill";
  const showFill = view !== "cut";
  const showBaseValues = view === "both" || view === "cut" || view === "fill";
  const showDifference = showBaseValues || view === "difference";
  const showVariance = showBaseValues || view === "variance";
  const cutVariance =
    cut.differenceM3 !== null && cut.boqCutM3 !== null && cut.boqCutM3 !== 0
      ? `${formatOptionalNumber(
          (cut.differenceM3 / Math.abs(cut.boqCutM3)) * 100,
          { maximumFractionDigits: 2 },
        )}%`
      : "—";
  const fillVariance =
    fill.differenceM3 !== null &&
    fill.boqFillM3 !== null &&
    fill.boqFillM3 !== 0
      ? `${formatOptionalNumber(
          (fill.differenceM3 / Math.abs(fill.boqFillM3)) * 100,
          { maximumFractionDigits: 2 },
        )}%`
      : "—";
  return (
    <div className="border-t-2 border-[var(--fcf-accent,#00813C)] pt-3">
      <h4 className="text-sm font-extrabold text-[var(--fcf-accent,#00813C)]">BOQ comparison</h4>
      <p className="mt-1 text-[10px] text-[#738078]">
        LiDAR quantities compared with the approved bill of quantities.
      </p>
      <div
        className={`mt-3 grid gap-3 ${
          showCut && showFill ? twoColumnGridClass(layout, "lg") : "grid-cols-1"
        }`}
      >
        {showCut ? (
        <div className="rounded-md bg-[#FEF3EE] p-4">
          <h5 className="text-xs font-extrabold uppercase tracking-wide text-[#9C3808]">Cut comparison</h5>
          <dl className="mt-3 space-y-2">
            {showBaseValues ? (
              <>
                <FactRow
                  label="LiDAR calculated cut"
                  value={formatOptionalNumberWithUnit(cut.lidarCutM3, "m³")}
                />
                <FactRow
                  label="BOQ cut"
                  value={formatOptionalNumberWithUnit(cut.boqCutM3, "m³")}
                />
              </>
            ) : null}
            {showDifference ? <FactRow
              label="Difference"
              value={formatOptionalNumberWithUnit(cut.differenceM3, "m³")}
            /> : null}
            {showVariance ? <FactRow label="Variance" value={cutVariance} /> : null}
          </dl>
        </div>
        ) : null}
        {showFill ? (
        <div className="rounded-md bg-[#EAF5ED] p-4">
          <h5 className="text-xs font-extrabold uppercase tracking-wide text-[#087044]">Fill comparison</h5>
          <dl className="mt-3 space-y-2">
            {showBaseValues ? (
              <>
                <FactRow
                  label="BOQ fill"
                  value={formatOptionalNumberWithUnit(fill.boqFillM3, "m³")}
                />
                <FactRow
                  label="LiDAR calculated fill"
                  value={formatOptionalNumberWithUnit(fill.lidarFillM3, "m³")}
                />
              </>
            ) : null}
            {showDifference ? <FactRow
              label="Difference"
              value={formatOptionalNumberWithUnit(fill.differenceM3, "m³")}
            /> : null}
            {showVariance ? <FactRow label="Variance" value={fillVariance} /> : null}
          </dl>
        </div>
        ) : null}
      </div>
    </div>
  );
}

function tableDecimalPlaces(sizing: Partial<TableSizingContent> | undefined): number {
  const value = sizing?.decimalPlaces;
  if (typeof value !== "number" || !Number.isFinite(value)) return 2;
  return Math.min(4, Math.max(0, Math.round(value)));
}

function stationCell(value: number | null, decimalPlaces: number): string {
  if (value === null) return "—";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  });
}

function sizedColumns(count: number, widths?: number[]): number[] {
  if (count <= 0) return [];
  const fallback = Array.from({ length: count }, () => 100 / count);
  if (!widths || widths.length !== count) return fallback;
  const clamped = widths.map((width) => Math.max(6, width));
  const total = clamped.reduce((sum, width) => sum + width, 0);
  if (total <= 0) return fallback;
  return clamped.map((width) => (width / total) * 100);
}

function tableSizingValue(
  sizing: Partial<TableSizingContent> | undefined,
  key: "headerHeightPx" | "rowHeightPx",
  fallback: number,
): number {
  const value = sizing?.[key];
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return key === "headerHeightPx"
    ? Math.min(96, Math.max(24, value))
    : Math.min(72, Math.max(22, value));
}

function intervalFillCell(point: FullCutFillSurveySegment["stationSeries"][number], decimalPlaces: number): string {
  if (point.intervalCutM3 === null || point.intervalFillM3 === null) return "—";
  return stationCell(point.intervalCutM3 - point.intervalFillM3 - (point.intervalVolumeM3 ?? 0), decimalPlaces);
}

function StationTableView({
  facts,
  content,
}: {
  facts: FullCutFillFacts;
  content: { segmentId: string; sizing?: Partial<TableSizingContent> };
}) {
  const { segmentId, sizing } = content;
  const segment = facts.surveySegments.find((s) => s.id === segmentId);

  if (!segment) {
    return (
      <div className="rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] p-4 text-center">
        <p className="text-sm font-medium text-[#2B2B2B]">
          No segment selected
        </p>
        <p className="mt-1 text-xs text-[#6B7280]">
          Pick a survey segment for this table in the component editor.
        </p>
      </div>
    );
  }

  const points = segment.stationSeries;
  const columns = sizedColumns(6, sizing?.columnWidthsPercent);
  const headerColumns = sizedColumns(6, sizing?.headerColumnWidthsPercent);
  const headerHeight = tableSizingValue(sizing, "headerHeightPx", 42);
  const rowHeight = tableSizingValue(sizing, "rowHeightPx", 30);
  const decimalPlaces = tableDecimalPlaces(sizing);

  return (
    <div className="bg-white">
      <div className="mb-1 flex items-end justify-between gap-3 text-[10px] font-bold leading-tight text-[#2B2B2B]">
        <h4 className="min-w-0">
          ตารางแสดงปริมาณดินตัดและดินถมตามแนวโครงการ
        </h4>
        <p className="shrink-0">หน่วย : ลูกบาศก์เมตร (ลบ.ม.)</p>
      </div>
      {points.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-4 py-4 text-center text-sm text-[#6B7280]">
          No station rows entered for this segment.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse table-fixed border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_32%,white)] bg-white text-center">
            <colgroup>
              {columns.map((width, index) => (
                <col key={index} style={{ width: `${width}%` }} />
              ))}
            </colgroup>
            <thead>
              <tr className="bg-[var(--fcf-accent,#00813C)] text-[13px] font-bold leading-[1.15] text-white">
                <th rowSpan={2} className="border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_32%,white)] px-3 py-2" style={{ height: headerHeight, width: `${headerColumns[0]}%` }}>
                  Station
                </th>
                <th rowSpan={2} className="border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_32%,white)] px-3 py-2" style={{ height: headerHeight, width: `${headerColumns[1]}%` }}>
                  Cum.
                  <br />
                  Cut Vol.
                  <br />
                  <span className="font-medium">(ลบ.ม.)</span>
                </th>
                <th rowSpan={2} className="border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_32%,white)] px-3 py-2" style={{ height: headerHeight, width: `${headerColumns[2]}%` }}>
                  Cum.
                  <br />
                  Fill Vol.
                  <br />
                  <span className="font-medium">(ลบ.ม.)</span>
                </th>
                <th colSpan={2} className="border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_32%,white)] px-3 py-2" style={{ height: headerHeight, width: `${headerColumns[3] + headerColumns[4]}%` }}>
                  Volume @250 m
                </th>
                <th rowSpan={2} className="border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_32%,white)] px-3 py-2" style={{ height: headerHeight, width: `${headerColumns[5]}%` }}>
                  Cum.
                  <br />
                  Net Vol.
                  <br />
                  <span className="font-medium">(ลบ.ม.)</span>
                </th>
              </tr>
              <tr className="bg-[var(--fcf-accent,#00813C)] text-[11px] font-bold leading-[1.15] text-white">
                <th className="border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_32%,white)] px-3 py-2">
                  Cut
                </th>
                <th className="border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_32%,white)] px-3 py-2">
                  Fill
                </th>
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.id} className="border-b border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_18%,white)] text-[12px] font-semibold leading-[1.2] text-[#2B2B2B] even:bg-[color-mix(in_srgb,var(--fcf-accent,#00813C)_6%,white)]" style={{ height: rowHeight }}>
                  <td className="border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_18%,white)] px-3 py-2">
                    {point.station.trim() || "—"}
                  </td>
                  <td className="border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_18%,white)] px-3 py-2">
                    {stationCell(point.cumCutM3, decimalPlaces)}
                  </td>
                  <td className="border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_18%,white)] px-3 py-2">
                    {stationCell(point.cumFillM3, decimalPlaces)}
                  </td>
                  <td className="border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_18%,white)] px-3 py-2">
                    {stationCell(point.intervalVolumeM3, decimalPlaces)}
                  </td>
                  <td className="border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_18%,white)] px-3 py-2">
                    {intervalFillCell(point, decimalPlaces)}
                  </td>
                  <td className="border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_18%,white)] px-3 py-2">
                    {stationCell(point.cumNetM3, decimalPlaces)}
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

const CHART_WIDTH = 720;
const CHART_HEIGHT = 320;
const CHART_PAD_LEFT = 64;
const CHART_PAD_RIGHT = 16;
const CHART_PAD_TOP = 16;
const CHART_PAD_BOTTOM = 40;

type IntervalVolumePlotPoint = {
  point: FullCutFillSurveySegment["stationSeries"][number];
  value: number;
};

function finiteChartNumber(value: number | null): value is number {
  return value !== null && Number.isFinite(value);
}

function signedVolumeChartValue(
  point: FullCutFillSurveySegment["stationSeries"][number],
): number | null {
  if (finiteChartNumber(point.cumNetM3)) return point.cumNetM3;
  if (
    finiteChartNumber(point.intervalCutM3) &&
    finiteChartNumber(point.intervalFillM3)
  ) {
    return point.intervalCutM3 - point.intervalFillM3;
  }
  if (finiteChartNumber(point.intervalVolumeM3)) return point.intervalVolumeM3;
  return null;
}

function IntervalVolumeChartView({
  facts,
  content,
}: {
  facts: FullCutFillFacts;
  content: { segmentId: string; title?: string };
}) {
  const segment = facts.surveySegments.find((s) => s.id === content.segmentId);

  if (!segment) {
    return (
      <div className="rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] p-4 text-center">
        <p className="text-sm font-medium text-[#2B2B2B]">
          No segment selected
        </p>
        <p className="mt-1 text-xs text-[#6B7280]">
          Pick a survey segment for this chart in the component editor.
        </p>
      </div>
    );
  }

  const plottable = segment.stationSeries
    .map((point) => ({
      point,
      value: signedVolumeChartValue(point),
    }))
    .filter((item): item is IntervalVolumePlotPoint => item.value !== null);

  const title =
    content.title?.trim() ||
    `Interval Volume Chart — ${segment.label.trim() || "Segment"}`;
  const header = (
    <h4
      data-interval-chart-title="true"
      className="text-sm font-bold text-[#2B2B2B]"
    >
      {title}
    </h4>
  );

  if (plottable.length < 2) {
    return (
      <div className="rounded-lg border border-[color-mix(in_srgb,var(--fcf-accent,#0869D8)_24%,white)] bg-white p-4">
        {header}
        <p className="mt-3 rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-4 py-4 text-center text-sm text-[#6B7280]">
          Add at least two station rows with an interval volume to draw this
          chart.
        </p>
      </div>
    );
  }

  const plotWidth = CHART_WIDTH - CHART_PAD_LEFT - CHART_PAD_RIGHT;
  const plotHeight = CHART_HEIGHT - CHART_PAD_TOP - CHART_PAD_BOTTOM;

  const parsedMeters = plottable.map(({ point }) => parseStationMeters(point.station));
  const allParsed = parsedMeters.every((value) => value !== null);
  const xValues = allParsed
    ? (parsedMeters as number[])
    : plottable.map((_, index) => index);
  const yValues = plottable.map(({ value }) => value);

  const xMin = Math.min(...xValues);
  const xMax = Math.max(...xValues);
  const rawYMin = Math.min(0, ...yValues);
  const rawYMax = Math.max(0, ...yValues);
  const yRange = rawYMax - rawYMin || 1;
  const yPad = yRange * 0.1;
  const yMin = rawYMin - yPad;
  const yMax = rawYMax + yPad;

  function scaleX(x: number): number {
    if (xMax === xMin) return CHART_PAD_LEFT + plotWidth / 2;
    return CHART_PAD_LEFT + ((x - xMin) / (xMax - xMin)) * plotWidth;
  }

  function scaleY(y: number): number {
    return CHART_PAD_TOP + ((yMax - y) / (yMax - yMin)) * plotHeight;
  }

  const zeroY = scaleY(0);
  const points = plottable.map(({ point, value }, index) => ({
    x: scaleX(xValues[index]),
    y: scaleY(value),
    station: point.station,
    value,
  }));

  const labelStep = Math.max(1, Math.ceil(points.length / 8));
  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <div className="rounded-lg border border-[color-mix(in_srgb,var(--fcf-accent,#0869D8)_24%,white)] bg-white p-4">
      {header}
      <div className="mt-3 overflow-x-auto">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          role="img"
          aria-label={`Interval volume chart for ${segment.label.trim() || "segment"}`}
          className="w-full min-w-[480px]"
        >
          {points.map((p, index) => (
            <line
              key={`grid-${index}`}
              x1={p.x}
              y1={CHART_PAD_TOP}
              x2={p.x}
              y2={CHART_PAD_TOP + plotHeight}
              stroke="color-mix(in srgb, var(--fcf-accent, #0869D8) 14%, white)"
              strokeWidth={1}
            />
          ))}
          <line
            x1={CHART_PAD_LEFT}
            y1={zeroY}
            x2={CHART_PAD_LEFT + plotWidth}
            y2={zeroY}
            stroke="#EF4B4D"
            strokeWidth={1.5}
          />
          <polyline
            points={polylinePoints}
            fill="none"
            stroke="var(--fcf-accent,#0869D8)"
            strokeWidth={2}
          />
          {points.map((p, index) => (
            <circle
              key={`marker-${index}`}
              cx={p.x}
              cy={p.y}
              r={3}
              fill="var(--fcf-accent,#0869D8)"
            />
          ))}
          <text
            x={CHART_PAD_LEFT - 8}
            y={CHART_PAD_TOP + 4}
            textAnchor="end"
            fontSize={10}
            fill="#6B7280"
          >
            {formatOptionalNumber(yMax, { maximumFractionDigits: 0 })}
          </text>
          <text
            x={CHART_PAD_LEFT - 8}
            y={zeroY + 4}
            textAnchor="end"
            fontSize={10}
            fill="#6B7280"
          >
            0
          </text>
          <text
            x={CHART_PAD_LEFT - 8}
            y={CHART_PAD_TOP + plotHeight}
            textAnchor="end"
            fontSize={10}
            fill="#6B7280"
          >
            {formatOptionalNumber(yMin, { maximumFractionDigits: 0 })}
          </text>
          {points.map((p, index) =>
            index % labelStep === 0 ? (
              <text
                key={`label-${index}`}
                x={p.x}
                y={CHART_PAD_TOP + plotHeight + 20}
                textAnchor="middle"
                fontSize={10}
                fill="#6B7280"
              >
                {p.station.trim() || "—"}
              </text>
            ) : null,
          )}
        </svg>
      </div>
    </div>
  );
}

const RANKED_INTERVAL_LIMIT = 5;

function rankedIntervalLabel(metric: RankedIntervalMetric): string {
  return metric === "cut" ? "ปริมาณดินตัด" : "ปริมาณดินถม";
}

function RankedIntervalListView({
  facts,
  content,
}: {
  facts: FullCutFillFacts;
  content: { metric: RankedIntervalMetric; heading?: string };
}) {
  const { metric } = content;
  const ranked = computeRankedIntervals(facts, metric, RANKED_INTERVAL_LIMIT);
  const toneColor = metric === "cut" ? "#F05B45" : "#00813C";
  const maxValue = ranked.reduce(
    (max, item) => Math.max(max, item.volumeM3),
    0,
  );
  const heading =
    content.heading?.trim() ||
    `จัดอันดับจาก **${rankedIntervalLabel(metric)}** ที่เกิดขึ้นในแต่ละช่วงกิโลเมตร`;

  return (
    <div
      className="bg-white"
      style={{ "--ranked-interval-tone": toneColor } as CSSProperties}
    >
      <h4
        className="text-[16px] font-bold leading-tight text-[#2B2B2B] [&_strong]:font-bold"
      >
        <span className="[&_strong]:text-[var(--ranked-interval-tone)]">
          {renderInlineMarkdown(heading)}
        </span>
      </h4>
      {ranked.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-4 py-4 text-center text-sm text-[#6B7280]">
          Add at least two station rows to a segment to rank intervals.
        </p>
      ) : (
        <table className="mt-3 w-full border-collapse table-fixed text-[14px] leading-tight">
          <thead>
            <tr className="bg-[color-mix(in_srgb,var(--fcf-accent,#845F2F)_14%,white)] text-left font-bold text-[#2B2B2B]">
              <th className="w-[9%] border border-[#E1E1E1] px-3 py-3 text-center">ลำดับ</th>
              <th className="w-[29%] border border-[#E1E1E1] px-4 py-3">ช่วงกิโลเมตร</th>
              <th className="border border-[#E1E1E1] px-4 py-3">ปริมาณดิน</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((interval, index) => {
              const widthPercent =
                maxValue > 0 ? (interval.volumeM3 / maxValue) * 100 : 0;
              return (
                <tr key={`${interval.segmentId}-${index}`} className="font-bold text-[#2B2B2B]">
                  <td className="border border-[#E1E1E1] px-3 py-3 text-center">
                    {index + 1}
                  </td>
                  <td className="border border-[#E1E1E1] px-4 py-3">
                    {interval.fromStation.trim() || "—"} – {interval.toStation.trim() || "—"}
                  </td>
                  <td className="border border-[#E1E1E1] px-3 py-2">
                    <div className="grid grid-cols-[minmax(0,1fr)_112px] items-center gap-3">
                      <div className="h-[25px] bg-transparent">
                        <div
                          className="h-full bg-[color-mix(in_srgb,var(--ranked-interval-tone)_22%,white)]"
                          style={{ width: `${widthPercent}%` }}
                        />
                      </div>
                      <span className="text-right">
                        {formatOptionalNumber(interval.volumeM3, {
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

type HaulPlanInterval = {
  id: string;
  startStation: string;
  endStation: string;
  startM: number;
  endM: number;
  midpointM: number;
  cutM3: number;
  fillM3: number;
  netM3: number;
};

const HAUL_PLAN_ALL_SEGMENTS_ID = "__all_survey_segments__";

function formatStationRange(startStation: string, endStation: string): string {
  const start = startStation.trim() || "—";
  const end = endStation.trim() || "—";
  return `${start} – ${end}`;
}

function segmentLabelWithRange(
  _segment: FullCutFillSurveySegment,
  index: number,
): string {
  return `ช่วงสำรวจที่ ${index + 1}`;
}

function formatHaulMeters(value: number): string {
  return value.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

function roundedHaulDistance(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(500, Math.round(value / 100) * 100);
}

function formatHaulDistance(
  cut: HaulPlanInterval,
  fill: HaulPlanInterval,
): string {
  const distances = [
    Math.abs(cut.startM - fill.startM),
    Math.abs(cut.startM - fill.endM),
    Math.abs(cut.endM - fill.startM),
    Math.abs(cut.endM - fill.endM),
  ].filter((value) => Number.isFinite(value));
  if (distances.length === 0) return "—";
  const min = roundedHaulDistance(Math.min(...distances));
  const max = roundedHaulDistance(Math.max(...distances));
  if (min === max) return `ประมาณ ${formatHaulMeters(min)} ม.`;
  return `ประมาณ ${formatHaulMeters(min)} – ${formatHaulMeters(max)} ม.`;
}

function buildHaulPlanIntervals(
  segment: FullCutFillSurveySegment,
): HaulPlanInterval[] {
  const intervals: HaulPlanInterval[] = [];
  for (let index = 1; index < segment.stationSeries.length; index += 1) {
    const previous = segment.stationSeries[index - 1];
    const current = segment.stationSeries[index];
    const parsedStart = parseStationMeters(previous.station);
    const parsedEnd = parseStationMeters(current.station);
    const startM = parsedStart ?? (index - 1) * 500;
    const endM = parsedEnd ?? index * 500;
    const cutM3 = intervalValue(current, previous, "cut") ?? 0;
    const fillM3 = intervalValue(current, previous, "fill") ?? 0;
    const netM3 = cutM3 - fillM3;

    if (Math.abs(netM3) < 0.005) continue;

    intervals.push({
      id: `${previous.id}-${current.id}`,
      startStation: previous.station,
      endStation: current.station,
      startM,
      endM,
      midpointM: (startM + endM) / 2,
      cutM3,
      fillM3,
      netM3,
    });
  }
  return intervals;
}

function selectNearestCutPool(
  fill: HaulPlanInterval,
  cutPools: Array<{ interval: HaulPlanInterval; remainingM3: number }>,
): { interval: HaulPlanInterval; remainingM3: number } | null {
  return cutPools
    .filter((pool) => pool.remainingM3 > 0)
    .sort((a, b) => {
      const distanceA = Math.abs(a.interval.midpointM - fill.midpointM);
      const distanceB = Math.abs(b.interval.midpointM - fill.midpointM);
      if (distanceA !== distanceB) return distanceA - distanceB;
      return b.remainingM3 - a.remainingM3;
    })[0] ?? null;
}

function buildHaulPlanRows(intervals: HaulPlanInterval[], rowCount: number) {
  const cutPools = intervals
    .filter((interval) => interval.netM3 > 0)
    .map((interval) => ({ interval, remainingM3: interval.netM3 }));
  const fillIntervals = intervals
    .filter((interval) => interval.netM3 < 0)
    .sort((a, b) => Math.abs(b.netM3) - Math.abs(a.netM3))
    .slice(0, rowCount);

  return fillIntervals
    .map((fill, index) => {
      const cutPool = selectNearestCutPool(fill, cutPools);
      if (!cutPool) return null;
      const demandM3 = Math.abs(fill.netM3);
      cutPool.remainingM3 = Math.max(0, cutPool.remainingM3 - demandM3);
      return {
        index: index + 1,
        fill,
        cut: cutPool.interval,
        demandM3,
      };
    })
    .filter(
      (
        row,
      ): row is {
        index: number;
        fill: HaulPlanInterval;
        cut: HaulPlanInterval;
        demandM3: number;
      } => Boolean(row),
    );
}

function HaulPlanTableView({
  facts,
  content,
}: {
  facts: FullCutFillFacts;
  content: HaulPlanTableContent;
}) {
  const selectedSegments =
    content.segmentId === HAUL_PLAN_ALL_SEGMENTS_ID
      ? facts.surveySegments
      : [
          facts.surveySegments.find((item) => item.id === content.segmentId) ??
            facts.surveySegments[0],
        ].filter((segment): segment is FullCutFillSurveySegment =>
          Boolean(segment),
        );
  const rowCount =
    content.rowCount && Number.isFinite(content.rowCount)
      ? Math.max(1, Math.min(8, Math.round(content.rowCount)))
      : 3;

  if (selectedSegments.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] p-4 text-center">
        <p className="text-sm font-medium text-[#2B2B2B]">
          No survey segment selected
        </p>
        <p className="mt-1 text-xs text-[#6B7280]">
          Add station intervals in Facts, then select a segment.
        </p>
      </div>
    );
  }

  const intervals = selectedSegments.flatMap((segment) =>
    buildHaulPlanIntervals(segment),
  );
  const rows = buildHaulPlanRows(intervals, rowCount);

  return (
    <div className="overflow-hidden border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_22%,white)] bg-white">
      {rows.length === 0 ? (
        <div className="p-4 text-center text-sm text-[#6B7280]">
          No fill-demand and cut-source interval pairs found.
        </div>
      ) : (
        <table className="w-full table-fixed border-collapse text-[14px] leading-tight text-[#2B2B2B]">
          <thead>
            <tr className="bg-[color-mix(in_srgb,var(--fcf-accent,#00813C)_12%,white)] text-[15px] font-extrabold">
              <th className="w-[9%] border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_16%,#D6D6D6)] px-3 py-3 text-center">
                ลำดับ
              </th>
              <th className="w-[23%] border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_16%,#D6D6D6)] px-3 py-3 text-center">
                แหล่งดินตัด
              </th>
              <th className="w-[23%] border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_16%,#D6D6D6)] px-3 py-3 text-center">
                พื้นที่รับดินถม
              </th>
              <th className="w-[23%] border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_16%,#D6D6D6)] px-3 py-3 text-center">
                ความต้องการดินถม
                <br />
                ณ ปลายทาง
              </th>
              <th className="w-[22%] border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_16%,#D6D6D6)] px-3 py-3 text-center">
                ระยะขนส่ง
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ index, cut, fill, demandM3 }) => (
              <tr key={`${fill.id}-${index}`} className="font-bold">
                <td className="border border-[#E1E1E1] px-3 py-3 text-center">
                  {index}
                </td>
                <td className="border border-[#E1E1E1] px-3 py-3 text-center">
                  กม. {formatStationRange(cut.startStation, cut.endStation)}
                </td>
                <td className="border border-[#E1E1E1] px-3 py-3 text-center">
                  กม. {formatStationRange(fill.startStation, fill.endStation)}
                </td>
                <td className="border border-[#E1E1E1] px-3 py-3 text-center">
                  {formatOptionalNumber(demandM3, {
                    maximumFractionDigits: 2,
                  })}{" "}
                  ลบ.ม.
                </td>
                <td className="border border-[#E1E1E1] px-3 py-3 text-center">
                  {formatHaulDistance(cut, fill)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function MassBalanceSummaryView({
  facts,
  content,
}: {
  facts: FullCutFillFacts;
  content: MassBalanceSummaryContent;
}) {
  const segment =
    facts.surveySegments.find((item) => item.id === content.segmentId) ??
    facts.surveySegments[0];
  const lastStation = segment?.stationSeries.at(-1);
  const cutM3 = lastStation?.cumCutM3 ?? null;
  const fillM3 = lastStation?.cumFillM3 ?? null;
  const signedNet = cutM3 !== null && fillM3 !== null ? cutM3 - fillM3 : null;
  const netM3 = signedNet === null ? null : Math.abs(signedNet);
  const netClassification =
    signedNet === null
      ? ""
      : signedNet > 0
      ? "Cut"
      : signedNet < 0
        ? "Fill"
        : "Balanced";
  const fallbackSubheading = segment
    ? `${segment.label.trim() || "ช่วงสำรวจ"}: กิโลเมตร ${
        segment.startStation.trim() || "—"
      } – ${segment.endStation.trim() || "—"}`
    : "";
  const heading = content.heading?.trim();
  const subheading = content.subheading?.trim() || fallbackSubheading;
  const cards = [
    {
      id: "mass-balance-cut",
      label: content.cutLabel?.trim() || "Total cut volume",
      value: cutM3,
      unit: "m³",
      tag: "Cut",
      className: "text-[#F05B45]",
    },
    {
      id: "mass-balance-fill",
      label: content.fillLabel?.trim() || "Total fill volume",
      value: fillM3,
      unit: "m³",
      tag: "Fill",
      className: "text-[#00813C]",
    },
    {
      id: "mass-balance-net",
      label: content.netLabel?.trim() || "Net volume",
      value: netM3,
      unit: "m³",
      tag: netClassification,
      className: "text-[var(--fcf-accent,#845F2F)]",
    },
  ];

  return (
    <div className="border border-[color-mix(in_srgb,var(--fcf-accent,#845F2F)_28%,white)] bg-[color-mix(in_srgb,var(--fcf-accent,#845F2F)_10%,white)] p-4">
      {heading || subheading ? (
        <div className="mb-4 text-[var(--fcf-accent,#845F2F)]">
          {heading ? (
            <p className="text-[11px] font-bold leading-tight">
              {renderInlineMarkdown(heading)}
            </p>
          ) : null}
          {subheading ? (
            <p className="mt-1 text-[16px] font-bold leading-tight">
              {renderInlineMarkdown(subheading)}
            </p>
          ) : null}
        </div>
      ) : null}
      <div className="grid grid-cols-3 gap-3">
        {cards.map((card) => (
          <div
            key={card.id}
            className={`min-h-[68px] bg-white px-3 py-2 text-center ${card.className}`}
          >
            <p className="text-[12px] font-semibold leading-tight">
              {renderInlineMarkdown(card.label)}
            </p>
            <p className="mt-1 break-words text-[20px] font-bold leading-tight">
              {card.value === null
                ? "—"
                : formatOptionalNumber(Math.abs(card.value), {
                    maximumFractionDigits: 2,
                  })}
              <span className="ml-1 text-[12px] font-medium">{card.unit}</span>
            </p>
            {card.tag ? (
              <span className="mt-1 inline-block text-[10px] font-semibold">
                {card.tag}
              </span>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function FlowArrow() {
  return (
    <div className="flex w-[22px] shrink-0 items-center justify-center text-[20px] font-medium leading-none text-[#B8A5F2]">
      →
    </div>
  );
}

function CutSourceIcon() {
  return (
    <svg
      width="52"
      height="34"
      viewBox="0 0 52 34"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-[58px] w-[88px]"
    >
      <path opacity="0.16" d="M0 30L16 3L32 30H0Z" fill="#BE5912" />
      <path opacity="0.42" d="M6 30L16 7L26 30H6Z" fill="#BE5912" />
      <path d="M0 30H52" stroke="#BE5912" strokeWidth="1.5" />
      <path
        opacity="0.22"
        d="M48 17H34C33.4477 17 33 17.4477 33 18V29C33 29.5523 33.4477 30 34 30H48C48.5523 30 49 29.5523 49 29V18C49 17.4477 48.5523 17 48 17Z"
        fill="#BE5912"
      />
      <path opacity="0.5" d="M34 15H48L46 17H36L34 15Z" fill="#BE5912" />
    </svg>
  );
}

function TruckIcon() {
  return (
    <svg
      width="52"
      height="34"
      viewBox="0 0 52 34"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-[58px] w-[88px]"
    >
      <path
        opacity="0.18"
        d="M2 21H22V16H34L43 23V29H2V21Z"
        fill="#4A6882"
      />
      <path
        opacity="0.32"
        d="M17 13H4C3.44772 13 3 13.4477 3 14V21C3 21.5523 3.44772 22 4 22H17C17.5523 22 18 21.5523 18 21V14C18 13.4477 17.5523 13 17 13Z"
        fill="#4A6882"
      />
      <path
        opacity="0.55"
        d="M12 34C13.6569 34 15 32.6569 15 31C15 29.3431 13.6569 28 12 28C10.3431 28 9 29.3431 9 31C9 32.6569 10.3431 34 12 34Z"
        fill="#4A6882"
      />
      <path
        opacity="0.55"
        d="M34 34C35.6569 34 37 32.6569 37 31C37 29.3431 35.6569 28 34 28C32.3431 28 31 29.3431 31 31C31 32.6569 32.3431 34 34 34Z"
        fill="#4A6882"
      />
    </svg>
  );
}

function FillAreaIcon() {
  return (
    <svg
      width="52"
      height="34"
      viewBox="0 0 52 34"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-[58px] w-[88px]"
    >
      <path
        opacity="0.12"
        d="M49 23H3C2.44772 23 2 23.4477 2 24V30C2 30.5523 2.44772 31 3 31H49C49.5523 31 50 30.5523 50 30V24C50 23.4477 49.5523 23 49 23Z"
        fill="#29784C"
      />
      <path
        opacity="0.2"
        d="M44 17H8C7.44772 17 7 17.4477 7 18V24C7 24.5523 7.44772 25 8 25H44C44.5523 25 45 24.5523 45 24V18C45 17.4477 44.5523 17 44 17Z"
        fill="#29784C"
      />
      <path
        opacity="0.32"
        d="M37 11H15C14.4477 11 14 11.4477 14 12V18C14 18.5523 14.4477 19 15 19H37C37.5523 19 38 18.5523 38 18V12C38 11.4477 37.5523 11 37 11Z"
        fill="#29784C"
      />
      <path
        opacity="0.48"
        d="M32 6H20C19.4477 6 19 6.44772 19 7V12C19 12.5523 19.4477 13 20 13H32C32.5523 13 33 12.5523 33 12V7C33 6.44772 32.5523 6 32 6Z"
        fill="#29784C"
      />
      <path d="M2 31H50" stroke="#29784C" strokeWidth="1.5" />
    </svg>
  );
}

function EarthworkMovementFlowView({
  facts,
  content,
}: {
  facts: FullCutFillFacts;
  content: EarthworkMovementFlowContent;
}) {
  const cutM3 = facts.volumes.averageEndArea.cutM3;
  const fillM3 = facts.volumes.averageEndArea.fillM3;
  const cutTitle = content.cutTitle?.trim() || "แหล่งดินตัด";
  const cutDescription =
    content.cutDescription?.trim() ||
    "ปริมาณดินตัดทั้งหมดที่คำนวณได้จาก Cut Sections ตามแนวโครงการ";
  const movementTitle =
    content.movementTitle?.trim() || "การเคลื่อนย้ายภายในโครงการ";
  const movementDescription =
    content.movementDescription?.trim() ||
    "นำดินตัดที่ผ่านการตรวจสอบกลับมาใช้เป็นดินถมภายในโครงการ เพื่อลดต้นทุนและปริมาณดินส่วนเกิน";
  const fillTitle = content.fillTitle?.trim() || "พื้นที่รับดินถม";
  const fillDescription =
    content.fillDescription?.trim() ||
    "ปริมาณดินถมทั้งหมดที่ต้องการจาก Fill Sections ตามแนวโครงการ";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_22px_minmax(0,1fr)_22px_minmax(0,1fr)] items-stretch">
      <div className="min-h-[186px] bg-[#FFF2EA] px-5 py-5">
        <p className="text-[15px] font-bold leading-tight text-[#2B2119]">
          {renderInlineMarkdown(cutTitle)}
        </p>
        <div className="mt-6">
          <CutSourceIcon />
        </div>
        <p className="mt-5 text-[24px] font-bold leading-tight text-[#C05216]">
          {cutM3 === null
            ? "—"
            : formatOptionalNumber(Math.abs(cutM3), {
                maximumFractionDigits: 2,
              })}
          <span className="ml-1 text-[13px] font-medium">ลบ.ม.</span>
        </p>
        <p className="mt-4 text-[14px] leading-[1.5] text-[#6C6662]">
          {renderInlineMarkdown(cutDescription)}
        </p>
      </div>
      <FlowArrow />
      <div className="min-h-[186px] bg-[#EAF1F7] px-5 py-5">
        <p className="text-[15px] font-bold leading-tight text-[#21303C]">
          {renderInlineMarkdown(movementTitle)}
        </p>
        <div className="mt-6">
          <TruckIcon />
        </div>
        <p className="mt-7 text-[14px] leading-[1.55] text-[#4D5861]">
          {renderInlineMarkdown(movementDescription)}
        </p>
      </div>
      <FlowArrow />
      <div className="min-h-[186px] bg-[#E9F7EE] px-5 py-5">
        <p className="text-[15px] font-bold leading-tight text-[#143D2B]">
          {renderInlineMarkdown(fillTitle)}
        </p>
        <div className="mt-6">
          <FillAreaIcon />
        </div>
        <p className="mt-5 text-[24px] font-bold leading-tight text-[#087F3B]">
          {fillM3 === null
            ? "—"
            : formatOptionalNumber(Math.abs(fillM3), {
                maximumFractionDigits: 2,
              })}
          <span className="ml-1 text-[13px] font-medium">ลบ.ม.</span>
        </p>
        <p className="mt-4 text-[14px] leading-[1.5] text-[#657069]">
          {renderInlineMarkdown(fillDescription)}
        </p>
      </div>
    </div>
  );
}

function defaultBalanceBody(cutM3: number | null, fillM3: number | null): string {
  const ratio =
    cutM3 !== null && fillM3 !== null && Math.abs(fillM3) > 0
      ? Math.abs(cutM3) / Math.abs(fillM3)
      : null;
  const ratioText =
    ratio === null
      ? "—"
      : ratio.toLocaleString("en-US", {
          maximumFractionDigits: 2,
          minimumFractionDigits: 2,
        });
  return `ปริมาณดินตัดรวมสูงกว่าความต้องการดินถมประมาณ **${ratioText} เท่า** ในเชิงปริมาตร โครงการจึงมีดินตัดเพียงพอสำหรับรองรับงานถมทั้งหมด อย่างไรก็ตาม การใช้ดินตัดทดแทนดินถมขึ้นอยู่กับคุณสมบัติของวัสดุ ลำดับการก่อสร้าง และความพร้อมของเส้นทางขนย้าย`;
}

function EarthworkBalanceOverviewView({
  facts,
  content,
}: {
  facts: FullCutFillFacts;
  content: EarthworkBalanceOverviewContent;
}) {
  const cutM3 = facts.volumes.averageEndArea.cutM3;
  const fillM3 = facts.volumes.averageEndArea.fillM3;
  const signedNet = cutM3 !== null && fillM3 !== null ? cutM3 - fillM3 : null;
  const netClassification =
    signedNet === null
      ? ""
      : signedNet > 0
        ? "Cut"
        : signedNet < 0
          ? "Fill"
          : "Balanced";
  const title = content.title?.trim() || "ภาพรวมสมดุลมวลดิน";
  const body = content.body?.trim() || defaultBalanceBody(cutM3, fillM3);
  const cards = [
    {
      key: "cut",
      label: content.cutLabel?.trim() || "แหล่งดินตัดทั้งหมด",
      value: cutM3,
      unit: "ลบ.ม.",
      tone: "text-[#C05216]",
      border: "border-[#F4A06C]",
      background: "bg-[#FFF2EA]",
    },
    {
      key: "fill",
      label: content.fillLabel?.trim() || "ความต้องการดินถมทั้งหมด",
      value: fillM3,
      unit: "ลบ.ม.",
      tone: "text-[#087F3B]",
      border: "border-[#8FD0AE]",
      background: "bg-[#E9F7EE]",
    },
    {
      key: "net",
      label: content.netLabel?.trim() || "ปริมาณดินส่วนเกินโดยประมาณ",
      value: signedNet === null ? null : Math.abs(signedNet),
      unit: `ลบ.ม.${netClassification ? ` ${netClassification}` : ""}`,
      tone:
        signedNet !== null && signedNet < 0
          ? "text-[#087F3B]"
          : "text-[#8A1E1E]",
      border: "border-[#E79696]",
      background: "bg-[#FDECEC]",
    },
  ];

  return (
    <section className="border border-[color-mix(in_srgb,var(--fcf-accent,#2F7E8B)_26%,white)] bg-[color-mix(in_srgb,var(--fcf-accent,#2F7E8B)_6%,white)] px-6 py-5">
      <h3 className="text-[18px] font-bold leading-tight text-[#2B2B2B]">
        {renderInlineMarkdown(title)}
      </h3>
      <p className="mt-4 text-[15px] leading-[1.65] text-[#3F3F3F]">
        {renderInlineMarkdown(body)}
      </p>
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_24px_minmax(0,1fr)_24px_minmax(0,1fr)] items-center gap-2">
        {cards.map((card, index) => (
          <Fragment key={card.key}>
            {index > 0 ? (
              <div className="text-center text-[24px] font-semibold text-[#B9BBC8]">
                {index === 1 ? "−" : "="}
              </div>
            ) : null}
            <div
              className={`min-h-[70px] rounded-[5px] border px-4 py-3 ${card.border} ${card.background}`}
            >
              <p className={`text-[12px] font-medium leading-tight ${card.tone}`}>
                {renderInlineMarkdown(card.label)}
              </p>
              <p className={`mt-2 text-[20px] font-bold leading-tight ${card.tone}`}>
                {card.value === null
                  ? "—"
                  : formatOptionalNumber(Math.abs(card.value), {
                      maximumFractionDigits: 2,
                    })}
                <span className="ml-1 text-[12px] font-medium">{card.unit}</span>
              </p>
            </div>
          </Fragment>
        ))}
      </div>
    </section>
  );
}

function TruckTripTableView({
  facts,
  content,
}: {
  facts: FullCutFillFacts;
  content: TruckTripTableContent;
}) {
  const method =
    content.volumeMethod === "average_end_area"
      ? facts.volumes.averageEndArea
      : facts.volumes.surfaceToSurface;
  const capacity =
    content.capacityM3 !== null && content.capacityM3 > 0
      ? content.capacityM3
      : null;
  const rows = [
    { label: "Cut", volume: method.cutM3 },
    { label: "Fill", volume: method.fillM3 },
  ];

  return (
    <div className="rounded-lg border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_24%,white)] bg-white p-4">
      <h4 className="text-sm font-bold text-[#2B2B2B]">
        Truck-trip estimate
      </h4>
      <p className="mt-1 text-xs text-[#6B7280]">
        Trips are rounded up using ceil(volume / capacity). Volumes come from{" "}
        {content.volumeMethod === "average_end_area"
          ? "Average End Area"
          : "Surface to Surface"}.
      </p>
      <dl className="mt-3 grid grid-cols-2 gap-3">
        <FactRow label="Truck type" value={content.truckType.trim() || "—"} />
        <FactRow
          label="Capacity"
          value={formatOptionalNumberWithUnit(capacity, "m³ / trip")}
        />
      </dl>
      <div className="mt-3 overflow-x-auto rounded-lg border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_24%,white)]">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#E5E7EB] text-left text-xs font-medium text-[#6B7280]">
              <th className="px-3 py-2">Earthwork</th>
              <th className="px-3 py-2">Volume</th>
              <th className="px-3 py-2">Estimated trips</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const volume =
                row.volume === null ? null : Math.abs(row.volume);
              const trips =
                volume !== null && capacity !== null
                  ? Math.ceil(volume / capacity)
                  : null;
              return (
                <tr key={row.label} className="border-b border-[#F3F4F6] last:border-0">
                  <td className="px-3 py-2 text-[#2B2B2B]">{row.label}</td>
                  <td className="px-3 py-2 text-[#2B2B2B]">
                    {formatOptionalNumberWithUnit(volume, "m³")}
                  </td>
                  <td className="px-3 py-2 font-semibold text-[#2B2B2B]">
                    {trips === null
                      ? "—"
                      : formatOptionalNumber(trips, {
                          maximumFractionDigits: 0,
                        })}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TruckTypeComparisonView({
  facts,
  content,
}: {
  facts: FullCutFillFacts;
  content: TruckTypeComparisonContent;
}) {
  const method =
    content.volumeMethod === "surface_to_surface"
      ? facts.volumes.surfaceToSurface
      : facts.volumes.averageEndArea;
  const cutVolume = method.cutM3 === null ? null : Math.abs(method.cutM3);
  const fillVolume = method.fillM3 === null ? null : Math.abs(method.fillM3);
  const rows = [
    { label: "รถ 6 ล้อ", capacity: 6 },
    { label: "รถ 6 ล้อใหญ่", capacity: 9 },
    { label: "รถ 10 ล้อ", capacity: 14 },
    { label: "รถพ่วง", capacity: 24 },
  ];
  const tripsFor = (volume: number | null, capacity: number) =>
    volume === null ? null : Math.ceil(volume / capacity);

  return (
    <div className="overflow-hidden bg-white">
      <table className="w-full table-fixed border-collapse text-[16px] leading-tight text-[#2B2B2B]">
        <thead>
          <tr className="bg-[#E3E3E3] text-center font-extrabold">
            <th className="w-[24%] px-4 py-4">ประเภทรถบรรทุก</th>
            <th className="w-[24%] px-4 py-4">
              ความจุเฉลี่ยต่อเที่ยว
              <br />
              <span className="font-medium">(ลบ.ม.)</span>
            </th>
            <th className="w-[26%] px-4 py-4">
              จำนวนเที่ยวดินตัด
              <br />
              <span className="font-medium">
                {formatOptionalNumber(cutVolume, {
                  maximumFractionDigits: 2,
                })}{" "}
                (ลบ.ม.)
              </span>
            </th>
            <th className="w-[26%] px-4 py-4">
              จำนวนเที่ยวดินถม
              <br />
              <span className="font-medium">
                {formatOptionalNumber(fillVolume, {
                  maximumFractionDigits: 2,
                })}{" "}
                (ลบ.ม.)
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={row.label}
              className={index % 2 === 0 ? "bg-[#F7F7F7]" : "bg-[#ECECEC]"}
            >
              <td className="px-4 py-3 text-center">{row.label}</td>
              <td className="px-4 py-3 text-center">{row.capacity}</td>
              <td className="px-4 py-3 text-center">
                {formatOptionalNumber(tripsFor(cutVolume, row.capacity), {
                  maximumFractionDigits: 0,
                })}
              </td>
              <td className="px-4 py-3 text-center">
                {formatOptionalNumber(tripsFor(fillVolume, row.capacity), {
                  maximumFractionDigits: 0,
                })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface SignatureRowGroup {
  label: string;
  rows: FullCutFillSignatureRow[];
}

/** Consecutive rows sharing a non-blank groupLabel render under one sub-heading. */
function groupSignatureRows(rows: FullCutFillSignatureRow[]): SignatureRowGroup[] {
  const groups: SignatureRowGroup[] = [];
  for (const row of rows) {
    const label = row.groupLabel.trim();
    const last = groups[groups.length - 1];
    if (last && last.label === label) {
      last.rows.push(row);
    } else {
      groups.push({ label, rows: [row] });
    }
  }
  return groups;
}

function SignatureTableView({ rows }: { rows: FullCutFillSignatureRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] p-4 text-center">
        <p className="text-sm font-medium text-[#2B2B2B]">
          No signature rows yet
        </p>
        <p className="mt-1 text-xs text-[#6B7280]">
          Add name, role, and date rows in the component editor.
        </p>
      </div>
    );
  }

  const groups = groupSignatureRows(rows);

  return (
    <div className="space-y-4">
      {groups.map((group, groupIndex) => (
        <div key={`${group.label}-${groupIndex}`}>
          {group.label ? (
            <h4 className="mb-2 text-[15px] font-extrabold leading-tight text-[#2B2B2B]">
              {group.label}
            </h4>
          ) : null}
          <div className="overflow-x-auto bg-white">
            <table className="w-full min-w-[420px] table-fixed border-collapse text-center text-sm">
              <thead>
                <tr className="bg-[#D7E7FB] text-[14px] font-extrabold text-[#2B2B2B]">
                  <th className="border border-[#D6DCE4] px-3 py-2">ชื่อ-สกุล</th>
                  <th className="border border-[#D6DCE4] px-3 py-2">ตำแหน่งงาน</th>
                  <th className="border border-[#D6DCE4] px-3 py-2">ลายเซ็น</th>
                  <th className="border border-[#D6DCE4] px-3 py-2">วันที่</th>
                </tr>
              </thead>
              <tbody>
                {group.rows.map((row) => (
                  <tr key={row.id} className="h-[56px] font-bold text-[#2B2B2B]">
                    <td className="border border-[#E1E5EA] px-3 py-3">
                      {row.name.trim() || "—"}
                    </td>
                    <td className="border border-[#E1E5EA] px-3 py-3">
                      {row.role.trim() || "—"}
                    </td>
                    <td className="border border-[#E1E5EA] px-3 py-3">
                      {row.signature.trim()}
                    </td>
                    <td className="border border-[#E1E5EA] px-3 py-3">
                      {row.date.trim() || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}

function DeliverableItemView({
  title,
  description,
  linkLabel,
  linkUrl,
  thumbnailUrl,
}: {
  title: string;
  description: string;
  linkLabel: string;
  linkUrl: string;
  thumbnailUrl: string;
}) {
  const hasLink = linkUrl.trim().length > 0;
  const actionLabel = linkLabel.trim() || "คลิก";

  return (
    <div className="flex items-center justify-between gap-5 border border-[color-mix(in_srgb,var(--fcf-accent,#374F8D)_32%,white)] bg-[color-mix(in_srgb,var(--fcf-accent,#374F8D)_8%,white)] px-4 py-3">
      {thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbnailUrl}
          alt=""
          className="h-12 w-16 shrink-0 object-cover"
        />
      ) : null}
      <div className="min-w-0 flex-1">
        {title.trim() ? (
          <h4 className="break-words text-sm font-bold text-[var(--fcf-accent,#17324D)]">{renderInlineMarkdown(title)}</h4>
        ) : (
          <p className="text-sm text-[#6B7280]">Untitled deliverable</p>
        )}
        {description ? (
          <p className="mt-1 whitespace-pre-wrap break-words text-xs text-[#425466]">{renderInlineMarkdown(description)}</p>
        ) : null}
      </div>
      {hasLink ? (
        <a
          href={linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 break-all border-b border-[var(--fcf-accent,#0869D8)] text-sm font-semibold text-[var(--fcf-accent,#0869D8)]"
        >
          {renderInlineMarkdown(actionLabel)}
        </a>
      ) : null}
    </div>
  );
}

function AttachmentLinkRowView({
  label,
  linkLabel,
  linkUrl,
}: {
  label: string;
  linkLabel: string;
  linkUrl: string;
}) {
  const hasUrl = linkUrl.trim().length > 0;
  const actionLabel = linkLabel.trim() || "คลิก";

  return (
    <div className="flex items-center justify-between gap-4 border border-[#C7DDF6] bg-[#EEF7FF] px-4 py-2.5 text-sm">
      <span className="min-w-0 flex-1 break-words font-semibold text-[#1F4E79]">
        {renderInlineMarkdown(label.trim() || "ลิงก์เอกสารแนบทั้งหมด")}
      </span>
      {hasUrl ? (
        <a
          href={linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 break-all border-b border-[#0869D8] font-semibold text-[#0869D8]"
        >
          {renderInlineMarkdown(actionLabel)}
        </a>
      ) : (
        <span className="shrink-0 border-b border-[#0869D8] font-semibold text-[#0869D8]">
          {renderInlineMarkdown(actionLabel)}
        </span>
      )}
    </div>
  );
}

/**
 * Exhaustive component renderer. Includes semantic page_break marker for
 * continuous preview. A4 composition never places page_break in plan blocks.
 */
/**
 * Externally resolved figure state (A4 readiness gate). When omitted, figures
 * resolve and settle inline (continuous preview behaviour).
 */
export interface FigureRenderState {
  resolved: ResolvedFigureAsset;
  outcome: FigureRuntimeOutcome;
}

type HighestEarthworkInterval = {
  startStation: string;
  endStation: string;
  volumeM3: number;
};

function intervalValue(
  current: FullCutFillSurveySegment["stationSeries"][number],
  previous: FullCutFillSurveySegment["stationSeries"][number],
  kind: "cut" | "fill",
): number | null {
  const interval = kind === "cut" ? current.intervalCutM3 : current.intervalFillM3;
  if (interval !== null && Number.isFinite(interval)) return Math.abs(interval);
  const currentCum = kind === "cut" ? current.cumCutM3 : current.cumFillM3;
  const previousCum = kind === "cut" ? previous.cumCutM3 : previous.cumFillM3;
  if (
    currentCum !== null &&
    previousCum !== null &&
    Number.isFinite(currentCum) &&
    Number.isFinite(previousCum)
  ) {
    return Math.abs(currentCum - previousCum);
  }
  return null;
}

function highestCutFillIntervals(facts: FullCutFillFacts): {
  cut: HighestEarthworkInterval | null;
  fill: HighestEarthworkInterval | null;
  cutPercent: number | null;
  fillPercent: number | null;
} {
  let cut: HighestEarthworkInterval | null = null;
  let fill: HighestEarthworkInterval | null = null;
  let stationCutTotal = 0;
  let stationFillTotal = 0;

  for (const segment of facts.surveySegments) {
    for (let index = 1; index < segment.stationSeries.length; index += 1) {
      const previous = segment.stationSeries[index - 1];
      const current = segment.stationSeries[index];
      const cutVolume = intervalValue(current, previous, "cut");
      const fillVolume = intervalValue(current, previous, "fill");

      if (cutVolume !== null && cutVolume > 0) {
        stationCutTotal += cutVolume;
        if (!cut || cutVolume > cut.volumeM3) {
          cut = {
            startStation: previous.station,
            endStation: current.station,
            volumeM3: cutVolume,
          };
        }
      }
      if (fillVolume !== null && fillVolume > 0) {
        stationFillTotal += fillVolume;
        if (!fill || fillVolume > fill.volumeM3) {
          fill = {
            startStation: previous.station,
            endStation: current.station,
            volumeM3: fillVolume,
          };
        }
      }
    }
  }

  const totalCut =
    facts.volumes.averageEndArea.cutM3 !== null
      ? Math.abs(facts.volumes.averageEndArea.cutM3)
      : stationCutTotal;
  const totalFill =
    facts.volumes.averageEndArea.fillM3 !== null
      ? Math.abs(facts.volumes.averageEndArea.fillM3)
      : stationFillTotal;

  return {
    cut,
    fill,
    cutPercent: cut && totalCut > 0 ? (cut.volumeM3 / totalCut) * 100 : null,
    fillPercent: fill && totalFill > 0 ? (fill.volumeM3 / totalFill) * 100 : null,
  };
}

function resolveStatCardContent(
  component: Extract<FullCutFillComponent, { type: "stat_card_group" }>,
  facts: FullCutFillFacts,
): StatCardGroupContent {
  const looksLikeMassBalance = [
    "ปริมาณดินขุด",
    "ความต้องการดินถม",
    "สมดุลดินสุทธิ",
  ].every((label) =>
    component.content.cards.some((card) => card.label === label),
  );
  const presetId =
    component.factBinding?.presetId ??
    (looksLikeMassBalance ? "kpi.mass_balance" : undefined);
  if (!presetId || component.factBinding?.mode === "manual") {
    return component.content;
  }
  const binding = component.factBinding;

  if (presetId.startsWith("kpi.earthwork_distribution")) {
    const segmentId = presetId.slice("kpi.earthwork_distribution.".length);
    const segmentIndex = facts.surveySegments.findIndex(
      (segment) => segment.id === segmentId,
    );
    const segment =
      segmentIndex === -1 ? facts.surveySegments[0] : facts.surveySegments[segmentIndex];
    const counts = (segment?.stationSeries ?? []).reduce(
      (summary, point) => {
        const signedInterval = signedVolumeChartValue(point);
        if (signedInterval === null) return summary;
        if (signedInterval > 0) {
          return { ...summary, cut: summary.cut + 1 };
        }
        if (signedInterval < 0) {
          return { ...summary, fill: summary.fill + 1 };
        }
        return summary;
      },
      { cut: 0, fill: 0 },
    );

    return {
      heading: component.content.heading || "สรุปการกระจายงานดิน",
      subheading:
        component.content.subheading ||
        (segment
          ? segmentLabelWithRange(segment, Math.max(segmentIndex, 0))
          : "ช่วงที่ 1: กิโลเมตร —"),
      cards: [
        {
          id: "earthwork-distribution-cut",
          label: "ดินตัด",
          value: String(counts.cut),
          unit: "ช่วง",
          tag: "",
          tone: "cut",
        },
        {
          id: "earthwork-distribution-fill",
          label: "ดินถม",
          value: String(counts.fill),
          unit: "ช่วง",
          tag: "",
          tone: "fill",
        },
      ],
    };
  }

  if (presetId === "kpi.mass_balance") {
    const method = facts.volumes.averageEndArea;
    const value = (key: "cutM3" | "fillM3" | "netM3") => {
      const override = binding?.overrides[`volumes.averageEndArea.${key}`];
      const raw =
        typeof override === "number"
          ? override
          : typeof override === "string"
            ? Number(override)
            : method[key];
      return Number.isFinite(raw) ? (raw as number) : null;
    };
    const cutM3 = value("cutM3");
    const fillM3 = value("fillM3");
    const netM3 = value("netM3");
    const netClassification =
      netM3 === null
        ? ""
        : netM3 > 0
          ? "Cut"
          : netM3 < 0
            ? "Fill"
            : "Balanced";

    return {
      heading:
        component.content.heading ||
        "ผลรวม ณ กิโลเมตร สุดท้าย (อ้างอิงวิธี Average End Area)",
      subheading: component.content.subheading,
      cards: [
        {
          id: "mass-balance-cut",
          label: "ดินตัดสะสม",
          value:
            cutM3 === null
              ? ""
              : formatOptionalNumber(Math.abs(cutM3), {
                  maximumFractionDigits: 2,
                }),
          unit: "ลบ.ม.",
          tag: "",
          tone: "cut",
        },
        {
          id: "mass-balance-fill",
          label: "ดินถมสะสม",
          value:
            fillM3 === null
              ? ""
              : formatOptionalNumber(Math.abs(fillM3), {
                  maximumFractionDigits: 2,
                }),
          unit: "ลบ.ม.",
          tag: "",
          tone: "fill",
        },
        {
          id: "mass-balance-net",
          label: "ปริมาณสุทธิ",
          value:
            netM3 === null
              ? ""
              : formatOptionalNumber(Math.abs(netM3), {
                  maximumFractionDigits: 2,
                }),
          unit: `ลบ.ม.${netClassification ? ` ${netClassification}` : ""}`,
          tag: "",
          tone: "accent",
        },
      ],
    };
  }

  if (presetId === "kpi.highest_cut_fill") {
    const intervalSummary = highestCutFillIntervals(facts);
    return {
      heading: component.content.heading,
      subheading: component.content.subheading,
      cards: [
        {
          id: "highest-cut-interval",
          label: intervalSummary.cut
            ? `ช่วงดินตัดสูงสุด : กม. ${intervalSummary.cut.startStation}–${intervalSummary.cut.endStation}`
            : "ช่วงดินตัดสูงสุด : กม. —",
          value: intervalSummary.cut
            ? formatOptionalNumber(intervalSummary.cut.volumeM3, {
                maximumFractionDigits: 2,
              })
            : "",
          unit: "ลบ.ม.",
          tag:
            intervalSummary.cutPercent === null
              ? "คิดเป็นประมาณ — ของปริมาณดินตัดทั้งหมด"
              : `คิดเป็นประมาณ **${formatOptionalNumber(intervalSummary.cutPercent, {
                  maximumFractionDigits: 1,
                })}%** ของปริมาณดินตัดทั้งหมด`,
          tone: "cut",
        },
        {
          id: "highest-fill-interval",
          label: intervalSummary.fill
            ? `ช่วงดินถมสูงสุด : กม. ${intervalSummary.fill.startStation}–${intervalSummary.fill.endStation}`
            : "ช่วงดินถมสูงสุด : กม. —",
          value: intervalSummary.fill
            ? formatOptionalNumber(intervalSummary.fill.volumeM3, {
                maximumFractionDigits: 2,
              })
            : "",
          unit: "ลบ.ม.",
          tag:
            intervalSummary.fillPercent === null
              ? "คิดเป็นประมาณ — ของปริมาณดินถมทั้งหมด"
              : `คิดเป็นประมาณ **${formatOptionalNumber(intervalSummary.fillPercent, {
                  maximumFractionDigits: 1,
                })}%** ของปริมาณดินถมทั้งหมด`,
          tone: "fill",
        },
      ],
    };
  }

  if (presetId === "kpi.quality") {
    return {
      heading: component.content.heading,
      subheading: component.content.subheading,
      cards: [
        {
          id: "quality-rmse",
          label: "RMSE แนวดิ่ง",
          value:
            facts.quality.rmseZM === null
              ? ""
              : formatOptionalNumber(facts.quality.rmseZM, {
                  maximumFractionDigits: 3,
                }),
          unit: "ม.",
          tag: facts.quality.accuracyClass,
          tone: "accent",
        },
        {
          id: "quality-checkpoints",
          label: "Checkpoint",
          value:
            facts.quality.checkpointCount === null
              ? ""
              : String(facts.quality.checkpointCount),
          unit: "จุด",
          tag: "",
          tone: "neutral",
        },
        {
          id: "quality-status",
          label: "สถานะ QA",
          value: facts.quality.status.replaceAll("_", " "),
          unit: "",
          tag: facts.quality.standardReference,
          tone: facts.quality.status === "passed" ? "fill" : "cut",
        },
      ],
    };
  }

  if (presetId === "kpi.sources") {
    const count = (status: string) =>
      facts.sourceDatasets.filter((source) => source.status === status).length;
    return {
      heading: component.content.heading,
      subheading: component.content.subheading,
      cards: [
        {
          id: "sources-received",
          label: "ได้รับไฟล์",
          value: String(count("received")),
          unit: "ชุด",
          tag: "",
          tone: "neutral",
        },
        {
          id: "sources-imported",
          label: "นำเข้าแล้ว",
          value: String(count("imported")),
          unit: "ชุด",
          tag: "",
          tone: "accent",
        },
        {
          id: "sources-reviewed",
          label: "ตรวจสอบแล้ว",
          value: String(count("reviewed")),
          unit: "ชุด",
          tag: "",
          tone: "fill",
        },
      ],
    };
  }

  if (presetId === "kpi.project") {
    const stationCount = facts.surveySegments.reduce(
      (sum, segment) => sum + segment.stationSeries.length,
      0,
    );
    return {
      heading: component.content.heading,
      subheading: component.content.subheading,
      cards: [
        {
          id: "project-distance",
          label: "ระยะทางรวม",
          value:
            facts.project.totalDistanceKm === null
              ? ""
              : formatOptionalNumber(facts.project.totalDistanceKm, {
                  maximumFractionDigits: 3,
                }),
          unit: "กม.",
          tag: "",
          tone: "accent",
        },
        {
          id: "project-segments",
          label: "ช่วงสำรวจ",
          value: String(facts.surveySegments.length),
          unit: "ช่วง",
          tag: "",
          tone: "neutral",
        },
        {
          id: "project-stations",
          label: "Station",
          value: String(stationCount),
          unit: "จุด",
          tag: "",
          tone: "fill",
        },
      ],
    };
  }

  return component.content;
}

export function FullCutFillComponentView({
  component,
  facts,
  layout = "continuous",
  figure,
  calloutNumber,
  renderProjectSummaryFigureHandle,
  renderImagePairWidthHandle,
  renderImagePairHeightHandle,
}: {
  component: FullCutFillComponent;
  facts: FullCutFillFacts;
  layout?: FullCutFillRenderLayout;
  figure?: FigureRenderState;
  calloutNumber?: string;
  renderProjectSummaryFigureHandle?: (figureId: string) => ReactNode;
  renderImagePairWidthHandle?: (boundaryIndex: number) => ReactNode;
  renderImagePairHeightHandle?: () => ReactNode;
}) {
  const widthClass = widthClassName(component.width, layout);

  switch (component.type) {
    case "heading": {
      const text = component.content.text;
      return (
        <div className={widthClass}>
          {text.trim() ? (
            <HeadingText
              level={component.content.level}
              text={text}
              fontWeight={component.content.fontWeight}
            />
          ) : (
            <p className="text-sm text-[#6B7280]">Empty heading</p>
          )}
        </div>
      );
    }
    case "narrative":
      return (
        <div className={widthClass}>
          {component.content.body ? (
            <MarkdownNarrative body={component.content.body} />
          ) : (
            <p className="text-sm text-[#6B7280]">Empty narrative</p>
          )}
        </div>
      );
    case "note":
      return (
        <div className={widthClass}>
          <Callout
            kind="note"
            title={component.content.title}
            body={component.content.body}
            bodyStartsOnNewLine={component.content.bodyStartsOnNewLine ?? false}
            numberLabel={calloutNumber}
          />
        </div>
      );
    case "finding":
      return (
        <div className={widthClass}>
          <Callout
            kind="finding"
            title={component.content.title}
            body={component.content.body}
            numberLabel={calloutNumber}
          />
        </div>
      );
    case "recommendation":
      return (
        <div className={widthClass}>
          <Callout
            kind="recommendation"
            title={component.content.title}
            body={component.content.body}
            numberLabel={calloutNumber}
          />
        </div>
      );
    case "figure":
      return (
        <div className={widthClass}>
          {figure ? (
            <FullCutFillFigureView
              componentId={component.id}
              content={component.content}
              layout={layout}
              resolved={figure.resolved}
              outcome={figure.outcome}
            />
          ) : (
            <FullCutFillSelfSettlingFigure
              componentId={component.id}
              content={component.content}
              layout={layout}
            />
          )}
        </div>
      );
    case "project_summary":
      return (
        <div className={widthClass}>
          <ProjectSummaryView
            facts={facts}
            content={component.content}
            layout={layout}
            binding={component.factBinding}
            renderFigureResizeHandle={renderProjectSummaryFigureHandle}
          />
        </div>
      );
    case "volume_summary":
      return (
        <div className={widthClass}>
          <VolumeSummaryView
            facts={facts}
            methods={component.content.methods}
            metric={component.content.metric}
            binding={component.factBinding}
            layout={layout}
          />
        </div>
      );
    case "mass_balance_summary":
      return (
        <div className={widthClass}>
          <MassBalanceSummaryView facts={facts} content={component.content} />
        </div>
      );
    case "earthwork_movement_flow":
      return (
        <div className={widthClass}>
          <EarthworkMovementFlowView
            facts={facts}
            content={component.content}
          />
        </div>
      );
    case "earthwork_balance_overview":
      return (
        <div className={widthClass}>
          <EarthworkBalanceOverviewView
            facts={facts}
            content={component.content}
          />
        </div>
      );
    case "boq_summary":
      return (
        <div className={widthClass}>
          <BoqSummaryView
            facts={facts}
            layout={layout}
            view={component.content.view}
            binding={component.factBinding}
          />
        </div>
      );
    case "station_table":
      return (
        <div className={widthClass}>
          <StationTableView facts={facts} content={component.content} />
        </div>
      );
    case "interval_volume_chart":
      return (
        <div className={widthClass}>
          <IntervalVolumeChartView facts={facts} content={component.content} />
        </div>
      );
    case "ranked_interval_list":
      return (
        <div className={widthClass}>
          <RankedIntervalListView facts={facts} content={component.content} />
        </div>
      );
    case "haul_plan_table":
      return (
        <div className={widthClass}>
          <HaulPlanTableView facts={facts} content={component.content} />
        </div>
      );
    case "truck_trip_table":
      return (
        <div className={widthClass}>
          <TruckTripTableView facts={facts} content={component.content} />
        </div>
      );
    case "truck_type_comparison":
      return (
        <div className={widthClass}>
          <TruckTypeComparisonView facts={facts} content={component.content} />
        </div>
      );
    case "stat_card_group":
      return (
        <div className={widthClass}>
          <StatCardGroupView
            content={resolveStatCardContent(component, facts)}
          />
        </div>
      );
    case "data_table":
      return (
        <div className={widthClass}>
          <GenericDataTableView content={resolveDataTableContent(component, facts)} />
        </div>
      );
    case "segmented_timeline":
      return <div className={widthClass}><SegmentedTimelineView facts={facts} content={component.content} /></div>;
    case "interval_classification_table":
      return <div className={widthClass}><IntervalClassificationTableView facts={facts} content={component.content} /></div>;
    case "process_flow":
      return <div className={widthClass}><ProcessFlowView content={component.content} /></div>;
    case "text_panel":
      return <div className={widthClass}><TextPanelView content={component.content} /></div>;
    case "image_pair":
      return (
        <div className={widthClass}>
          <ImagePairView
            content={component.content}
            renderWidthHandle={renderImagePairWidthHandle}
            renderHeightHandle={renderImagePairHeightHandle}
          />
        </div>
      );
    case "signature_table":
      return (
        <div className={widthClass}>
          <SignatureTableView rows={component.content.rows} />
        </div>
      );
    case "deliverable_item":
      return (
        <div className={widthClass}>
          <DeliverableItemView
            title={component.content.title}
            description={component.content.description}
            linkLabel={component.content.linkLabel}
            linkUrl={component.content.linkUrl}
            thumbnailUrl={component.content.thumbnailUrl}
          />
        </div>
      );
    case "attachment_link_row":
      return (
        <div className={widthClass}>
          <AttachmentLinkRowView
            label={component.content.label}
            linkLabel={component.content.linkLabel}
            linkUrl={component.content.linkUrl}
          />
        </div>
      );
    case "page_break":
      return (
        <div
          className={`rounded-lg border border-dashed border-[#D1D5DB] bg-white px-4 py-3 ${widthClass}`}
          role="separator"
          aria-label="Intentional page break marker"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
            Page break marker
          </p>
          <p className="mt-1 text-sm text-[#2B2B2B]">
            Following content starts on a new page in the measured A4 preview.
          </p>
          {component.content.reason?.trim() ? (
            <p className="mt-1 break-words text-sm text-[#6B7280]">
              Reason: {component.content.reason}
            </p>
          ) : null}
        </div>
      );
    default:
      return assertNever(component);
  }
}

/**
 * One narrative paragraph fragment. Uses the same width, typography, and
 * `whitespace-pre-wrap` semantics as the atomic narrative renderer so measured
 * and visible A4 output stay identical. Continuation fragments never repeat a
 * narrative label.
 */
export function FullCutFillNarrativeParagraphView({
  text,
  width,
  layout = "continuous",
}: {
  text: string;
  width: ComponentWidthVariant;
  layout?: FullCutFillRenderLayout;
}) {
  return (
    <div className={widthClassName(width, layout)}>
      {text ? (
        <MarkdownNarrative body={text} />
      ) : (
        <p className="text-sm text-[#6B7280]">Empty narrative</p>
      )}
    </div>
  );
}

export function FullCutFillSectionView({
  section,
  data,
}: {
  section: FullCutFillSection;
  data: FullCutFillReportData;
}) {
  const components = componentsForSection(data, section.id);
  const calloutNumbers = resolveCalloutNumbers(components);
  const number = section.numberLabel.trim();
  const title = section.title.trim() || "Untitled section";

  return (
    <section className="bg-white" style={sectionThemeStyle(section)}>
      <header className="min-w-0 border-b-2 border-[var(--fcf-accent,#00813C)] pb-3">
        <div className="flex items-end gap-2">
          {number ? (
            <span className="text-[42px] font-black leading-none tracking-[-0.05em] text-[var(--fcf-accent,#00813C)]">
              {number}
            </span>
          ) : null}
          <h2 className="break-words pb-1 text-[25pt] font-bold leading-[30pt] text-[var(--fcf-accent,#00813C)]">
            {title}
          </h2>
        </div>
        {section.subtitle.trim() ? (
          <p className="mt-1 break-words text-xs font-medium text-[#647067]">
            {section.subtitle}
          </p>
        ) : null}
        {section.intro ? (
          <p className="mt-3 whitespace-pre-wrap break-words text-xs leading-relaxed text-[#3F4842]">
            {section.intro}
          </p>
        ) : null}
      </header>

      {components.length === 0 ? (
        <p className="mt-5 rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-4 py-5 text-center text-sm text-[#6B7280]">
          This section has no visible components.
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-6 items-start gap-4">
          {components.map((component) => (
            <FullCutFillComponentView
              key={component.id}
              component={component}
              facts={data.facts}
              calloutNumber={calloutNumbers.get(component.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
