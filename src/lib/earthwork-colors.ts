import type { EarthworkColorMode, EarthworkRow } from "./report-data";

export const AUTO_EARTHWORK_COLORS = [
  "#A1734C",
  "#0064E0",
  "#008542",
  "#EF4B4D",
  "#9333EA",
  "#0891B2",
  "#CA8A04",
  "#6B7280",
  "#EC4899",
];

export function isValidHexColor(value: string): boolean {
  return /^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$/.test(value.trim());
}

export function getEarthworkRowColor(
  row: EarthworkRow,
  index: number,
  mode: EarthworkColorMode,
): string {
  if (mode === "manual" && row.color && isValidHexColor(row.color)) {
    return row.color.trim();
  }
  return AUTO_EARTHWORK_COLORS[index % AUTO_EARTHWORK_COLORS.length];
}

export function getEarthworkRowColors(
  rows: EarthworkRow[],
  mode: EarthworkColorMode,
): string[] {
  return rows.map((row, index) => getEarthworkRowColor(row, index, mode));
}
