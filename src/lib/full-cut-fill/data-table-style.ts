import type {
  DataTableVisualStyle,
  GenericDataTableContent,
} from "./types";

export const DATA_TABLE_VISUAL_STYLES: Array<{
  id: DataTableVisualStyle;
  label: string;
  description: string;
}> = [
  {
    id: "standard",
    label: "Standard table",
    description: "General table with a visible header row.",
  },
  {
    id: "key_value",
    label: "Key-value table",
    description: "Two-column table without a visual header row.",
  },
  {
    id: "calculation_methodology",
    label: "Calculation methodology",
    description: "Clean two-column methodology/reference table.",
  },
  {
    id: "accuracy_badge_summary",
    label: "Accuracy badge summary",
    description: "ASPRS accuracy badge with supporting QA rows.",
  },
  {
    id: "segment_volume",
    label: "Segment volume",
    description: "Section volume summary table.",
  },
  {
    id: "method_comparison",
    label: "Method comparison",
    description: "Comparison table with a quieter header.",
  },
];

export function isDataTableVisualStyle(
  value: unknown,
): value is DataTableVisualStyle {
  return DATA_TABLE_VISUAL_STYLES.some((style) => style.id === value);
}

export function inferDataTableVisualStyle(
  content: Pick<
    GenericDataTableContent,
    "columns" | "rows" | "title" | "style" | "methodologyVariant"
  >,
): DataTableVisualStyle {
  if (content.style && isDataTableVisualStyle(content.style)) {
    return content.style;
  }
  if (content.methodologyVariant) return "calculation_methodology";

  const firstColumn = content.columns[0] ?? "";
  const secondColumn = content.columns[1] ?? "";
  const rowLabels = content.rows.map((row) => row[0]);
  const hasAccuracyBadgeSummaryRows =
    (rowLabels.includes("รายการตรวจสอบ") ||
      rowLabels.includes("ระดับความถูกต้อง")) &&
    rowLabels.includes("RMSE Z") &&
    rowLabels.includes("มาตรฐานอ้างอิง");

  if (hasAccuracyBadgeSummaryRows) {
    return "accuracy_badge_summary";
  }

  if (
    firstColumn === "รายการ" &&
    secondColumn === "รายละเอียด" &&
    ((rowLabels.includes("ปริมาณงานดินอ้างอิง") &&
      rowLabels.includes("ปริมาตรบรรทุกที่ใช้คำนวณ")) ||
      (rowLabels.includes("พื้นผิวเดิม") && rowLabels.includes("วิธีคำนวณ")))
  ) {
    return "calculation_methodology";
  }
  if (
    (content.columns.length === 4 || content.columns.length === 7) &&
    firstColumn === "ช่วงโครงการ"
  ) {
    return "segment_volume";
  }
  if (
    content.columns.length === 5 &&
    firstColumn === "รายการ" &&
    secondColumn.startsWith("Surface to Surface")
  ) {
    return "method_comparison";
  }
  if (firstColumn === "รายการ" && secondColumn === "รายละเอียด") {
    return "key_value";
  }
  return "standard";
}

export function dataTableUsesVisualHeader(
  style: DataTableVisualStyle,
): boolean {
  return (
    style !== "key_value" &&
    style !== "calculation_methodology" &&
    style !== "accuracy_badge_summary"
  );
}

export function getDataTableVisualStyleDisabledReason(
  content: Pick<
    GenericDataTableContent,
    "columns" | "rows" | "showTotals" | "totalsRow"
  >,
  style: DataTableVisualStyle,
): string | null {
  if (style === "standard") return null;

  const hasTotals =
    content.showTotals === true ||
    content.totalsRow.some((cell) => cell.trim().length > 0);
  const columnCount = content.columns.length;

  if (
    style === "key_value" ||
    style === "calculation_methodology" ||
    style === "accuracy_badge_summary"
  ) {
    if (columnCount !== 2) {
      return "Requires exactly two columns.";
    }
    if (hasTotals) {
      return "Does not support a totals row.";
    }
    return null;
  }

  if (style === "segment_volume") {
    if (columnCount !== 4 && columnCount !== 7) {
      return "Requires a 4- or 7-column segment volume table.";
    }
    return null;
  }

  if (style === "method_comparison") {
    if (columnCount !== 5) {
      return "Requires five comparison columns.";
    }
    return null;
  }

  return null;
}

export function isDataTableVisualStyleCompatible(
  content: Pick<
    GenericDataTableContent,
    "columns" | "rows" | "showTotals" | "totalsRow"
  >,
  style: DataTableVisualStyle,
): boolean {
  return getDataTableVisualStyleDisabledReason(content, style) === null;
}

export function resolveDataTableVisualStyle(
  content: Pick<
    GenericDataTableContent,
    | "columns"
    | "rows"
    | "title"
    | "style"
    | "methodologyVariant"
    | "showTotals"
    | "totalsRow"
  >,
): DataTableVisualStyle {
  const inferredStyle = inferDataTableVisualStyle(content);
  return isDataTableVisualStyleCompatible(content, inferredStyle)
    ? inferredStyle
    : "standard";
}
