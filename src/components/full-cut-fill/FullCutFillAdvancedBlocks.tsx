"use client";

import { renderInlineMarkdown } from "@/components/full-cut-fill/FullCutFillInlineMarkdown";
import {
  dataTableUsesVisualHeader,
  resolveDataTableVisualStyle,
} from "@/lib/full-cut-fill/data-table-style";
import { parseStationMeters } from "@/lib/full-cut-fill/format";
import type {
  FullCutFillFacts,
  GenericDataTableContent,
  ImagePairContent,
  IntervalClassificationTableContent,
  ProcessFlowContent,
  SegmentedTimelineContent,
  StatCardGroupContent,
  TableSizingContent,
  TextPanelContent,
  TimelineSegment,
} from "@/lib/full-cut-fill/types";
import { useState, type ReactNode } from "react";

const toneClasses = {
  neutral: "text-[#2B2B2B]",
  cut: "text-[#F05B45]",
  fill: "text-[#00813C]",
  accent: "text-[var(--fcf-accent,#374F8D)]",
};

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

function tableDecimalPlaces(sizing: Partial<TableSizingContent> | undefined): number {
  const value = sizing?.decimalPlaces;
  if (typeof value !== "number" || !Number.isFinite(value)) return 2;
  return Math.min(4, Math.max(0, Math.round(value)));
}

function formatTableNumber(value: number, decimalPlaces: number): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  });
}

function formatStationLabel(value: string): string {
  const meters = parseStationMeters(value);
  if (meters === null) return value;
  const rounded = Math.round(meters);
  const km = Math.floor(rounded / 1000);
  const stationMeters = rounded - km * 1000;
  return `${km}+${String(stationMeters).padStart(3, "0")}`;
}

function formatTableCell(value: string, columnLabel: string, decimalPlaces: number): string {
  const trimmed = value.trim();
  if (!trimmed || trimmed === "—") return "–";
  if (/station|กิโลเมตร|กม\./i.test(columnLabel)) return formatStationLabel(trimmed);
  const numeric = Number(trimmed.replace(/,/g, ""));
  if (!Number.isFinite(numeric)) return value;
  return formatTableNumber(numeric, decimalPlaces);
}

function tableRowValue(rows: string[][], label: string): string {
  return rows.find((row) => row[0]?.trim() === label)?.[1]?.trim() || "—";
}

function tableRowValueAny(rows: string[][], labels: string[]): string {
  for (const label of labels) {
    const value = tableRowValue(rows, label);
    if (value !== "—") return value;
  }
  return "—";
}

function accuracyBadgeParts(
  value: string,
  subtitleFallback?: string,
): { title: string; subtitle: string } {
  const trimmed = value.trim();
  const fallback = subtitleFallback?.trim();
  const fallbackSubtitle = fallback && fallback !== "—" ? fallback : "—";
  if (!trimmed || trimmed === "—") {
    return { title: "ASPRS", subtitle: fallbackSubtitle };
  }
  const asprsMatch = trimmed.match(/^(ASPRS)\s+(.+)$/i);
  if (asprsMatch) {
    return { title: asprsMatch[1].toUpperCase(), subtitle: asprsMatch[2] };
  }
  return {
    title: trimmed,
    subtitle: fallback && fallback !== "—" ? fallback : "",
  };
}

function QualityAccuracySummaryView({ content }: { content: GenericDataTableContent }) {
  const badgeLabel = tableRowValueAny(content.rows, [
    "รายการตรวจสอบ",
    "ระดับความถูกต้อง",
  ]);
  const accuracyClass = tableRowValueAny(content.rows, [
    "ชั้นความถูกต้อง",
    "ระดับความถูกต้อง",
  ]);
  const rmse = tableRowValueAny(content.rows, ["ค่า RMSEz ที่วัดได้", "RMSE Z"]);
  const referenceStandard = tableRowValue(content.rows, "มาตรฐานอ้างอิง");
  const status = tableRowValue(content.rows, "สถานะ");
  const badge = accuracyBadgeParts(
    badgeLabel,
    accuracyClass !== badgeLabel ? accuracyClass : undefined,
  );
  const statusPassed = /ผ่าน|pass/i.test(status);

  return (
    <div className="grid min-h-[166px] grid-cols-[38%_1fr] bg-white text-[#2B2B2B]">
      <div className="flex items-center justify-center bg-[color-mix(in_srgb,var(--fcf-accent,#312672)_14%,white)] px-6 py-8 text-center text-[var(--fcf-accent,#312672)]">
        <div>
          <p className="text-[24px] font-extrabold leading-tight">
            {renderInlineMarkdown(badge.title)}
          </p>
          {badge.subtitle ? (
            <p className="mt-2 text-[18px] font-bold leading-tight">
              {renderInlineMarkdown(badge.subtitle)}
            </p>
          ) : null}
        </div>
      </div>
      <div className="px-7 py-4">
        <table className="w-full border-collapse text-[16px] leading-tight">
          <tbody>
            <tr className="border-b border-[#D5D8D6] align-top">
              <th className="w-[42%] px-0 py-2.5 text-left font-bold">ค่า RMSEz ที่วัดได้:</th>
              <td className="px-0 py-2.5">{renderInlineMarkdown(rmse)}</td>
            </tr>
            <tr className="border-b border-[#D5D8D6] align-top">
              <th className="px-0 py-2.5 text-left font-bold">ชั้นความถูกต้อง:</th>
              <td className="px-0 py-2.5">{renderInlineMarkdown(accuracyClass)}</td>
            </tr>
            <tr className="border-b border-[#D5D8D6] align-top">
              <th className="px-0 py-2.5 text-left font-bold">มาตรฐานอ้างอิง:</th>
              <td className="px-0 py-2.5 leading-snug">
                {renderInlineMarkdown(referenceStandard)}
              </td>
            </tr>
            <tr className="border-b border-[#2B2B2B] align-top">
              <th className="px-0 py-2.5 text-left font-bold">สถานะ:</th>
              <td
                className={`px-0 py-2.5 font-medium ${
                  statusPassed ? "text-[#00813C]" : "text-[#2B2B2B]"
                }`}
              >
                {statusPassed ? <span className="mr-1 font-bold">✓</span> : null}
                {renderInlineMarkdown(status)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function StatCardGroupView({ content }: { content: StatCardGroupContent }) {
  if (content.cards.length === 0) {
    return <Empty message="Add one to three editable KPI cards." />;
  }
  const isHighestCutFill =
    content.cards.length === 2 &&
    content.cards[0]?.id === "highest-cut-interval" &&
    content.cards[1]?.id === "highest-fill-interval";
  if (isHighestCutFill) {
    return (
      <div className="grid grid-cols-2 gap-3 bg-[#F4F4F4] p-3">
        {content.cards.map((card) => (
          <div key={card.id} className={toneClasses[card.tone]}>
            <div className="flex min-h-[48px] items-center justify-center border border-current/15 bg-white px-3 py-2 text-center text-[14px] font-bold leading-tight">
              {renderInlineMarkdown(card.label || "—")}
            </div>
            <div className="mt-2 flex min-h-[48px] items-center justify-center border border-current/15 bg-white px-3 py-2 text-center text-[20px] font-bold leading-tight">
              {renderInlineMarkdown(card.value || "—")}
              {card.unit ? (
                <span className="ml-1 text-[16px] font-medium">
                  {renderInlineMarkdown(card.unit)}
                </span>
              ) : null}
            </div>
            <div className="mt-2 flex min-h-[48px] items-center justify-center border border-current/15 bg-white px-3 py-2 text-center text-[14px] font-normal leading-tight text-[#2B2B2B]">
              {renderInlineMarkdown(card.tag || "—")}
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="border border-[color-mix(in_srgb,var(--fcf-accent,#845F2F)_35%,white)] bg-[color-mix(in_srgb,var(--fcf-accent,#845F2F)_10%,white)] p-4">
      {content.heading ? (
        <p className="text-[11px] font-bold text-[var(--fcf-accent,#845F2F)]">
          {renderInlineMarkdown(content.heading)}
        </p>
      ) : null}
      {content.subheading ? (
        <p className="mt-1 text-[16px] font-bold leading-tight text-[var(--fcf-accent,#845F2F)]">
          {renderInlineMarkdown(content.subheading)}
        </p>
      ) : null}
      <div
        className={`grid gap-3 ${
          content.heading || content.subheading ? "mt-4" : ""
        } ${content.cards.length === 1 ? "grid-cols-1" : content.cards.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}
      >
        {content.cards.map((card) => (
          <div
            key={card.id}
            className={`min-h-[68px] bg-white px-3 py-2 text-center ${toneClasses[card.tone]}`}
          >
            <p className="text-[12px] font-semibold">
              {renderInlineMarkdown(card.label || "Untitled KPI")}
            </p>
            <p className="mt-1 break-words text-[20px] font-bold leading-tight">
              {renderInlineMarkdown(card.value || "—")}
              {card.unit ? (
                <span className="ml-1 text-[12px] font-medium">
                  {renderInlineMarkdown(card.unit)}
                </span>
              ) : null}
            </p>
            {card.tag ? (
              <span className="mt-1 inline-block text-[10px] font-semibold">
                {renderInlineMarkdown(card.tag)}
              </span>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

export function GenericDataTableView({ content }: { content: GenericDataTableContent }) {
  const [sort, setSort] = useState<{ column: number; direction: 1 | -1 } | null>(null);
  if (content.columns.length === 0) return <Empty message="Add columns to this data table." />;
  const visualStyle = resolveDataTableVisualStyle(content);
  const isHeaderlessStyle = !dataTableUsesVisualHeader(visualStyle);
  const isSegmentVolumeTable = visualStyle === "segment_volume";
  const isMethodComparisonTable = visualStyle === "method_comparison";
  const rows = sort
    ? [...content.rows].sort((left, right) => {
        const a = left[sort.column] ?? "";
        const b = right[sort.column] ?? "";
        const aNumber = Number(a.replace(/[% ,]/g, ""));
        const bNumber = Number(b.replace(/[% ,]/g, ""));
        const result =
          Number.isFinite(aNumber) && Number.isFinite(bNumber)
            ? aNumber - bNumber
            : a.localeCompare(b, undefined, { numeric: true });
        return result * sort.direction;
      })
    : content.rows;
  const columns = sizedColumns(content.columns.length, content.sizing?.columnWidthsPercent);
  const headerColumns = columns;
  const headerHeight = tableSizingValue(content.sizing, "headerHeightPx", 34);
  const rowHeight = tableSizingValue(content.sizing, "rowHeightPx", 28);
  const decimalPlaces = tableDecimalPlaces(content.sizing);
  if (visualStyle === "accuracy_badge_summary") {
    return <QualityAccuracySummaryView content={content} />;
  }
  if (isHeaderlessStyle) {
    const keyValueColumns = sizedColumns(
      2,
      content.sizing?.columnWidthsPercent?.slice(0, 2),
    );
    return (
      <div className="bg-white">
        <table className="w-full border-collapse text-[12px]">
          <colgroup>
            {keyValueColumns.map((width, index) => (
              <col key={index} style={{ width: `${width}%` }} />
            ))}
          </colgroup>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-b border-[#D5D8D6]" style={{ height: rowHeight }}>
                <th className="px-3 py-2 text-left font-bold text-[#2B2B2B]">
                  {renderInlineMarkdown(row[0] || "Label")}
                </th>
                <td className="px-3 py-2 text-[#2B2B2B]">
                  {renderInlineMarkdown(row[1] || "Value")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <div className="bg-white">
      {content.title ? <h4 className={`mb-3 ${isSegmentVolumeTable ? "text-center text-[13px]" : "text-sm"} font-extrabold text-[var(--fcf-accent,#145C3A)]`}>{renderInlineMarkdown(content.title)}</h4> : null}
      <div className={isSegmentVolumeTable ? "overflow-hidden rounded-[5px] border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_30%,white)]" : "overflow-x-auto"}>
        <table className={`w-full border-collapse ${isSegmentVolumeTable ? "text-[11px]" : "text-sm"}`}>
          <colgroup>
            {columns.map((width, index) => (
              <col key={index} style={{ width: `${width}%` }} />
            ))}
          </colgroup>
          <thead><tr className={`border-b ${isMethodComparisonTable ? "border-[#D5D8D6] bg-white text-center" : `border-[color-mix(in_srgb,var(--fcf-accent,#647789)_60%,black)] ${isSegmentVolumeTable ? "bg-[color-mix(in_srgb,var(--fcf-accent,#00813C)_16%,white)] text-center" : "bg-[color-mix(in_srgb,var(--fcf-accent,#647789)_22%,white)] text-left"}`}`}>
            {content.columns.map((column, index) => <th key={`${column}-${index}`} style={{ height: headerHeight, width: `${headerColumns[index]}%` }} className={`whitespace-pre-line px-2 font-bold leading-tight text-[#2B2B2B] ${isMethodComparisonTable ? "border-r-0 py-2.5 text-[10px]" : `border-r border-[color-mix(in_srgb,var(--fcf-accent,#647789)_20%,white)] last:border-r-0 ${isSegmentVolumeTable ? "py-2.5 text-[10px] uppercase tracking-wide" : "py-2 text-[10px]"}`}`}>
              {content.sortable ? (
                <button
                  type="button"
                  onClick={() =>
                    setSort((current) =>
                      current?.column === index
                        ? { column: index, direction: current.direction === 1 ? -1 : 1 }
                        : { column: index, direction: 1 },
                    )
                  }
                  className="inline-flex items-center gap-1 text-left"
                >
                  {renderInlineMarkdown(column || `Column ${index + 1}`)}
                  <span aria-hidden="true">
                    {sort?.column === index ? (sort.direction === 1 ? "↑" : "↓") : "↕"}
                  </span>
                </button>
              ) : renderInlineMarkdown(column || `Column ${index + 1}`)}
            </th>)}
          </tr></thead>
          <tbody>
            {rows.map((row, rowIndex) => <tr key={rowIndex} style={{ height: rowHeight }} className={`border-b ${isMethodComparisonTable ? "border-[#D5D8D6] bg-white" : `border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_20%,white)] ${isSegmentVolumeTable ? rowIndex % 2 === 0 ? "bg-white" : "bg-[color-mix(in_srgb,var(--fcf-accent,#00813C)_5%,white)]" : "bg-[color-mix(in_srgb,var(--fcf-accent,#00813C)_7%,white)]"}`}`}>
              {content.columns.map((column, colIndex) => <td key={colIndex} className={`${(isMethodComparisonTable || (isSegmentVolumeTable && colIndex > 0)) ? "text-center" : ""} px-2 text-[11px] text-[#2B2B2B] ${isMethodComparisonTable ? "border-r-0 py-2" : `border-r border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_18%,white)] last:border-r-0 ${isSegmentVolumeTable ? "py-2.5 tabular-nums" : "py-2"}`}`}>{renderInlineMarkdown(formatTableCell(row[colIndex] || "—", column, decimalPlaces))}</td>)}
            </tr>)}
            {content.showTotals ? <tr className={`border-t-2 border-[var(--fcf-accent,#00813C)] bg-[color-mix(in_srgb,var(--fcf-accent,#00813C)_20%,white)] font-bold text-[#2B2B2B] ${isSegmentVolumeTable ? "text-[11px]" : ""}`}>
              {content.columns.map((column, colIndex) => <td key={colIndex} className={`${isSegmentVolumeTable ? "text-center tabular-nums" : ""} px-2 py-2`}>{renderInlineMarkdown(formatTableCell(content.totalsRow[colIndex] || (colIndex === 0 ? "Total" : "—"), column, decimalPlaces))}</td>)}
            </tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function derivedTimeline(facts: FullCutFillFacts, segmentId: string): TimelineSegment[] {
  const segment = facts.surveySegments.find((item) => item.id === segmentId);
  if (!segment) return [];
  const output: TimelineSegment[] = [];

  function classificationFromNet(
    value: number,
  ): TimelineSegment["classification"] {
    return value === 0 ? "balanced" : value > 0 ? "cut" : "fill";
  }

  function appendSegment(
    startStation: string,
    endStation: string,
    classification: TimelineSegment["classification"],
    id: string,
  ) {
    if (startStation === endStation) return;
    const next: TimelineSegment = {
      id,
      label:
        classification === "balanced"
          ? "Balanced"
          : classification === "cut"
            ? "Cut"
            : "Fill",
      startStation,
      endStation,
      classification,
    };
    const previousOutput = output.at(-1);
    if (
      previousOutput &&
      previousOutput.classification === next.classification &&
      previousOutput.endStation === next.startStation
    ) {
      previousOutput.endStation = next.endStation;
      previousOutput.id = `${previousOutput.id}-${id}`;
    } else {
      output.push(next);
    }
  }

  for (let index = 1; index < segment.stationSeries.length; index += 1) {
    const previous = segment.stationSeries[index - 1];
    const current = segment.stationSeries[index];
    const previousNet =
      previous.cumNetM3 ??
      (previous.cumCutM3 !== null && previous.cumFillM3 !== null
        ? previous.cumCutM3 - previous.cumFillM3
        : null);
    const currentNet =
      current.cumNetM3 ??
      (current.cumCutM3 !== null && current.cumFillM3 !== null
        ? current.cumCutM3 - current.cumFillM3
        : null);

    if (previousNet !== null && currentNet !== null) {
      const previousClassification = classificationFromNet(previousNet);
      const currentClassification = classificationFromNet(currentNet);
      const previousMeters = parseStationMeters(previous.station);
      const currentMeters = parseStationMeters(current.station);
      const crossesZero =
        previousNet !== 0 &&
        currentNet !== 0 &&
        previousClassification !== currentClassification &&
        previousMeters !== null &&
        currentMeters !== null;

      if (crossesZero) {
        const ratio = Math.abs(previousNet) / (Math.abs(previousNet) + Math.abs(currentNet));
        const crossingStation = formatStationMeters(
          previousMeters + (currentMeters - previousMeters) * ratio,
        );
        appendSegment(
          previous.station,
          crossingStation,
          previousClassification,
          `${previous.id}-${current.id}-before-zero`,
        );
        appendSegment(
          crossingStation,
          current.station,
          currentClassification,
          `${previous.id}-${current.id}-after-zero`,
        );
      } else {
        appendSegment(
          previous.station,
          current.station,
          currentClassification === "balanced"
            ? previousClassification
            : currentClassification,
          `${previous.id}-${current.id}`,
        );
      }
      continue;
    }

    if (current.intervalVolumeM3 !== null) {
      appendSegment(
        previous.station,
        current.station,
        classificationFromNet(current.intervalVolumeM3),
        `${previous.id}-${current.id}`,
      );
    }
  }
  return output;
}

function formatStationMeters(value: number): string {
  const km = Math.floor(value / 1000);
  const meters = value - km * 1000;
  const roundedMeters = Math.round(meters * 1000) / 1000;
  const meterText = Number.isInteger(roundedMeters)
    ? String(roundedMeters).padStart(3, "0")
    : roundedMeters.toFixed(3).replace(/0+$/, "").replace(/\.$/, "").padStart(3, "0");
  return `${km}+${meterText}`;
}

function timelineTicks(min: number, max: number): { label: string; value: number }[] {
  type TickCandidate = {
    label: string;
    value: number;
    priority: 0 | 2;
  };

  const tickMap = new Map<number, TickCandidate>();

  const range = max - min;
  tickMap.set(min, { label: formatStationMeters(min), value: min, priority: 2 });
  tickMap.set(max, { label: formatStationMeters(max), value: max, priority: 2 });

  if (range > 0) {
    const step = range > 12000 ? 2000 : 1000;
    const firstKmTick = Math.ceil(min / step) * step;
    for (let value = firstKmTick; value < max; value += step) {
      if (value > min && !tickMap.has(value)) {
        tickMap.set(value, {
          label: formatStationMeters(value),
          value,
          priority: 0,
        });
      }
    }
  }

  const minGapPercent = 6.5;
  const accepted: TickCandidate[] = [];
  for (const tick of Array.from(tickMap.values()).sort((a, b) => {
    if (a.priority !== b.priority) return b.priority - a.priority;
    return a.value - b.value;
  })) {
    const overlaps = accepted.some(
      (item) => (Math.abs(item.value - tick.value) / Math.max(1, range)) * 100 < minGapPercent,
    );
    if (!overlaps) accepted.push(tick);
  }

  return accepted.sort((a, b) => a.value - b.value);
}

export function SegmentedTimelineView({ facts, content }: { facts: FullCutFillFacts; content: SegmentedTimelineContent }) {
  const segments = content.deriveFromFacts ? derivedTimeline(facts, content.segmentId) : content.segments;
  if (segments.length === 0) return <Empty message="Select station data or add timeline ranges." />;
  const parsed = segments.flatMap((item) => [parseStationMeters(item.startStation), parseStationMeters(item.endStation)]).filter((value): value is number => value !== null);
  const min = parsed.length ? Math.min(...parsed) : 0;
  const max = parsed.length ? Math.max(...parsed) : segments.length;
  const range = Math.max(1, max - min);
  const ticks = timelineTicks(min, max);
  const segmentLabel = facts.surveySegments.find((item) => item.id === content.segmentId)?.label.trim();
  const title =
    segmentLabel && segments[0]?.startStation && segments.at(-1)?.endStation
      ? `สรุปลักษณะงานดิน${segmentLabel} : กิโลเมตร ${segments[0].startStation} – ${segments.at(-1)?.endStation}`
      : "สรุปลักษณะงานดินตาม Station";
  return (
    <div className="border border-[color-mix(in_srgb,var(--fcf-accent,#845F2F)_35%,white)] bg-[color-mix(in_srgb,var(--fcf-accent,#845F2F)_10%,white)]">
      <div className="bg-[color-mix(in_srgb,var(--fcf-accent,#845F2F)_28%,white)] px-5 py-3">
        <h4 className="text-[16px] font-bold leading-tight text-[#2B2B2B]">
          {title}
        </h4>
      </div>
      <div className="px-7 pb-7 pt-6">
        <div className="relative h-[34px]">
          {segments.map((segment, index) => {
            const start = parseStationMeters(segment.startStation);
            const end = parseStationMeters(segment.endStation);
            const left = start === null ? (index / segments.length) * 100 : ((start - min) / range) * 100;
            const width = start === null || end === null ? 100 / segments.length : Math.max(0.6, ((end - start) / range) * 100);
            const color =
              segment.classification === "cut"
                ? "#F35B45"
                : segment.classification === "fill"
                  ? "#00852E"
                  : "#9CA3AF";
            return (
              <div
                key={segment.id}
                title={`${segment.startStation}–${segment.endStation}: ${segment.label}`}
                className="absolute inset-y-0"
                style={{ left: `${left}%`, width: `${width}%`, backgroundColor: color }}
              />
            );
          })}
        </div>
        <div className="relative h-9">
          {ticks.map((tick) => {
            const left = ((tick.value - min) / range) * 100;
            return (
              <div
                key={`${tick.label}-${tick.value}`}
                className="absolute top-0 -translate-x-1/2 text-center"
                style={{ left: `${left}%` }}
              >
                <span className="mx-auto block h-3 w-px bg-[#2B2B2B]" />
                <span className="mt-1 block whitespace-nowrap text-[11px] leading-none text-[#2B2B2B]">
                  {tick.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function IntervalClassificationTableView({ facts, content }: { facts: FullCutFillFacts; content: IntervalClassificationTableContent }) {
  const segments = derivedTimeline(facts, content.segmentId).filter(
    (segment) => segment.classification !== "balanced",
  );
  const selectedSegment = facts.surveySegments.find((segment) => segment.id === content.segmentId);
  if (segments.length === 0) return <Empty message="Select station data with cut/fill intervals." />;
  const label = selectedSegment?.label.trim() || "ช่วงที่เลือก";
  return (
    <div className="overflow-hidden border border-[color-mix(in_srgb,var(--fcf-accent,#845F2F)_35%,white)] bg-white">
      <table className="w-full border-collapse table-fixed text-[13px] leading-tight">
        <thead>
          <tr className="bg-[var(--fcf-accent,#8A642E)] text-left text-white">
            <th className="w-1/2 border border-[color-mix(in_srgb,var(--fcf-accent,#8A642E)_35%,white)] px-4 py-3 font-bold">
              กิโลเมตร ใน{label}
            </th>
            <th className="w-1/2 border border-[color-mix(in_srgb,var(--fcf-accent,#8A642E)_35%,white)] bg-[color-mix(in_srgb,var(--fcf-accent,#8A642E)_82%,black)] px-4 py-3 font-bold">
              ลักษณะการกระจายงานดิน
            </th>
          </tr>
        </thead>
        <tbody>
          {segments.map((segment) => {
            const isCut = segment.classification === "cut";
            return (
              <tr key={segment.id}>
                <td className="border border-[color-mix(in_srgb,var(--fcf-accent,#8A642E)_24%,white)] bg-transparent px-4 py-3 font-bold text-[#2B2B2B]">
                  {formatStationLabel(segment.startStation)} – {formatStationLabel(segment.endStation)}
                </td>
                <td
                  className={`border border-[color-mix(in_srgb,var(--fcf-accent,#8A642E)_24%,white)] px-4 py-3 font-bold text-[#2B2B2B] ${
                    isCut ? "bg-[#FAD4CE]" : "bg-[#C5E1CD]"
                  }`}
                >
                  {isCut ? "ดินตัดสุทธิ" : "ดินถมสุทธิ"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function TextPanelView({ content }: { content: TextPanelContent }) {
  const bodyLines = content.body.split("\n");
  const renderLines = () => {
    const nodes: ReactNode[] = [];
    let listItems: string[] = [];
    const flushList = () => {
      if (listItems.length === 0) return;
      const groupIndex = nodes.length;
      nodes.push(
        <ul key={`list-${groupIndex}`} className="list-disc pl-5">
          {listItems.map((line, lineIndex) => (
            <li key={`${line}-${lineIndex}`}>{renderInlineMarkdown(line)}</li>
          ))}
        </ul>,
      );
      listItems = [];
    };

    bodyLines.forEach((line, lineIndex) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("- ") || trimmed.startsWith("• ")) {
        listItems.push(trimmed.slice(2));
        return;
      }
      flushList();
      if (!trimmed) {
        nodes.push(
          <div
            key={`blank-${lineIndex}`}
            aria-hidden="true"
            className="h-[1.45em]"
          />,
        );
        return;
      }
      nodes.push(
        <p key={`line-${lineIndex}`}>
          {renderInlineMarkdown(line)}
        </p>,
      );
    });
    flushList();
    return nodes;
  };

  return (
    <div className="border border-[color-mix(in_srgb,var(--fcf-accent,#845F2F)_35%,white)] bg-[color-mix(in_srgb,var(--fcf-accent,#845F2F)_8%,white)] text-[#2B2B2B]">
      <div className="bg-[color-mix(in_srgb,var(--fcf-accent,#845F2F)_28%,white)] px-5 py-3">
        <h4 className="text-[16px] font-bold leading-tight">
          {content.title.trim() || "หัวข้อ"}
        </h4>
      </div>
      <div className="whitespace-pre-line px-5 py-4 text-[14px] leading-[1.45]">
        {content.body.trim().length > 0 ? (
          renderLines()
        ) : (
          <p className="text-[#6B7280]">Add panel text.</p>
        )}
      </div>
    </div>
  );
}

export function ProcessFlowView({ content }: { content: ProcessFlowContent }) {
  if (content.nodes.length === 0) return <Empty message="Add process steps." />;
  const rows = content.nodes.reduce<ProcessFlowContent["nodes"][]>((groups, node, index) => {
    const rowIndex = Math.floor(index / 4);
    groups[rowIndex] = groups[rowIndex] || [];
    groups[rowIndex].push(node);
    return groups;
  }, []);

  return (
    <div className="w-full">
      {content.title ? (
        <h4 className="mb-3 text-[14px] font-bold leading-tight text-[var(--fcf-accent,#312672)]">
          {renderInlineMarkdown(content.title)}
        </h4>
      ) : null}
      <div className="space-y-4">
        {rows.map((row, rowIndex) => (
          <div key={rowIndex} className="flex items-center gap-2">
            {Array.from({ length: 4 }).map((_, slotIndex) => {
              const node = row[slotIndex];
              const hasNextInRow = slotIndex < row.length - 1;
              return (
                <div key={node?.id || `blank-${rowIndex}-${slotIndex}`} className="contents">
                  <div
                    className={`flex h-[58px] min-w-0 flex-1 items-center justify-center border px-3 text-center text-[12px] font-bold leading-tight ${
                      node
                        ? "border-[color-mix(in_srgb,var(--fcf-accent,#312672)_35%,white)] bg-[color-mix(in_srgb,var(--fcf-accent,#312672)_14%,white)] text-[var(--fcf-accent,#312672)]"
                        : "invisible border-transparent"
                    }`}
                  >
                    {node ? (
                      <span className="whitespace-pre-line">
                        {renderInlineMarkdown(node.label || "Step")}
                      </span>
                    ) : null}
                  </div>
                  {slotIndex < 3 ? (
                    <span
                      className={`w-5 shrink-0 text-center text-[20px] leading-none text-[var(--fcf-accent,#312672)] ${
                        hasNextInRow ? "" : "invisible"
                      }`}
                    >
                      →
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ImagePairView({
  content,
  renderWidthHandle,
  renderHeightHandle,
}: {
  content: ImagePairContent;
  renderWidthHandle?: (boundaryIndex: number) => ReactNode;
  renderHeightHandle?: () => ReactNode;
}) {
  const images = content.images.length > 0 ? content.images : [];
  const totalWidth = content.widths.reduce((sum, width) => sum + width, 0);
  const widths = images.map((_, index) =>
    totalWidth > 0 ? ((content.widths[index] ?? 0) / totalWidth) * 100 : 100 / images.length,
  );
  const frameHeightPx = Math.max(80, content.frameHeightPx || 192);

  return (
    <figure className="border border-[color-mix(in_srgb,var(--fcf-accent,#374F8D)_32%,white)] bg-[color-mix(in_srgb,var(--fcf-accent,#374F8D)_8%,white)] p-3">
      <div data-image-pair-gallery="true" className="flex items-start gap-3">
        {images.map((image, index) => (
          <div key={index} className="relative" style={{ width: `${widths[index]}%` }}>
            {image.url ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.url} alt={image.alt || `Report image ${index + 1}`} className="w-full object-cover" style={{ height: frameHeightPx }} />
                {image.caption ? <p className="mt-1 text-center text-xs text-[#6B7280]">{image.caption}</p> : null}
              </>
            ) : (
              <div style={{ height: frameHeightPx }} className="flex items-center justify-center border border-dashed border-[#D1D5DB] bg-[#F9FAFB] text-xs text-[#6B7280]">No image</div>
            )}
            {index < images.length - 1 ? renderWidthHandle?.(index) : null}
          </div>
        ))}
      </div>
      {renderHeightHandle?.()}
      {content.pairCaption ? <figcaption className="mt-2 text-center text-xs text-[#6B7280]">{content.pairCaption}</figcaption> : null}
    </figure>
  );
}

function Empty({ message }: { message: string }) {
  return <div className="rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] p-4 text-center text-sm text-[#6B7280]">{message}</div>;
}
