export function safeNumber(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return value;
}

export function formatBaht(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return `${value.toFixed(2)}%`;
}

export function formatRatio(ratio: number): string {
  if (!Number.isFinite(ratio) || ratio <= 0) return "—";
  if (ratio >= 1) {
    const rounded = Math.round(ratio);
    return `${rounded} : 1`;
  }
  const inverted = Math.round(1 / ratio);
  return `1 : ${inverted}`;
}

export function formatPricePerKm(value: number): string {
  const safe = safeNumber(value);
  return safe.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

export function formatDifference(diff: number, percent: number): string {
  if (!Number.isFinite(diff) || !Number.isFinite(percent)) return "—";
  const sign = diff > 0 ? "+" : "";
  return `${sign}${formatPricePerKm(diff)} ฿/กม. (${sign}${percent.toFixed(2)}%)`;
}

export function formatDateThai(dateStr: string): string {
  if (!dateStr) return "—";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("th-TH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function formatKmRange(startKm: string, endKm: string): string {
  if (!startKm && !endKm) return "—";
  return `กม. ${startKm || "—"} – ${endKm || "—"}`;
}
