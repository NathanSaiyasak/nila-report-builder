/**
 * Dependency-free CSV import for the station volume series editor.
 * No library added — the shape is simple (one string column, four numeric
 * columns) and a small RFC4180-ish parser covers it without pulling in a
 * package for quoted-field handling alone.
 */

import { createFullCutFillId } from "./defaults";
import { deriveStationSeriesCalculations } from "./station-calculations";
import type { FullCutFillStationPoint } from "./types";

/** Parse CSV text into rows of raw string cells. Handles quoted fields
 * (including embedded commas and escaped `""` quotes), CRLF/LF line endings,
 * and a leading UTF-8 BOM. Not a full RFC4180 implementation, but covers
 * standard spreadsheet-exported CSV. */
export function parseCsvText(text: string): string[][] {
  const cleaned = text.replace(/^﻿/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let i = 0;
  const len = cleaned.length;

  function pushField() {
    row.push(field);
    field = "";
  }
  function pushRow() {
    pushField();
    rows.push(row);
    row = [];
  }

  while (i < len) {
    const ch = cleaned[i];
    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += ch;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      i += 1;
      continue;
    }
    if (ch === ",") {
      pushField();
      i += 1;
      continue;
    }
    if (ch === "\r") {
      i += 1;
      continue;
    }
    if (ch === "\n") {
      pushRow();
      i += 1;
      continue;
    }
    field += ch;
    i += 1;
  }
  if (field.length > 0 || row.length > 0) {
    pushRow();
  }

  return rows.filter((r) => !(r.length === 1 && r[0].trim() === ""));
}

export type StationCsvColumnKey =
  | "station"
  | "intervalCutM3"
  | "intervalFillM3"
  | "cumCutM3"
  | "cumFillM3"
  | "intervalVolumeM3"
  | "cumNetM3";

export const STATION_CSV_COLUMNS: {
  key: StationCsvColumnKey;
  label: string;
  aliases: string[];
}[] = [
  { key: "station", label: "Station", aliases: ["station", "sta", "chainage"] },
  {
    key: "cumCutM3",
    label: "ปริมาณดินตัดสะสม",
    aliases: ["cumcutvol", "cumulativecut", "cumcut", "cutvol"],
  },
  {
    key: "cumFillM3",
    label: "ปริมาณดินถมสะสม",
    aliases: ["cumfillvol", "cumulativefill", "cumfill", "fillvol"],
  },
  {
    key: "intervalCutM3",
    label: "ปริมาณดินตัดรายช่วง",
    aliases: ["intervalcut", "cutinterval", "cutvolume", "cut"],
  },
  {
    key: "intervalFillM3",
    label: "ปริมาณดินถมรายช่วง",
    aliases: ["intervalfill", "fillinterval", "fillvolume", "fill"],
  },
  {
    key: "intervalVolumeM3",
    label: "ปริมาณประจำช่วง",
    aliases: ["volumeinterval", "intervalvolume", "volume"],
  },
  {
    key: "cumNetM3",
    label: "ปริมาณสุทธิสะสม",
    aliases: ["cumnetvol", "cumulativenet", "cumnet", "netvol"],
  },
];

function normalizeHeader(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function headerMatchesAlias(header: string, alias: string): boolean {
  if (header === alias) return true;
  if (alias.length <= 3) return false;
  return header.includes(alias);
}

/** Best-effort header → column mapping. Never claims the same header index twice. */
export function autoMapColumns(
  headerRow: string[],
): Partial<Record<StationCsvColumnKey, number>> {
  const normalized = headerRow.map(normalizeHeader);
  const claimed = new Set<number>();
  const mapping: Partial<Record<StationCsvColumnKey, number>> = {};

  for (const column of STATION_CSV_COLUMNS) {
    let foundIndex = -1;
    for (const alias of column.aliases) {
      const idx = normalized.findIndex(
        (header, i) => !claimed.has(i) && headerMatchesAlias(header, alias),
      );
      if (idx !== -1) {
        foundIndex = idx;
        break;
      }
    }
    if (foundIndex !== -1) {
      mapping[column.key] = foundIndex;
      claimed.add(foundIndex);
    }
  }

  return mapping;
}

export interface StationCsvRowIssue {
  /** 0-based index within the data rows (header excluded). */
  rowIndex: number;
  message: string;
  /** True when the row was dropped entirely; false for a single-field issue. */
  skipped: boolean;
}

export interface StationCsvImportResult {
  points: FullCutFillStationPoint[];
  issues: StationCsvRowIssue[];
}

function parseNumericCell(raw: string | undefined): number | null {
  if (raw === undefined) return null;
  const cleaned = raw.trim().replace(/,/g, "");
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

/** Builds station points from parsed CSV rows given a column mapping.
 * A row with no station value is skipped; a non-empty but unparseable
 * numeric cell is left null with a non-blocking issue, per this app's
 * convention of leaving bad/missing data empty rather than fabricating it. */
export function buildStationPointsFromRows(
  rows: string[][],
  mapping: Partial<Record<StationCsvColumnKey, number>>,
): StationCsvImportResult {
  const points: FullCutFillStationPoint[] = [];
  const issues: StationCsvRowIssue[] = [];

  rows.forEach((row, rowIndex) => {
    const stationIdx = mapping.station;
    const station = stationIdx !== undefined ? (row[stationIdx] ?? "").trim() : "";
    if (!station) {
      issues.push({
        rowIndex,
        message: "ไม่พบค่า Station จึงข้ามแถวนี้",
        skipped: true,
      });
      return;
    }

    const numericKeys: Exclude<StationCsvColumnKey, "station">[] = [
      "intervalCutM3",
      "intervalFillM3",
      "cumCutM3",
      "cumFillM3",
      "intervalVolumeM3",
      "cumNetM3",
    ];
    const values: Record<string, number | null> = {};
    for (const key of numericKeys) {
      const idx = mapping[key];
      const raw = idx !== undefined ? row[idx] : undefined;
      const parsed = parseNumericCell(raw);
      values[key] = parsed;
      if (idx !== undefined && raw !== undefined && raw.trim() && parsed === null) {
        issues.push({
          rowIndex,
          message: `ค่า "${raw.trim()}" ในคอลัมน์ ${STATION_CSV_COLUMNS.find((c) => c.key === key)?.label ?? key} ไม่ใช่ตัวเลข ระบบจึงเว้นว่าง`,
          skipped: false,
        });
      }
    }

    points.push({
      id: createFullCutFillId("stp"),
      station,
      intervalCutM3: values.intervalCutM3,
      intervalFillM3: values.intervalFillM3,
      cumCutM3: values.cumCutM3,
      cumFillM3: values.cumFillM3,
      intervalVolumeM3: values.intervalVolumeM3,
      cumNetM3: values.cumNetM3,
    });
  });

  return { points: deriveStationSeriesCalculations(points).points, issues };
}
