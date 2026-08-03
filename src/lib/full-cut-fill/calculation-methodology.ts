import type {
  FullCutFillFacts,
  GenericDataTableContent,
} from "./types";

export type CalculationMethodologyVariant = "setup" | "reference_volume";

export const CALCULATION_METHODOLOGY_VARIANTS: Record<
  CalculationMethodologyVariant,
  { label: string }
> = {
  setup: { label: "Surfaces and calculation setup" },
  reference_volume: { label: "Reference volume and haul assumptions" },
};

export function isMethodologyDataTable(
  content: GenericDataTableContent,
): boolean {
  return (
    content.columns.length >= 2 &&
    content.columns[0] === "รายการ" &&
    content.columns[1] === "รายละเอียด" &&
    detectCalculationMethodologyVariant(content) !== null
  );
}

export function detectCalculationMethodologyVariant(
  content: GenericDataTableContent,
): CalculationMethodologyVariant | null {
  if (content.methodologyVariant) return content.methodologyVariant;
  if (
    content.columns.length < 2 ||
    content.columns[0] !== "รายการ" ||
    content.columns[1] !== "รายละเอียด"
  ) {
    return null;
  }
  const rowLabels = content.rows.map((row) => row[0]);
  if (
    rowLabels.includes("ปริมาณงานดินอ้างอิง") ||
    rowLabels.includes("ปริมาตรบรรทุกที่ใช้คำนวณ")
  ) {
    return "reference_volume";
  }
  if (
    rowLabels.includes("พื้นผิวเดิม") ||
    rowLabels.includes("วิธีคำนวณ")
  ) {
    return "setup";
  }
  return null;
}

export function calculationMethodologyRows(
  facts: FullCutFillFacts,
  variant: CalculationMethodologyVariant,
): string[][] {
  const setup = facts.surveySetup;
  if (variant === "reference_volume") {
    return [
      ["ปริมาณงานดินอ้างอิง", setup.referenceVolumeMethod],
      ["หน่วยปริมาตร", setup.volumeUnit],
      ["ประเภทวัสดุ", setup.materialType],
      ["ประเภทรถบรรทุก", setup.truckType],
      ["ความจุ", setup.truckCapacity],
      ["ประสิทธิภาพการบรรทุก", setup.truckEfficiency],
      ["ปริมาตรบรรทุกที่ใช้คำนวณ", setup.calculationTruckVolume],
    ];
  }

  return [
    ["พื้นผิวเดิม", setup.existingSurface],
    ["พื้นผิวอ้างอิง", setup.designSurface],
    ["โปรแกรมที่ใช้", setup.processingSoftware],
    ["วิธีคำนวณ", "Surface to Surface และ Average End Area"],
    [
      "ระยะหน้าตัดสำหรับ AEA",
      setup.crossSectionIntervalM === null
        ? ""
        : `ทุก ${setup.crossSectionIntervalM} เมตร`,
    ],
    ["หน่วยปริมาตร", setup.volumeUnit],
  ];
}

export function calculationMethodologyContent(
  facts: FullCutFillFacts,
  variant: CalculationMethodologyVariant,
  previous?: GenericDataTableContent,
): GenericDataTableContent {
  return {
    ...previous,
    title: variant === "setup" ? "ข้อมูลการสำรวจและการคำนวณ" : "",
    columns: ["รายการ", "รายละเอียด"],
    rows: calculationMethodologyRows(facts, variant),
    totalsRow: ["", ""],
    showTotals: false,
    sortable: false,
    style: previous?.style ?? "calculation_methodology",
    methodologyVariant: variant,
    ...(previous?.sizing ? { sizing: previous.sizing } : {}),
  };
}
