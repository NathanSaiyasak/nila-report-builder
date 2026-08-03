"use client";

import { ImageUploadField } from "@/components/form/ImageUploadField";
import type { FullCutFillDraftChange } from "@/components/full-cut-fill/FullCutFillFactsEditor";
import { FullCutFillSelectField } from "@/components/full-cut-fill/FullCutFillSelect";
import {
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
import { useState } from "react";

type AdvancedComponent = Extract<
  FullCutFillComponent,
  { type: "stat_card_group" | "station_table" | "data_table" | "segmented_timeline" | "interval_classification_table" | "process_flow" | "image_pair" }
>;

const inputClassName =
  "w-full min-w-0 rounded-[5px] border border-[#E5E7EB] px-3 py-2 text-xs text-[#2B2B2B] focus:border-[#0869D8] focus:outline-none focus:ring-1 focus:ring-[#0869D8]";
const labelClassName =
  "mb-1 block text-[11px] font-semibold leading-[1.3] text-[#2B2B2B]";

export function FullCutFillAdvancedComponentEditor({
  component,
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
      return <DataTable component={component} onChange={onChange} />;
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
  const updateWidth = (
    key: "columnWidthsPercent" | "headerColumnWidthsPercent",
    index: number,
    value: string,
  ) => {
    const current = key === "columnWidthsPercent" ? columnWidths : headerColumnWidths;
    const next = [...current];
    next[index] = Math.max(6, Number(value) || 6);
    onChange({ ...sizing, [key]: next });
  };

  return (
    <section className="col-span-full space-y-3 rounded-[5px] border border-[#E5E7EB] bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[13px] font-bold text-[#2B2B2B]">Table sizing</p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-[#6B7280]">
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
            <input
              type="number"
              min={24}
              max={96}
              value={headerHeight}
              onChange={(event) =>
                onChange({
                  ...sizing,
                  headerHeightPx: Math.min(96, Math.max(24, Number(event.target.value) || 24)),
                })
              }
              className={inputClassName}
            />
          </label>
        ) : null}
        <label className="block">
          <span className={labelClassName}>Body row height (px)</span>
          <input
            type="number"
            min={22}
            max={72}
            value={rowHeight}
            onChange={(event) =>
              onChange({
                ...sizing,
                rowHeightPx: Math.min(72, Math.max(22, Number(event.target.value) || 22)),
              })
            }
            className={inputClassName}
          />
        </label>
      </div>
      {showColumnWidthControls ? (
        <details className="rounded-[5px] border border-[#EEF2F6] bg-[#FAFCFE]">
          <summary className="cursor-pointer px-3 py-2 text-[11px] font-bold text-[#2B2B2B]">
            Body column widths (%)
          </summary>
          <div className="grid gap-2 border-t border-[#EEF2F6] p-3">
            {columnLabels.map((label, index) => (
              <label key={`body-${label}-${index}`} className="grid grid-cols-[1fr_76px] items-center gap-2">
                <span className="truncate text-xs text-[#5F6E65]">{label}</span>
                <input type="number" min={6} value={Number(columnWidths[index].toFixed(1))} onChange={(event) => updateWidth("columnWidthsPercent", index, event.target.value)} className={inputClassName} />
              </label>
            ))}
          </div>
        </details>
      ) : null}
      {showHeaderControls && showColumnWidthControls ? (
        <details className="rounded-[5px] border border-[#EEF2F6] bg-[#FAFCFE]">
          <summary className="cursor-pointer px-3 py-2 text-[11px] font-bold text-[#2B2B2B]">
            Header column widths (%)
          </summary>
          <div className="grid gap-2 border-t border-[#EEF2F6] p-3">
            {columnLabels.map((label, index) => (
              <label key={`header-${label}-${index}`} className="grid grid-cols-[1fr_76px] items-center gap-2">
                <span className="truncate text-xs text-[#5F6E65]">{label}</span>
                <input type="number" min={6} value={Number(headerColumnWidths[index].toFixed(1))} onChange={(event) => updateWidth("headerColumnWidthsPercent", index, event.target.value)} className={inputClassName} />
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

function DataTable({ component, onChange }: { component: Extract<AdvancedComponent, { type: "data_table" }>; onChange: FullCutFillDraftChange }) {
  const update = (content: Partial<typeof component.content>) => onChange((prev) => updateFullCutFillComponent(prev, component.id, "data_table", { content }));
  const isHeaderless = usesHeaderlessKeyValueDataTable(component.content);
  const methodologyVariant = detectCalculationMethodologyVariant(component.content);
  const visualStyle = resolveDataTableVisualStyle(component.content);
  const availableVisualStyles = DATA_TABLE_VISUAL_STYLES.filter(
    (style) =>
      !getDataTableVisualStyleDisabledReason(component.content, style.id),
  );
  const rawColumns = component.content.columns.length > 0 ? component.content.columns : ["Column 1"];
  const columns = isHeaderless ? rawColumns.slice(0, 2) : rawColumns;
  const rows = normalizeTableRows(component.content.rows, columns.length);
  const totalsRow = normalizeTableRow(component.content.totalsRow, columns.length);
  function updateColumn(index: number, value: string) {
    update({
      columns: columns.map((column, columnIndex) => (columnIndex === index ? value : column)),
      rows,
      totalsRow,
    });
  }
  function addColumn() {
    const nextColumns = [...columns, `Column ${columns.length + 1}`];
    update({
      columns: nextColumns,
      rows: rows.map((row) => [...row, ""]),
      totalsRow: [...totalsRow, ""],
    });
  }
  function removeColumn(index: number) {
    if (columns.length <= 1) return;
    const nextColumns = columns.filter((_, columnIndex) => columnIndex !== index);
    update({
      columns: nextColumns,
      rows: rows.map((row) => row.filter((_, columnIndex) => columnIndex !== index)),
      totalsRow: totalsRow.filter((_, columnIndex) => columnIndex !== index),
    });
  }
  function updateCell(rowIndex: number, columnIndex: number, value: string) {
    update({
      rows: rows.map((row, currentRowIndex) =>
        currentRowIndex === rowIndex
          ? row.map((cell, currentColumnIndex) => (currentColumnIndex === columnIndex ? value : cell))
          : row,
      ),
    });
  }
  function addRow() {
    update({ rows: [...rows, Array.from({ length: columns.length }, () => "")] });
  }
  function removeRow(index: number) {
    update({ rows: rows.filter((_, rowIndex) => rowIndex !== index) });
  }
  function updateTotalCell(index: number, value: string) {
    update({
      totalsRow: totalsRow.map((cell, columnIndex) => (columnIndex === index ? value : cell)),
    });
  }
  return (
    <div className="col-span-full grid w-full min-w-0 grid-cols-1 gap-3" style={{ gridColumn: "1 / -1" }}>
      <section className="space-y-3 rounded-[5px] border border-[#E5E7EB] bg-white p-3">
        <div>
          <p className="text-[13px] font-bold text-[#2B2B2B]">Table style</p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-[#6B7280]">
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
            <span className="mt-1 block text-[10px] leading-relaxed text-[#6B7280]">
              Only styles that fit this table&apos;s columns, totals, and data shape
              are shown.
            </span>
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
      <section className="space-y-3 rounded-[5px] border border-[#E5E7EB] bg-white p-3">
        {!methodologyVariant ? (
          <div>
          <p className="text-[13px] font-bold text-[#2B2B2B]">Table content</p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-[#6B7280]">
            Edit the visible title, column labels, and row values.
          </p>
          </div>
        ) : null}
        {!methodologyVariant ? (
          <>
        <label className="block">
          <span className={labelClassName}>Table title</span>
          <input value={component.content.title} onChange={(e) => update({ title: e.target.value })} className={inputClassName} />
        </label>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className={labelClassName}>Columns</span>
            {!isHeaderless ? (
              <button type="button" onClick={addColumn} className="rounded-[5px] border border-[#D9E2EC] px-2 py-1 text-[10px] font-bold text-[#2A6BB5] hover:bg-[#F4F8FC]">
                Add column
              </button>
            ) : null}
          </div>
          {isHeaderless ? (
            <p className="text-[10px] leading-relaxed text-[#6B7280]">
              This key/value table uses a fixed two-column layout because it has no visual header row.
            </p>
          ) : null}
          <div className="grid gap-2">
            {columns.map((column, index) => (
              <div key={`column-${index}`} className="grid grid-cols-[1fr_auto] items-center gap-2">
                <label className="block">
                  <span className="sr-only">Column {index + 1}</span>
                  <input value={column} onChange={(event) => updateColumn(index, event.target.value)} className={inputClassName} />
                </label>
                {!isHeaderless ? (
                  <button
                    type="button"
                    onClick={() => removeColumn(index)}
                    disabled={columns.length <= 1}
                    className="rounded-[5px] border border-[#F3B4B5] px-2 py-2 text-[10px] font-bold text-[#EF4B4D] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    Delete
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className={labelClassName}>Rows</span>
            <button type="button" onClick={addRow} className="rounded-[5px] border border-[#D9E2EC] px-2 py-1 text-[10px] font-bold text-[#2A6BB5] hover:bg-[#F4F8FC]">
              Add row
            </button>
          </div>
          <div className="space-y-2">
            {rows.map((row, rowIndex) => (
              <div key={`row-${rowIndex}`} className="space-y-2 rounded-[5px] border border-[#EEF2F6] bg-[#FAFCFE] p-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#5F6E65]">Row {rowIndex + 1}</span>
                  <button type="button" onClick={() => removeRow(rowIndex)} className="text-[10px] font-bold text-[#EF4B4D]">
                    Delete
                  </button>
                </div>
                <div className="grid gap-2">
                  {columns.map((column, columnIndex) => (
                    <label key={`row-${rowIndex}-cell-${columnIndex}`} className="block">
                      <span className={labelClassName}>{column || `Column ${columnIndex + 1}`}</span>
                      <input value={row[columnIndex] ?? ""} onChange={(event) => updateCell(rowIndex, columnIndex, event.target.value)} className={inputClassName} />
                    </label>
                  ))}
                </div>
              </div>
            ))}
            {rows.length === 0 ? (
              <p className="rounded-[5px] border border-dashed border-[#D9E2EC] px-3 py-2 text-xs text-[#6B7280]">
                Add a row to start filling this table.
              </p>
            ) : null}
          </div>
        </div>
        {!isHeaderless ? (
          <div className="space-y-2 rounded-[5px] border border-[#EEF2F6] bg-[#FAFCFE] p-3">
            <label className="flex items-start gap-2">
              <input type="checkbox" checked={component.content.showTotals} onChange={(e) => update({ showTotals: e.target.checked })} className="mt-0.5" />
              <span className="text-xs leading-relaxed text-[#2B2B2B]">Show totals row</span>
            </label>
            <label className="flex items-start gap-2">
              <input type="checkbox" checked={component.content.sortable} onChange={(e) => update({ sortable: e.target.checked })} className="mt-0.5" />
              <span className="text-xs leading-relaxed text-[#2B2B2B]">Sortable in on-screen preview</span>
            </label>
          </div>
        ) : null}
        {!isHeaderless && component.content.showTotals ? (
          <div className="space-y-2 rounded-[5px] border border-[#EEF2F6] bg-white p-2">
            <span className={labelClassName}>Totals row</span>
            {columns.map((column, index) => (
              <label key={`total-${index}`} className="block">
                <span className={labelClassName}>{column || `Column ${index + 1}`}</span>
                <input value={totalsRow[index] ?? ""} onChange={(event) => updateTotalCell(index, event.target.value)} className={inputClassName} />
              </label>
            ))}
          </div>
        ) : null}
          </>
        ) : null}
      </section>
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
      <span className="mt-1 block text-[10px] leading-relaxed text-[#6B7280]">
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
