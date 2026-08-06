/**
 * Display helpers for Full Cut & Fill optional numeric facts.
 */

export function formatOptionalNumber(
  value: number | null | undefined,
  options?: { maximumFractionDigits?: number },
): string {
  if (value === null || value === undefined) return "Not specified";
  if (!Number.isFinite(value)) return "Not specified";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: options?.maximumFractionDigits ?? 3,
  });
}

export function formatOptionalNumberWithUnit(
  value: number | null | undefined,
  unit: string,
  options?: { maximumFractionDigits?: number },
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "Not specified";
  }
  return `${formatOptionalNumber(value, options)} ${unit}`;
}

/** Parse a numeric text field. Empty → null. Invalid → null (caller may keep prior). */
export function parseOptionalNumberInput(raw: string): {
  kind: "empty" | "valid" | "invalid";
  value: number | null;
} {
  const cleaned = raw
    .replace(/,/g, "")
    .trim()
    .replace(/^(?:≈|~|≃|≅|∼)\s*/, "");
  if (!cleaned) {
    return { kind: "empty", value: null };
  }
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) {
    return { kind: "invalid", value: null };
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num)) {
    return { kind: "invalid", value: null };
  }
  return { kind: "valid", value: num };
}

/**
 * Parse a "km+m" chainage string (e.g. "3+515.000", "19+500") into meters
 * from the project's zero point. Returns null when the string doesn't match
 * that shape — callers should fall back to categorical (index-based) spacing.
 */
export function parseStationMeters(station: string): number | null {
  const match = station.trim().match(/^(\d+)\+(\d+(?:\.\d+)?)$/);
  if (!match) return null;
  const km = Number(match[1]);
  const meters = Number(match[2]);
  if (!Number.isFinite(km) || !Number.isFinite(meters)) return null;
  return km * 1000 + meters;
}

export function optionalNumberToInputValue(
  value: number | null | undefined,
): string {
  if (value === null || value === undefined) return "";
  if (!Number.isFinite(value)) return "";
  return String(value);
}
