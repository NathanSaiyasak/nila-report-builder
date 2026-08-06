"use client";

import { ImageUploadField } from "@/components/form/ImageUploadField";
import type { FullCutFillDraftChange } from "@/components/full-cut-fill/FullCutFillFactsEditor";
import { FullCutFillSelectField } from "@/components/full-cut-fill/FullCutFillSelect";
import {
  calculationMethodologyContent,
  detectCalculationMethodologyVariant,
} from "@/lib/full-cut-fill/calculation-methodology";
import {
  DATA_TABLE_VISUAL_STYLES,
  dataTableUsesVisualHeader,
  getDataTableVisualStyleDisabledReason,
  resolveDataTableVisualStyle,
} from "@/lib/full-cut-fill/data-table-style";
import { createFullCutFillId } from "@/lib/full-cut-fill/defaults";
import { updateFullCutFillComponent } from "@/lib/full-cut-fill/mutations";
import type {
  FullCutFillComponent,
  FullCutFillFacts,
  FullCutFillSurveySegment,
  StatCardItem,
  TableSizingContent,
  DataTableVisualStyle,
  FigureContent,
} from "@/lib/full-cut-fill/types";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useRef, useState } from "react";

type AdvancedComponent = Extract<
  FullCutFillComponent,
  { type: "stat_card_group" | "station_table" | "data_table" | "segmented_timeline" | "interval_classification_table" | "process_flow" | "image_pair" }
>;

const inputClassName =
  "w-full min-w-0 rounded-[5px] border border-[#E5E7EB] px-3 py-2 text-xs text-[#2B2B2B] focus:border-[#0869D8] focus:outline-none focus:ring-1 focus:ring-[#0869D8]";
const labelClassName =
  "mb-1 block text-[11px] font-semibold leading-[1.3] text-[#2B2B2B]";
const detailsSummaryClassName =
  "flex h-9 cursor-pointer list-none items-center rounded-[5px] border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#2B2B2B] focus:border-[#0869D8] focus:outline-none focus:ring-1 focus:ring-[#0869D8] [&::-webkit-details-marker]:hidden";
const compactPanelClassName =
  "overflow-hidden rounded-[5px] border border-[#E5EAF0] bg-white";
const compactSummaryClassName =
  "flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 border-b border-[#EEF2F6] bg-[#FAFCFE] px-3 py-2 text-xs font-bold text-[#2B2B2B] focus:outline-none [&::-webkit-details-marker]:hidden";
const compactActionButtonClassName =
  "rounded-[5px] border border-[#D9E2EC] bg-white px-2 py-1 text-[10px] font-bold text-[#2A6BB5] hover:bg-[#F4F8FC]";

function TrashIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className={className}
      fill="none"
    >
      <path
        d="M3.5 5.5h13M8 5.5V4h4v1.5M6 7.5l.6 8h6.8l.6-8M8.5 9.5v4M11.5 9.5v4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function WarningIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className={className}
      fill="none"
    >
      <path
        d="M10 3.25 17 16H3L10 3.25Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M10 7.5v3.75M10 14h.01"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function FullCutFillAdvancedComponentEditor({
  component,
  facts,
  surveySegments,
  onChange,
}: {
  component: AdvancedComponent;
  facts: FullCutFillFacts;
  surveySegments: FullCutFillSurveySegment[];
  onChange: FullCutFillDraftChange;
}) {
  switch (component.type) {
    case "stat_card_group":
      return <StatCards component={component} onChange={onChange} />;
    case "station_table":
      return <StationTable component={component} onChange={onChange} />;
    case "data_table":
      return <DataTable component={component} facts={facts} onChange={onChange} />;
    case "segmented_timeline":
      return <Timeline component={component} surveySegments={surveySegments} onChange={onChange} />;
    case "interval_classification_table":
      return <IntervalClassificationTable component={component} surveySegments={surveySegments} onChange={onChange} />;
    case "process_flow":
      return <ProcessFlow component={component} onChange={onChange} />;
    case "image_pair":
      return <ImagePair component={component} onChange={onChange} />;
  }
}

function defaultWidths(count: number): number[] {
  return Array.from({ length: count }, () => Number((100 / Math.max(1, count)).toFixed(1)));
}

function formatScrubberValue(value: number): string {
  return Number(value.toFixed(1)).toString();
}

function ScrubbableNumberInput({
  value,
  min,
  max,
  onChange,
  ariaLabel,
}: {
  value: number;
  min: number;
  max?: number;
  onChange: (value: number) => void;
  ariaLabel: string;
}) {
  const [draftState, setDraftState] = useState({
    sourceValue: value,
    text: formatScrubberValue(value),
  });
  const dragValueRef = useRef(value);
  const lastClientXRef = useRef(0);
  const displayValue = draftState.sourceValue === value
    ? draftState.text
    : formatScrubberValue(value);

  function normalizeValue(nextValue: number): number {
    const bounded = Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min, nextValue));
    return Number(bounded.toFixed(1));
  }

  function commitDraft(nextDraftValue = displayValue) {
    const parsed = Number(nextDraftValue);
    const nextValue = normalizeValue(Number.isFinite(parsed) ? parsed : value);
    onChange(nextValue);
    setDraftState({ sourceValue: nextValue, text: formatScrubberValue(nextValue) });
  }

  function startDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    dragValueRef.current = value;
    lastClientXRef.current = event.clientX;

    const applyDragDelta = (movementX: number) => {
      if (movementX === 0) return;

      const nextValue = normalizeValue(dragValueRef.current + movementX * 0.2);
      dragValueRef.current = nextValue;
      onChange(nextValue);
      setDraftState({ sourceValue: nextValue, text: formatScrubberValue(nextValue) });
    };

    const handlePointerMove = (moveEvent: PointerEvent) => {
      applyDragDelta(moveEvent.clientX - lastClientXRef.current);
      lastClientXRef.current = moveEvent.clientX;
    };

    const stopDrag = () => {
      document.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerup", stopDrag);
    };

    document.addEventListener("pointermove", handlePointerMove);
    document.addEventListener("pointerup", stopDrag, { once: true });
  }

  return (
    <div className="flex h-8 w-full min-w-0 items-center overflow-hidden rounded-[5px] border border-[#E5E7EB] bg-white text-xs text-[#2B2B2B] focus-within:border-[#0869D8] focus-within:outline-none focus-within:ring-1 focus-within:ring-[#0869D8]">
      <button
        type="button"
        onPointerDown={startDrag}
        className="flex h-full w-7 shrink-0 cursor-ew-resize items-center justify-center border-r border-[#E5E7EB] text-[#2A6BB5] hover:bg-[#EEF6FC] focus:outline-none"
        aria-label={`Drag left or right to adjust ${ariaLabel}`}
        title="Drag left or right to adjust"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="h-3.5 w-3.5"
          fill="none"
        >
          <path
            d="M4 10h12M7 7l-3 3 3 3M13 7l3 3-3 3"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <input
        type="text"
        inputMode="decimal"
        value={displayValue}
        onChange={(event) => setDraftState({ sourceValue: value, text: event.target.value })}
        onBlur={() => commitDraft()}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            commitDraft(event.currentTarget.value);
            event.currentTarget.blur();
          }
          if (event.key === "Escape") {
            setDraftState({ sourceValue: value, text: formatScrubberValue(value) });
            event.currentTarget.blur();
          }
        }}
        className="min-w-0 flex-1 bg-transparent px-2 py-1.5 text-right text-xs text-[#2B2B2B] outline-none"
        aria-label={ariaLabel}
      />
    </div>
  );
}

function TableSizingControls({
  columnLabels,
  sizing,
  onChange,
  showDecimalPlaces = true,
  showHeaderControls = true,
  showColumnWidthControls = true,
}: {
  columnLabels: string[];
  sizing: Partial<TableSizingContent> | undefined;
  onChange: (sizing: Partial<TableSizingContent>) => void;
  showDecimalPlaces?: boolean;
  showHeaderControls?: boolean;
  showColumnWidthControls?: boolean;
}) {
  const columnWidths = sizing?.columnWidthsPercent?.length === columnLabels.length
    ? sizing.columnWidthsPercent
    : defaultWidths(columnLabels.length);
  const headerColumnWidths = sizing?.headerColumnWidthsPercent?.length === columnLabels.length
    ? sizing.headerColumnWidthsPercent
    : columnWidths;
  const headerHeight = sizing?.headerHeightPx ?? 42;
  const rowHeight = sizing?.rowHeightPx ?? 30;
  const decimalPlaces = sizing?.decimalPlaces ?? 2;
  const useLinkedTwoColumnBodyWidths = !showHeaderControls && columnLabels.length === 2;
  const bodyWidthControls = useLinkedTwoColumnBodyWidths
    ? columnLabels.slice(0, 1)
    : columnLabels;
  const updateWidth = (
    key: "columnWidthsPercent" | "headerColumnWidthsPercent",
    index: number,
    value: number,
  ) => {
    const current = key === "columnWidthsPercent" ? columnWidths : headerColumnWidths;
    const next = [...current];
    next[index] = Math.max(6, Number(value) || 6);
    onChange({ ...sizing, [key]: next });
  };
  const updateBodyWidth = (index: number, value: number) => {
    if (useLinkedTwoColumnBodyWidths) {
      const firstWidth = Math.min(94, Math.max(6, Number(value) || 6));
      onChange({
        ...sizing,
        columnWidthsPercent: [firstWidth, Number((100 - firstWidth).toFixed(1))],
      });
      return;
    }
    updateWidth("columnWidthsPercent", index, value);
  };
  const bodyWidthControlRows = (
    <div className="grid gap-2 rounded-[5px] border border-[#EEF2F6] bg-[#FAFCFE] p-3">
      {bodyWidthControls.map((label, index) => (
        <label key={`body-${label}-${index}`} className="grid grid-cols-[1fr_96px] items-center gap-2">
          <span className="truncate text-xs text-[#5F6E65]">{label}</span>
          <ScrubbableNumberInput
            value={columnWidths[index]}
            min={6}
            max={useLinkedTwoColumnBodyWidths ? 94 : 100}
            onChange={(nextValue) => updateBodyWidth(index, nextValue)}
            ariaLabel={`${label} body column width`}
          />
        </label>
      ))}
    </div>
  );

  return (
    <section className="col-span-full space-y-3 rounded-[5px] border border-[#E5E7EB] bg-white p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[13px] font-bold text-[#2B2B2B]">Table sizing</p>
          <p className="mt-0.5 text-[10px] leading-snug text-[#6B7280]">
            Adjust row height and optional column proportions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange({})}
          className="rounded-[5px] border border-[#D9E2EC] px-2.5 py-1 text-[11px] font-bold text-[#2A6BB5] hover:bg-[#F4F8FC]"
        >
          Reset
        </button>
      </div>
      <div className="grid gap-3">
        {showDecimalPlaces ? (
          <label className="block">
            <span className={labelClassName}>Decimal places</span>
            <input
              type="number"
              min={0}
              max={4}
              value={decimalPlaces}
              onChange={(event) =>
                onChange({
                  ...sizing,
                  decimalPlaces: Math.min(4, Math.max(0, Math.round(Number(event.target.value) || 0))),
                })
              }
              className={inputClassName}
            />
          </label>
        ) : null}
        {showHeaderControls ? (
          <label className="block">
            <span className={labelClassName}>Header height (px)</span>
            <ScrubbableNumberInput
              value={headerHeight}
              min={24}
              max={96}
              onChange={(nextValue) =>
                onChange({
                  ...sizing,
                  headerHeightPx: nextValue,
                })
              }
              ariaLabel="Header height"
            />
          </label>
        ) : null}
        <label className="block">
          <span className={labelClassName}>Body row height (px)</span>
          <ScrubbableNumberInput
            value={rowHeight}
            min={22}
            max={72}
            onChange={(nextValue) =>
              onChange({
                ...sizing,
                rowHeightPx: nextValue,
              })
            }
            ariaLabel="Body row height"
          />
        </label>
      </div>
      {showColumnWidthControls ? (
        bodyWidthControls.length === 1 ? (
          <div className="space-y-2">
            <p className={labelClassName}>Body column widths (%)</p>
            {bodyWidthControlRows}
          </div>
        ) : (
          <details>
            <summary className={detailsSummaryClassName}>
              Body column widths (%)
            </summary>
            <div className="mt-2">
              {bodyWidthControlRows}
            </div>
          </details>
        )
      ) : null}
      {showHeaderControls && showColumnWidthControls ? (
        <details>
          <summary className={detailsSummaryClassName}>
            Header column widths (%)
          </summary>
          <div className="mt-2 grid gap-2 rounded-[5px] border border-[#EEF2F6] bg-[#FAFCFE] p-3">
            {columnLabels.map((label, index) => (
              <label key={`header-${label}-${index}`} className="grid grid-cols-[1fr_96px] items-center gap-2">
                <span className="truncate text-xs text-[#5F6E65]">{label}</span>
                <ScrubbableNumberInput
                  value={headerColumnWidths[index]}
                  min={6}
                  max={100}
                  onChange={(nextValue) => updateWidth("headerColumnWidthsPercent", index, nextValue)}
                  ariaLabel={`${label} header column width`}
                />
              </label>
            ))}
          </div>
        </details>
      ) : null}
    </section>
  );
}

function StatCards({ component, onChange }: { component: Extract<AdvancedComponent, { type: "stat_card_group" }>; onChange: FullCutFillDraftChange }) {
  function update(content: Partial<typeof component.content>) {
    onChange((prev) => updateFullCutFillComponent(prev, component.id, "stat_card_group", { content }));
  }
  function apply(cards: StatCardItem[]) {
    update({ cards });
  }
  function updateCard(
    cardId: string,
    patch: Partial<StatCardItem>,
  ) {
    apply(
      component.content.cards.map((item) =>
        item.id === cardId ? { ...item, ...patch } : item,
      ),
    );
  }
  return <>
    <p className="sm:col-span-2 text-xs text-[#6B7280]">One card works as an independent KPI; two or three render as a group.</p>
    <label className="block"><span className={labelClassName}>Group heading</span><input value={component.content.heading ?? ""} onChange={(e) => update({ heading: e.target.value })} placeholder="สรุปการกระจายงานดิน" className={inputClassName} /></label>
    <label className="block"><span className={labelClassName}>Group subheading</span><input value={component.content.subheading ?? ""} onChange={(e) => update({ subheading: e.target.value })} placeholder="ช่วงที่ 1: กิโลเมตร 3+515 – 7+060" className={inputClassName} /></label>
    {component.content.cards.map((card, index) => <div key={card.id} className="sm:col-span-2 space-y-3 rounded-lg border border-[#E5E7EB] bg-white p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold text-[#2B2B2B]">KPI card {index + 1}</p>
        <button type="button" onClick={() => apply(component.content.cards.filter((item) => item.id !== card.id))} className="text-xs font-semibold text-[#EF4B4D]">Delete</button>
      </div>
      <label className="block">
        <span className={labelClassName}>Label</span>
        <input value={card.label} onChange={(e) => updateCard(card.id, { label: e.target.value })} className={inputClassName} />
      </label>
      <label className="block">
        <span className={labelClassName}>Value</span>
        <input value={card.value} onChange={(e) => updateCard(card.id, { value: e.target.value })} className={inputClassName} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className={labelClassName}>Unit</span>
          <input value={card.unit} onChange={(e) => updateCard(card.id, { unit: e.target.value })} className={inputClassName} />
        </label>
        <label className="block">
          <span className={labelClassName}>Tone</span>
          <FullCutFillSelectField value={card.tone} onChange={(e) => updateCard(card.id, { tone: e.target.value as StatCardItem["tone"] })} className={inputClassName}>
            <option value="neutral">Neutral</option><option value="cut">Cut</option><option value="fill">Fill</option><option value="accent">Accent</option>
          </FullCutFillSelectField>
        </label>
      </div>
      <label className="block">
        <span className={labelClassName}>Tag</span>
        <input value={card.tag} onChange={(e) => updateCard(card.id, { tag: e.target.value })} className={inputClassName} />
      </label>
    </div>)}
    <button type="button" disabled={component.content.cards.length >= 3} onClick={() => apply([...component.content.cards, { id: createFullCutFillId("stat"), label: "", value: "", unit: "", tag: "", tone: "neutral" }])} className="sm:col-span-2 rounded-lg border border-[#0869D8] px-3 py-2 text-xs font-semibold text-[#0869D8] disabled:opacity-40">Add KPI card</button>
  </>;
}

function splitRows(value: string): string[][] {
  return value.split("\n").map((line) => line.split("|").map((cell) => cell.trim())).filter((row) => row.some(Boolean));
}

type DataTableContent = Extract<AdvancedComponent, { type: "data_table" }>["content"];

function usesHeaderlessKeyValueDataTable(content: DataTableContent): boolean {
  return !dataTableUsesVisualHeader(resolveDataTableVisualStyle(content));
}

function normalizeTableRow(row: string[], columnCount: number): string[] {
  return Array.from({ length: columnCount }, (_, index) => row[index] ?? "");
}

function normalizeTableRows(rows: string[][], columnCount: number): string[][] {
  return rows.map((row) => normalizeTableRow(row, columnCount));
}

function formatTableNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return value.toLocaleString("en-US", { maximumFractionDigits: 3 });
}

function finiteNumber(value: number | null | undefined): value is number {
  return value !== null && value !== undefined && Number.isFinite(value);
}

function signedNetLabel(value: number | null): string {
  if (!finiteNumber(value)) return "—";
  if (value > 0) return `${formatTableNumber(value)} (Cut)`;
  if (value < 0) return `${formatTableNumber(Math.abs(value))} (Fill)`;
  return "Balanced";
}

function segmentTableLabel(
  _segment: FullCutFillSurveySegment,
  index: number,
): string {
  return `ช่วงสำรวจที่ ${index + 1}`;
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
    const cut = finiteNumber(lastPoint.cumCutM3)
      ? Math.abs(lastPoint.cumCutM3)
      : 0;
    const fill = finiteNumber(lastPoint.cumFillM3)
      ? Math.abs(lastPoint.cumFillM3)
      : 0;
    return { cut, fill, net: cut - fill };
  }

  let cut = 0;
  let fill = 0;
  let hasVolume = false;
  for (const point of segment.stationSeries) {
    if (finiteNumber(point.intervalCutM3)) {
      cut += Math.abs(point.intervalCutM3);
      hasVolume = true;
    }
    if (finiteNumber(point.intervalFillM3)) {
      fill += Math.abs(point.intervalFillM3);
      hasVolume = true;
    }
  }

  return hasVolume
    ? { cut, fill, net: cut - fill }
    : { cut: null, fill: null, net: null };
}

function resolvedEditorTableContent(
  component: Extract<AdvancedComponent, { type: "data_table" }>,
  facts: FullCutFillFacts,
): DataTableContent {
  const methodologyVariant = detectCalculationMethodologyVariant(component.content);
  if (methodologyVariant) {
    return calculationMethodologyContent(
      facts,
      methodologyVariant,
      component.content,
    );
  }

  if (component.factBinding?.presetId === "table.segment_summary") {
    const setup = facts.surveySetup;
    const rows = facts.surveySegments.length > 0
      ? facts.surveySegments.map((segment, index) => {
          const totals = segmentVolumeTotals(segment);
          return [
            segmentTableLabel(segment, index),
            setup.existingSurface || "—",
            setup.designSurface || "—",
            "—",
            formatTableNumber(totals.cut),
            formatTableNumber(totals.fill),
            signedNetLabel(totals.net),
          ];
        })
      : [
          [
            "รวมทั้งโครงการ",
            setup.existingSurface || "—",
            setup.designSurface || "—",
            "—",
            formatTableNumber(facts.volumes.surfaceToSurface.cutM3),
            formatTableNumber(facts.volumes.surfaceToSurface.fillM3),
            signedNetLabel(facts.volumes.surfaceToSurface.netM3),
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
      ...component.content,
      rows,
      totalsRow: [
        component.content.totalsRow[0] || "รวม",
        "",
        "",
        "",
        formatTableNumber(totals.cut),
        formatTableNumber(totals.fill),
        signedNetLabel(totals.cut - totals.fill),
      ],
    };
  }

  if (component.factBinding?.presetId === "table.segment_volume_summary") {
    const rows = facts.surveySegments.length > 0
      ? facts.surveySegments.map((segment, index) => {
          const totals = segmentVolumeTotals(segment);
          return [
            segmentTableLabel(segment, index),
            formatTableNumber(totals.cut),
            formatTableNumber(totals.fill),
            signedNetLabel(totals.net),
          ];
        })
      : [
          [
            "รวมทั้งโครงการ",
            formatTableNumber(facts.volumes.averageEndArea.cutM3),
            formatTableNumber(facts.volumes.averageEndArea.fillM3),
            signedNetLabel(facts.volumes.averageEndArea.netM3),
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
      ...component.content,
      rows,
      totalsRow: [
        component.content.totalsRow[0] || "สรุปปริมาตร",
        formatTableNumber(totals.cut),
        formatTableNumber(totals.fill),
        signedNetLabel(totals.cut - totals.fill),
      ],
    };
  }

  return component.content;
}

function mergeEditableRows(
  savedRows: string[][],
  displayedRows: string[][],
  columnCount: number,
  preferDisplayedRows = false,
): string[][] {
  const saved = normalizeTableRows(savedRows, columnCount);
  const displayed = normalizeTableRows(displayedRows, columnCount);
  if (preferDisplayedRows) {
    return saved.length > displayed.length
      ? [...displayed, ...saved.slice(displayed.length)]
      : displayed;
  }
  if (saved.length >= displayed.length) return saved;
  return displayed.map((row, index) => saved[index] ?? row);
}

function StationTable({ component, onChange }: { component: Extract<AdvancedComponent, { type: "station_table" }>; onChange: FullCutFillDraftChange }) {
  const update = (content: Partial<typeof component.content>) => onChange((prev) => updateFullCutFillComponent(prev, component.id, "station_table", { content }));
  return (
    <TableSizingControls
      columnLabels={[
        "Station",
        "Cum. Cut Vol.",
        "Cum. Fill Vol.",
        "Interval Cut",
        "Interval Fill",
        "Cum. Net Vol.",
      ]}
      sizing={component.content.sizing}
      onChange={(sizing) => update({ sizing })}
    />
  );
}

function DataTable({ component, facts, onChange }: { component: Extract<AdvancedComponent, { type: "data_table" }>; facts: FullCutFillFacts; onChange: FullCutFillDraftChange }) {
  const update = (content: Partial<typeof component.content>) => onChange((prev) => updateFullCutFillComponent(prev, component.id, "data_table", { content }));
  const [pendingGuard, setPendingGuard] = useState<"columns" | "rows" | "totals" | null>(null);
  const [unlockedEdits, setUnlockedEdits] = useState({
    columns: false,
    rows: false,
    totals: false,
  });
  const isHeaderless = usesHeaderlessKeyValueDataTable(component.content);
  const methodologyVariant = detectCalculationMethodologyVariant(component.content);
  const visualStyle = resolveDataTableVisualStyle(component.content);
  const availableVisualStyles = DATA_TABLE_VISUAL_STYLES.filter(
    (style) =>
      !getDataTableVisualStyleDisabledReason(component.content, style.id),
  );
  const rawColumns = component.content.columns.length > 0 ? component.content.columns : ["Column 1"];
  const columns = isHeaderless ? rawColumns.slice(0, 2) : rawColumns;
  const displayedContent = resolvedEditorTableContent(component, facts);
  const rows = mergeEditableRows(
    component.content.rows,
    displayedContent.rows,
    columns.length,
    component.factBinding?.presetId === "table.segment_summary" ||
      component.factBinding?.presetId === "table.segment_volume_summary",
  );
  const totalsRow = normalizeTableRow(
    component.content.totalsRow.length > 0
      ? component.content.totalsRow
      : displayedContent.totalsRow,
    columns.length,
  );
  function updateColumn(index: number, value: string) {
    if (!unlockedEdits.columns) {
      setPendingGuard("columns");
      return;
    }
    update({
      columns: columns.map((column, columnIndex) => (columnIndex === index ? value : column)),
      rows,
      totalsRow,
    });
  }
  function addColumn() {
    if (!unlockedEdits.columns) {
      setPendingGuard("columns");
      return;
    }
    const nextColumns = [...columns, `Column ${columns.length + 1}`];
    update({
      columns: nextColumns,
      rows: rows.map((row) => [...row, ""]),
      totalsRow: [...totalsRow, ""],
    });
  }
  function removeColumn(index: number) {
    if (columns.length <= 1) return;
    if (!unlockedEdits.columns) {
      setPendingGuard("columns");
      return;
    }
    const nextColumns = columns.filter((_, columnIndex) => columnIndex !== index);
    update({
      columns: nextColumns,
      rows: rows.map((row) => row.filter((_, columnIndex) => columnIndex !== index)),
      totalsRow: totalsRow.filter((_, columnIndex) => columnIndex !== index),
    });
  }
  function updateCell(rowIndex: number, columnIndex: number, value: string) {
    if (!unlockedEdits.rows) {
      setPendingGuard("rows");
      return;
    }
    update({
      rows: rows.map((row, currentRowIndex) =>
        currentRowIndex === rowIndex
          ? row.map((cell, currentColumnIndex) => (currentColumnIndex === columnIndex ? value : cell))
          : row,
      ),
    });
  }
  function addRow() {
    if (!unlockedEdits.rows) {
      setPendingGuard("rows");
      return;
    }
    update({ rows: [...rows, Array.from({ length: columns.length }, () => "")] });
  }
  function removeRow(index: number) {
    if (!unlockedEdits.rows) {
      setPendingGuard("rows");
      return;
    }
    update({ rows: rows.filter((_, rowIndex) => rowIndex !== index) });
  }
  function updateTotalCell(index: number, value: string) {
    if (!unlockedEdits.totals) {
      setPendingGuard("totals");
      return;
    }
    update({
      totalsRow: totalsRow.map((cell, columnIndex) => (columnIndex === index ? value : cell)),
    });
  }
  function requestGuardedEdit(area: "columns" | "rows" | "totals") {
    if (!unlockedEdits[area]) {
      setPendingGuard(area);
      return false;
    }
    return true;
  }
  return (
    <div className="col-span-full grid w-full min-w-0 grid-cols-1 gap-3" style={{ gridColumn: "1 / -1" }}>
      <section className="space-y-3 rounded-[5px] border border-[#E5E7EB] bg-white p-3">
        <div>
          <p className="text-[13px] font-bold text-[#2B2B2B]">Table style</p>
          <p className="mt-0.5 text-[10px] leading-snug text-[#6B7280]">
            Choose the visual treatment independently from the table data.
          </p>
          <label className="mt-2 block">
            <span className={labelClassName}>Visual style</span>
            <FullCutFillSelectField
              value={visualStyle}
              onChange={(event) => {
                const nextStyle = event.target.value as DataTableVisualStyle;
                if (
                  getDataTableVisualStyleDisabledReason(
                    component.content,
                    nextStyle,
                  )
                ) {
                  return;
                }
                update({ style: nextStyle });
              }}
              className={inputClassName}
            >
              {availableVisualStyles.map((style) => (
                <option key={style.id} value={style.id}>
                  {style.label}
                </option>
              ))}
            </FullCutFillSelectField>
          </label>
        </div>
      </section>
      <TableSizingControls
        columnLabels={columns.map(
          (column, index) => column || `Column ${index + 1}`,
        )}
        sizing={component.content.sizing}
        onChange={(sizing) => update({ sizing })}
        showDecimalPlaces={false}
        showHeaderControls={!isHeaderless}
        showColumnWidthControls={visualStyle !== "accuracy_badge_summary"}
      />
      {!methodologyVariant ? (
        <section className="space-y-3 rounded-[5px] border border-[#E5E7EB] bg-white p-3">
          <div>
            <p className="text-[13px] font-bold text-[#2B2B2B]">Table content</p>
            <p className="mt-0.5 text-[10px] leading-snug text-[#6B7280]">
              Edit the visible title, column labels, and row values.
            </p>
          </div>
        <label className="block">
          <span className={labelClassName}>Table title</span>
          <input value={component.content.title} onChange={(e) => update({ title: e.target.value })} className={inputClassName} />
        </label>
        <details className={compactPanelClassName}>
          <summary className={compactSummaryClassName}>
            <span>Columns</span>
            {!isHeaderless ? (
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  addColumn();
                }}
                className={compactActionButtonClassName}
              >
                Add column
              </button>
            ) : null}
          </summary>
          <div className="grid gap-2 p-3">
            {isHeaderless ? (
              <p className="text-[10px] leading-snug text-[#6B7280]">
                This key/value table uses a fixed two-column layout because it has no visual header row.
              </p>
            ) : null}
            {columns.map((column, index) => (
              <div key={`column-${index}`} className="grid grid-cols-[1fr_auto] items-center gap-2">
                <label className="block">
                  <span className="sr-only">Column {index + 1}</span>
                  <input
                    value={column}
                    onFocus={(event) => {
                      if (!requestGuardedEdit("columns")) event.currentTarget.blur();
                    }}
                    onChange={(event) => updateColumn(index, event.target.value)}
                    className={inputClassName}
                  />
                </label>
                {!isHeaderless ? (
                  <button
                    type="button"
                    onClick={() => removeColumn(index)}
                    disabled={columns.length <= 1}
                    aria-label={`Delete column ${index + 1}`}
                    title={`Delete column ${index + 1}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[5px] border border-[#F3B4B5] text-[#EF4B4D] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <TrashIcon />
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </details>
        <details className={compactPanelClassName}>
          <summary className={compactSummaryClassName}>
            <span>Rows</span>
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                addRow();
              }}
              className={compactActionButtonClassName}
            >
              Add row
            </button>
          </summary>
          <div className="divide-y divide-[#EEF2F6]">
            {rows.map((row, rowIndex) => (
              <div key={`row-${rowIndex}`} className="space-y-2 px-3 py-3">
                <div className="flex items-center justify-between gap-2 rounded-[4px] bg-[#F8FAFC] px-2 py-1.5">
                  <span className="text-[11px] font-bold text-[#5F6E65]">Row {rowIndex + 1}</span>
                  <button type="button" onClick={() => removeRow(rowIndex)} className="text-[10px] font-bold text-[#EF4B4D]">
                    Delete
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {columns.map((column, columnIndex) => (
                    <label
                      key={`row-${rowIndex}-cell-${columnIndex}`}
                      className={columnIndex === 0 ? "block sm:col-span-2" : "block"}
                    >
                      <span className={labelClassName}>{column || `Column ${columnIndex + 1}`}</span>
                      <input
                        value={row[columnIndex] ?? ""}
                        onFocus={(event) => {
                          if (!requestGuardedEdit("rows")) event.currentTarget.blur();
                        }}
                        onChange={(event) => updateCell(rowIndex, columnIndex, event.target.value)}
                        className={inputClassName}
                      />
                    </label>
                  ))}
                </div>
              </div>
            ))}
            {rows.length === 0 ? (
              <p className="m-3 rounded-[5px] border border-dashed border-[#D9E2EC] px-3 py-2 text-xs text-[#6B7280]">
                Add a row to start filling this table.
              </p>
            ) : null}
          </div>
        </details>
        {!isHeaderless ? (
          <div className="space-y-2 rounded-[5px] border border-[#EEF2F6] bg-[#FAFCFE] p-3">
            <label className="flex items-start gap-2">
              <input type="checkbox" checked={component.content.showTotals} onChange={(e) => update({ showTotals: e.target.checked })} className="mt-0.5" />
              <span className="text-xs leading-relaxed text-[#2B2B2B]">Show totals row</span>
            </label>
          </div>
        ) : null}
        {!isHeaderless && component.content.showTotals ? (
          <details className={compactPanelClassName}>
            <summary className={compactSummaryClassName}>
              <span>Totals row</span>
            </summary>
            <div className="grid gap-2 p-3 sm:grid-cols-2">
              {columns.map((column, index) => (
                <label
                  key={`total-${index}`}
                  className={index === 0 ? "block sm:col-span-2" : "block"}
                >
                  <span className={labelClassName}>{column || `Column ${index + 1}`}</span>
                  <input
                    value={totalsRow[index] ?? ""}
                    onFocus={(event) => {
                      if (!requestGuardedEdit("totals")) event.currentTarget.blur();
                    }}
                    onChange={(event) => updateTotalCell(index, event.target.value)}
                    className={inputClassName}
                  />
                </label>
              ))}
            </div>
          </details>
        ) : null}
        </section>
      ) : null}
      {pendingGuard ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/35 px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-[7px] border border-[#E2E8F0] bg-white p-5 shadow-xl">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[5px] border border-[#F6D585] bg-[#FFFBEB] text-[#B7791F]">
                <WarningIcon />
              </span>
              <div>
                <h3 className="text-sm font-bold text-[#172033]">
                  Edit generated table values?
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#5F6E65]">
                  These values may be used by the report layout. Continue only if you want to override the current {pendingGuard === "columns" ? "column setup" : pendingGuard === "rows" ? "row values" : "totals row"}.
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingGuard(null)}
                className="rounded-[5px] border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setUnlockedEdits((current) =>
                    pendingGuard ? { ...current, [pendingGuard]: true } : current,
                  );
                  setPendingGuard(null);
                }}
                className="rounded-[5px] border border-[#B7791F] bg-[#B7791F] px-3 py-2 text-xs font-bold text-white hover:bg-[#93610F]"
              >
                Continue editing
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Timeline({ component, surveySegments, onChange }: { component: Extract<AdvancedComponent, { type: "segmented_timeline" }>; surveySegments: FullCutFillSurveySegment[]; onChange: FullCutFillDraftChange }) {
  const update = (content: Partial<typeof component.content>) => onChange((prev) => updateFullCutFillComponent(prev, component.id, "segmented_timeline", { content }));
  const selectedSegment = surveySegments.find(
    (segment) => segment.id === component.content.segmentId,
  );
  return <>
    <label className="sm:col-span-2 flex items-center gap-2"><input type="checkbox" checked={component.content.deriveFromFacts} onChange={(e) => update({ deriveFromFacts: e.target.checked })} /><span className="text-sm">Derive cut/fill intervals from cumulative station values</span></label>
    {component.content.deriveFromFacts ? (
      <p className="sm:col-span-2 rounded-[5px] border border-[#E5E7EB] bg-white px-3 py-2 text-xs leading-relaxed text-[#5F6E65]">
        Using {selectedSegment?.label.trim() || "the selected segment"} from
        Information to display.
      </p>
    ) : null}
    {!component.content.deriveFromFacts ? <label className="block sm:col-span-2"><span className={labelClassName}>Manual ranges: start | end | Cut/Fill/Balanced | label</span><textarea rows={5} value={component.content.segments.map((item) => `${item.startStation} | ${item.endStation} | ${item.classification} | ${item.label}`).join("\n")} onChange={(e) => update({ segments: splitRows(e.target.value).map((row, index) => ({ id: component.content.segments[index]?.id || createFullCutFillId("timeline"), startStation: row[0] || "", endStation: row[1] || "", classification: row[2]?.toLowerCase() === "fill" ? "fill" : row[2]?.toLowerCase() === "balanced" ? "balanced" : "cut", label: row[3] || "" })) })} className={inputClassName} /></label> : null}
  </>;
}

function IntervalClassificationTable({ component, surveySegments, onChange }: { component: Extract<AdvancedComponent, { type: "interval_classification_table" }>; surveySegments: FullCutFillSurveySegment[]; onChange: FullCutFillDraftChange }) {
  const update = (content: Partial<typeof component.content>) => onChange((prev) => updateFullCutFillComponent(prev, component.id, "interval_classification_table", { content }));
  return (
    <label className="block sm:col-span-2">
      <span className={labelClassName}>Survey segment</span>
      <FullCutFillSelectField value={component.content.segmentId} onChange={(event) => update({ segmentId: event.target.value })} className={inputClassName}>
        {surveySegments.map((segment, index) => (
          <option key={segment.id} value={segment.id}>
            {segment.label.trim() || `ช่วงที่ ${index + 1}`}
          </option>
        ))}
      </FullCutFillSelectField>
      <span className="mt-1 block text-[10px] leading-snug text-[#6B7280]">
        Automated from cumulative cut/fill station values in Facts.
      </span>
    </label>
  );
}

function ProcessFlow({ component, onChange }: { component: Extract<AdvancedComponent, { type: "process_flow" }>; onChange: FullCutFillDraftChange }) {
  const update = (content: Partial<typeof component.content>) => onChange((prev) => updateFullCutFillComponent(prev, component.id, "process_flow", { content }));
  const updateNode = (
    index: number,
    field: "label" | "description",
    value: string,
  ) => {
    update({
      nodes: component.content.nodes.map((node, nodeIndex) =>
        nodeIndex === index ? { ...node, [field]: value } : node,
      ),
    });
  };
  const addNode = () => {
    update({
      nodes: [
        ...component.content.nodes,
        { id: createFullCutFillId("flow"), label: "", description: "" },
      ],
    });
  };
  const removeNode = (index: number) => {
    update({
      nodes: component.content.nodes.filter((_, nodeIndex) => nodeIndex !== index),
    });
  };

  return <>
    <label className="block sm:col-span-2">
      <span className={labelClassName}>Flow title</span>
      <input value={component.content.title} onChange={(e) => update({ title: e.target.value })} className={inputClassName} />
    </label>
    <div className="sm:col-span-2 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className={labelClassName}>Processes</span>
        <button
          type="button"
          onClick={addNode}
          className="rounded-[5px] border border-[#BFD3F5] px-3 py-1.5 text-[11px] font-semibold text-[#0B65C2] hover:bg-[#F5F9FF]"
        >
          Add process
        </button>
      </div>
      {component.content.nodes.length === 0 ? (
        <div className="rounded-[5px] border border-dashed border-[#D6DEE8] bg-[#F8FAFC] px-3 py-4 text-center text-xs text-[#6B7280]">
          Add process steps for the diagram.
        </div>
      ) : null}
      {component.content.nodes.map((node, index) => (
        <div key={node.id} className="rounded-[6px] border border-[#E5E7EB] bg-white p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#5F6E65]">
              Process {index + 1}
            </span>
            <button
              type="button"
              onClick={() => removeNode(index)}
              className="text-[11px] font-semibold text-[#EF4444] hover:text-[#B91C1C]"
            >
              Delete
            </button>
          </div>
          <label className="block">
            <span className={labelClassName}>Label</span>
            <textarea
              rows={2}
              value={node.label}
              onChange={(event) => updateNode(index, "label", event.target.value)}
              className={inputClassName}
              placeholder="วางแผนการบิน"
            />
          </label>
          <label className="mt-2 block">
            <span className={labelClassName}>Description</span>
            <textarea
              rows={2}
              value={node.description}
              onChange={(event) => updateNode(index, "description", event.target.value)}
              className={inputClassName}
              placeholder="Optional supporting note"
            />
          </label>
        </div>
      ))}
    </div>
  </>;
}

function ImagePair({ component, onChange }: { component: Extract<AdvancedComponent, { type: "image_pair" }>; onChange: FullCutFillDraftChange }) {
  const update = (content: Partial<typeof component.content>) => onChange((prev) => updateFullCutFillComponent(prev, component.id, "image_pair", { content }));
  const [widthDrafts, setWidthDrafts] = useState<string[]>([]);

  const emptyFigure = (): FigureContent => ({
    assetId: "",
    storagePath: "",
    url: "",
    alt: "",
    caption: "",
    figureLabel: "",
    credit: "",
    displayMode: "full",
    captionPlacement: "bottom",
    frameHeightMm: null,
  });
  const images = component.content.images.length > 0 ? component.content.images : [emptyFigure(), emptyFigure()];
  const widths = images.map((_, index) => component.content.widths[index] ?? 100 / images.length);
  const normalizedWidths = normalizeImageWidths(widths);

  function updateImages(nextImages: FigureContent[], nextWidths = normalizedWidths) {
    update({ images: nextImages, widths: normalizeImageWidths(nextWidths) });
  }

  function commitWidth(index: number, rawValue: string) {
    const parsed = Number(rawValue);
    const fallback = normalizedWidths[index] ?? 100 / images.length;
    const nextWidths = resizeImageWidthAt(
      normalizedWidths,
      index,
      Number.isFinite(parsed) ? parsed : fallback,
    );
    setWidthDrafts(
      images.map((_, imageIndex) =>
        String(Math.round(nextWidths[imageIndex] ?? 100 / images.length)),
      ),
    );
    updateImages(images, nextWidths);
  }

  return <>
    <label className="block sm:col-span-2">
      <span className={labelClassName}>Shared image height (px)</span>
      <input
        type="number"
        min={80}
        max={700}
        value={component.content.frameHeightPx}
        onChange={(e) => update({ frameHeightPx: Math.max(80, Number(e.target.value) || 192) })}
        className={inputClassName}
      />
    </label>
    {images.map((image, index) => (
      <div key={index} className="sm:col-span-2 space-y-2 border border-[#E5E7EB] bg-white p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-[#2B2B2B]">Image {index + 1}</p>
          {images.length > 1 ? (
            <button
              type="button"
              onClick={() => updateImages(images.filter((_, imageIndex) => imageIndex !== index), widths.filter((_, widthIndex) => widthIndex !== index))}
              className="text-xs font-semibold text-[#EF4B4D] hover:underline"
            >
              Remove
            </button>
          ) : null}
        </div>
        <ImageUploadField
          label={`Image ${index + 1}`}
          value={image.url}
          onChange={(url) => updateImages(images.map((item, imageIndex) => imageIndex === index ? { ...item, url } : item))}
          previewClassName="h-36 w-full"
          objectFit="cover"
        />
        <label className="block">
          <span className={labelClassName}>Caption</span>
          <input
            value={image.caption}
            onChange={(e) => updateImages(images.map((item, imageIndex) => imageIndex === index ? { ...item, caption: e.target.value } : item))}
            className={inputClassName}
          />
        </label>
        <label className="block">
          <span className={labelClassName}>Width (%)</span>
          <input
            type="number"
            min={5}
            max={95}
            value={
              widthDrafts[index] ??
              String(Math.round(normalizedWidths[index] ?? 100 / images.length))
            }
            onChange={(e) => {
              const value = e.target.value;
              setWidthDrafts((current) =>
                images.map((_, imageIndex) =>
                  imageIndex === index ? value : current[imageIndex] ?? "",
                ),
              );
            }}
            onBlur={(e) => commitWidth(index, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.currentTarget.blur();
              }
            }}
            className={inputClassName}
          />
        </label>
      </div>
    ))}
    <button
      type="button"
      onClick={() => updateImages([...images, emptyFigure()], [...normalizedWidths, 100 / (images.length + 1)])}
      className="rounded-lg border border-[#0869D8] px-3 py-1.5 text-xs font-semibold text-[#0869D8] hover:bg-[#EFF6FF]"
    >
      + Add image
    </button>
    <label className="block sm:col-span-2"><span className={labelClassName}>Gallery caption</span><input value={component.content.pairCaption} onChange={(e) => update({ pairCaption: e.target.value })} className={inputClassName} /></label>
  </>;
}

function normalizeImageWidths(widths: number[]): number[] {
  if (widths.length === 0) return [];
  const clamped = widths.map((width) => Math.max(5, Number(width) || 5));
  const total = clamped.reduce((sum, width) => sum + width, 0);
  return total > 0 ? clamped.map((width) => (width / total) * 100) : clamped.map(() => 100 / clamped.length);
}

function resizeImageWidthAt(
  widths: number[],
  index: number,
  requestedWidth: number,
): number[] {
  if (widths.length <= 1) return [100];
  const normalized = normalizeImageWidths(widths);
  const minOtherTotal = (widths.length - 1) * 5;
  const target = Math.min(100 - minOtherTotal, Math.max(5, requestedWidth));
  const remaining = 100 - target;
  const otherTotal = normalized.reduce(
    (sum, width, widthIndex) => (widthIndex === index ? sum : sum + width),
    0,
  );
  return normalized.map((width, widthIndex) => {
    if (widthIndex === index) return Number(target.toFixed(1));
    const share =
      otherTotal > 0
        ? (width / otherTotal) * remaining
        : remaining / (widths.length - 1);
    return Number(Math.max(5, share).toFixed(1));
  });
}
