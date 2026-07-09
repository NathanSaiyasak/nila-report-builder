import { COMPARISON_FEATURES } from "./report-design";

export type EarthworkColorMode = "auto" | "manual";

export interface EarthworkRow {
  id: string;
  boQ: string;
  itemName: string;
  valueBaht: number;
  color?: string;
}

export interface RiskCardData {
  id: string;
  title: string;
  problem: string;
  solution: string;
  impactLine1: string;
  impactHighlight: string;
  impactLine3: string;
  /** @deprecated Use impactHighlight. Kept for backward compatibility. */
  impact?: string;
}

export interface EarthworkObservation {
  id: string;
  title: string;
  body: string;
}

export interface DeliverableItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  previewImageUrl: string;
}

export interface ComparisonFeature {
  id: string;
  featureName: string;
  nila: boolean;
  competitor1: boolean;
  competitor2: boolean;
}

export interface ReportData {
  reportTitle: string;
  highwayNumber: string;
  routeName: string;
  districtOrArea: string;
  contractorName: string;
  ownerName: string;
  workType: string;
  /** @deprecated Use kilometerRange. Kept for backward compatibility. */
  startKm: string;
  /** @deprecated Use kilometerRange. Kept for backward compatibility. */
  endKm: string;
  kilometerRange: string;
  totalDistanceKm: number;
  reportDate: string;

  totalProjectValue: number;
  earthworkValue: number;
  mainEarthworkName: string;
  mainEarthworkValue: number;
  nilaPricePerKm: number;
  competitor1PricePerKm: number;
  competitor2PricePerKm: number;

  earthworkRows: EarthworkRow[];
  earthworkColorMode: EarthworkColorMode;

  coverImageUrl: string;

  earthworkObservations: EarthworkObservation[];

  /** @deprecated Migrated into earthworkObservations. */
  observationTitle1: string;
  /** @deprecated Migrated into earthworkObservations. */
  observationBody1: string;
  /** @deprecated Migrated into earthworkObservations. */
  observationTitle2: string;
  /** @deprecated Migrated into earthworkObservations. */
  observationBody2: string;

  riskCards: RiskCardData[];

  includedDeliverables: DeliverableItem[];
  optionalAddOns: DeliverableItem[];
  comparisonFeatures: ComparisonFeature[];
}

function ensureStableId(
  id: string | undefined,
  prefix: string,
  index: number,
): string {
  const trimmed = id?.trim();
  if (trimmed) return trimmed;
  return `${prefix}-${index + 1}`;
}

export function createRowId(prefix: string): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export const DEFAULT_EARTHWORK_ROWS: EarthworkRow[] = [
  { id: "ew-default-1", boQ: "01", itemName: "Clearing and Grubbing", valueBaht: 12500000 },
  { id: "ew-default-2", boQ: "02", itemName: "Earth Excavation", valueBaht: 45800000 },
  { id: "ew-default-3", boQ: "03", itemName: "Unsuitable Material Excavation", valueBaht: 8200000 },
  { id: "ew-default-4", boQ: "04", itemName: "Soft Material Excavation", valueBaht: 15600000 },
  { id: "ew-default-5", boQ: "05", itemName: "Earth Embankment", valueBaht: 38900000 },
  { id: "ew-default-6", boQ: "06", itemName: "Earth Embankment from Excavation", valueBaht: 22100000 },
  { id: "ew-default-7", boQ: "07", itemName: "Earth Fill in Median & Island", valueBaht: 9800000 },
  { id: "ew-default-8", boQ: "08", itemName: "Earth Fill in Under Sidewalk", valueBaht: 6400000 },
  { id: "ew-default-9", boQ: "09", itemName: "Porous Backfill", valueBaht: 4200000 },
];

export const MIN_RISK_CARDS = 1;
export const MAX_RISK_CARDS = 4;

export const EMPTY_RISK_CARD: RiskCardData = {
  id: "",
  title: "",
  problem: "",
  solution: "",
  impactLine1: "",
  impactHighlight: "",
  impactLine3: "",
  impact: "",
};

export const DEFAULT_RISK_CARDS: RiskCardData[] = [
  {
    id: "risk-default-1",
    title: "Ground Survey แบบดั้งเดิมใช้คนเดินเก็บใช้เวลานาน",
    problem:
      "การสำรวจพื้นที่แบบเดิมใช้เวลาหลายสัปดาห์\nหากส่งงานล่าช้า อาจกระทบการเบิกจ่ายและกำหนดการก่อสร้าง",
    solution:
      "ใช้โดรนสำรวจลดระยะเวลาจากเดือนเหลือไม่กี่วัน ได้ข้อมูลครบถ้วนและแม่นยำกว่า",
    impactLine1: "เวลาที่ลดลงเมื่อใช้โดรน ได้รายงานครบถ้วนภายใน",
    impactHighlight: "7–14 วัน",
    impactLine3: "ลดเวลาสำรวจจากหลักเดือนเหลือหลักวัน",
    impact: "7–14 วัน",
  },
  {
    id: "risk-default-2",
    title: "ปริมาณดินใน BOQ อาจไม่สอดคล้องกับภูมิประเทศจริง",
    problem:
      "BOQ ออกแบบจากแบบ อาจไม่ตรงกับสภาพพื้นที่จริง\nภูมิประเทศเปลี่ยนแปลงจากแบบเดิม ทำให้ปริมาณดินคลาดเคลื่อน",
    solution:
      "NILA ใช้โดรนสำรวจ As-Built ก่อนเริ่มงาน ได้ข้อมูล Cut & Fill ที่แม่นยำ",
    impactLine1: "วิเคราะห์ดินขาด-เกิน",
    impactHighlight: "ทราบจุดตัด-ถมที่ดีที่สุด",
    impactLine3: "ลดระยะทางและต้นทุนเชื้อเพลิง",
    impact: "ทราบจุดตัด-ถมที่ดีที่สุด",
  },
  {
    id: "risk-default-3",
    title: "การสำรวจที่อาจครอบคลุมพื้นที่ไม่ครบ",
    problem:
      "สำรวจพื้นที่ด้วยคน เข้าถึงได้เฉพาะจุดที่เข้าได้\nขาดข้อมูล Cross-Section ทำให้คำนวณปริมาณไม่แม่นยำ",
    solution:
      "โดรนครอบคลุมทั้งโครงการ ได้ Cross-Section ทุก 25 เมตรตลอดเส้นทาง",
    impactLine1: "% การครอบคลุมพื้นที่ด้วยโดรน + LiDAR",
    impactHighlight: "100%",
    impactLine3: "ครบถ้วนตลอดแนวโครงการ",
    impact: "100%",
  },
];

export const DEFAULT_EARTHWORK_OBSERVATIONS: EarthworkObservation[] = [
  {
    id: "obs-default-1",
    title: "Earth Embankment มีสัดส่วนสูงสุดของงาน Earthwork",
    body:
      "รายการนี้คิดเป็นสัดส่วนสูงของมูลค่างานดินทั้งหมด หากปริมาณหรือราคาคลาดเคลื่อน จะส่งผลกระทบต่อโครงการอย่างมาก",
  },
  {
    id: "obs-default-2",
    title: "ความเสี่ยงด้านต้นทุนกระจุกตัวอยู่ใน 3 รายการหลัก",
    body:
      "3 รายการสูงสุดคิดเป็นสัดส่วนสูงของมูลค่างานดินทั้งหมด แสดงให้เห็นว่าต้นทุนกระจุกตัวในงานหลักไม่กี่รายการ",
  },
];

export const DEFAULT_INCLUDED_DELIVERABLES: DeliverableItem[] = [
  {
    id: "inc-del-1",
    title: "Report Cut and Fill Volume",
    subtitle: "รายงานปริมาณดินตัด-ถม",
    description:
      "รายงานปริมาณดินตัด-ถม พร้อมตารางสรุปและกราฟแสดงผล",
    previewImageUrl: "",
  },
  {
    id: "inc-del-2",
    title: "Report GCP/CP",
    subtitle: "รายงานจุดควบคุมพื้นที่",
    description:
      "รายงานจุดควบคุมพื้นที่ (GCP/CP) พร้อมภาพถ่ายและพิกัด",
    previewImageUrl: "",
  },
  {
    id: "inc-del-3",
    title: "CAD File",
    subtitle: "ไฟล์ CAD",
    description: "ไฟล์ CAD พร้อม Cross-Section และปริมาณดินตัด-ถม",
    previewImageUrl: "",
  },
];

export const DEFAULT_OPTIONAL_ADDONS: DeliverableItem[] = [
  {
    id: "opt-del-1",
    title: "Contour",
    subtitle: "แผนที่เส้นชั้นความสูง",
    description: "แผนที่เส้นชั้นความสูง",
    previewImageUrl: "",
  },
  {
    id: "opt-del-2",
    title: "Orthomosaic Map",
    subtitle: "แผนที่ภาพถ่ายต่อเนื่อง",
    description: "แผนที่ภาพถ่ายต่อเนื่อง",
    previewImageUrl: "",
  },
  {
    id: "opt-del-3",
    title: "Video",
    subtitle: "วิดีโอบินทางโดรน",
    description: "วิดีโอบินทางโดรน",
    previewImageUrl: "",
  },
  {
    id: "opt-del-4",
    title: "DSM / DTM",
    subtitle: "โมเดลพื้นผิวดิจิทัล",
    description: "โมเดลพื้นผิวดิจิทัล",
    previewImageUrl: "",
  },
  {
    id: "opt-del-5",
    title: "Point Cloud",
    subtitle: "ข้อมูล Point Cloud 3D",
    description: "ข้อมูล Point Cloud 3D",
    previewImageUrl: "",
  },
  {
    id: "opt-del-6",
    title: "DEM",
    subtitle: "โมเดลความสูงดิจิทัล",
    description: "โมเดลความสูงดิจิทัล",
    previewImageUrl: "",
  },
];

function mergeDeliverableItems(
  stored: Partial<DeliverableItem>[] | undefined,
  defaults: DeliverableItem[],
): DeliverableItem[] {
  if (!stored || stored.length === 0) return defaults;
  if (stored.length !== defaults.length) return defaults;

  return stored.map((item, index) => ({
    ...defaults[index],
    ...item,
    id: ensureStableId(item.id ?? defaults[index]?.id, "del", index),
    title: item.title ?? defaults[index].title,
    subtitle: item.subtitle ?? defaults[index].subtitle,
    description: item.description ?? defaults[index].description,
    previewImageUrl: item.previewImageUrl ?? defaults[index].previewImageUrl,
  }));
}

function mergeArray<T>(stored: T[] | undefined, defaults: T[]): T[] {
  if (!stored || stored.length !== defaults.length) return defaults;
  return stored.map((item, i) => ({ ...defaults[i], ...item }));
}

function migrateRiskCard(
  stored: Partial<RiskCardData>,
  fallback: RiskCardData,
  index: number,
): RiskCardData {
  const impactHighlight =
    stored.impactHighlight?.trim() ||
    stored.impact?.trim() ||
    fallback.impactHighlight;

  return {
    id: ensureStableId(stored.id, "risk", index),
    title: stored.title ?? fallback.title,
    problem: stored.problem ?? fallback.problem,
    solution: stored.solution ?? fallback.solution,
    impactLine1: stored.impactLine1 ?? fallback.impactLine1,
    impactHighlight,
    impactLine3: stored.impactLine3 ?? fallback.impactLine3,
    impact: impactHighlight,
  };
}

function mergeRiskCards(stored?: Partial<RiskCardData>[]): RiskCardData[] {
  if (!stored || stored.length === 0) {
    return DEFAULT_RISK_CARDS;
  }

  return stored.map((card, index) =>
    migrateRiskCard(card, DEFAULT_RISK_CARDS[index] ?? DEFAULT_RISK_CARDS[0], index),
  );
}

function ensureRiskCards(cards: RiskCardData[]): RiskCardData[] {
  if (!cards || cards.length === 0) {
    return DEFAULT_RISK_CARDS;
  }

  const normalized = cards.slice(0, MAX_RISK_CARDS).map((card, index) =>
    migrateRiskCard(card, DEFAULT_RISK_CARDS[index] ?? DEFAULT_RISK_CARDS[0], index),
  );

  return normalized.length >= MIN_RISK_CARDS
    ? normalized
    : DEFAULT_RISK_CARDS;
}

function normalizeEarthworkObservations(
  observations: EarthworkObservation[],
): EarthworkObservation[] {
  return observations.map((item, index) => ({
    id: ensureStableId(item.id, "obs", index),
    title: item.title ?? "",
    body: item.body ?? "",
  }));
}

function mergeEarthworkObservations(
  stored: Partial<ReportData>,
): EarthworkObservation[] {
  if (stored.earthworkObservations && stored.earthworkObservations.length > 0) {
    return normalizeEarthworkObservations(
      stored.earthworkObservations.map((item) => ({
        id: item.id ?? "",
        title: item.title ?? "",
        body: item.body ?? "",
      })),
    );
  }

  const legacy: EarthworkObservation[] = [];

  if (stored.observationTitle1?.trim() || stored.observationBody1?.trim()) {
    legacy.push({
      id: "obs-legacy-1",
      title: stored.observationTitle1 ?? "",
      body: stored.observationBody1 ?? "",
    });
  }

  if (stored.observationTitle2?.trim() || stored.observationBody2?.trim()) {
    legacy.push({
      id: "obs-legacy-2",
      title: stored.observationTitle2 ?? "",
      body: stored.observationBody2 ?? "",
    });
  }

  if (legacy.length > 0) {
    return legacy;
  }

  return DEFAULT_EARTHWORK_OBSERVATIONS;
}

function ensureEarthworkObservations(
  observations: EarthworkObservation[],
): EarthworkObservation[] {
  if (observations.length === 0) {
    return [{ id: "obs-1", title: "", body: "" }];
  }
  return normalizeEarthworkObservations(observations);
}

function syncLegacyObservationFields(
  observations: EarthworkObservation[],
): Pick<
  ReportData,
  | "observationTitle1"
  | "observationBody1"
  | "observationTitle2"
  | "observationBody2"
> {
  return {
    observationTitle1: observations[0]?.title ?? "",
    observationBody1: observations[0]?.body ?? "",
    observationTitle2: observations[1]?.title ?? "",
    observationBody2: observations[1]?.body ?? "",
  };
}

export const DEFAULT_COMPARISON_FEATURES: ComparisonFeature[] =
  COMPARISON_FEATURES.map((feature, index) => ({
    id: `cmp-default-${index + 1}`,
    featureName: feature.name,
    nila: feature.nila,
    competitor1: feature.c1,
    competitor2: feature.c2,
  }));

function normalizeComparisonFeatures(
  rows?: ComparisonFeature[],
): ComparisonFeature[] {
  if (!rows || rows.length === 0) return [];
  return rows.map((row, index) => ({
    id: row.id?.trim() || `cmp-${index + 1}`,
    featureName: row.featureName ?? "",
    nila: Boolean(row.nila),
    competitor1: Boolean(row.competitor1),
    competitor2: Boolean(row.competitor2),
  }));
}

function ensureComparisonFeatures(
  rows: ComparisonFeature[],
): ComparisonFeature[] {
  if (rows.length === 0) return DEFAULT_COMPARISON_FEATURES;
  return rows;
}

export const DEFAULT_REPORT_DATA: ReportData = {
  reportTitle: "Cut & Fill Pre-Analysis Report",
  highwayNumber: "ทล.4010",
  routeName: "บ้านนา – บ้านเขา",
  districtOrArea: "อ.เมือง จ.นครนายก",
  contractorName: "บริษัท รับเหมาก่อสร้าง จำกัด",
  ownerName: "กรมทางหลวง",
  workType: "งานตัดดินถมดิน",
  startKm: "0+000",
  endKm: "12+500",
  kilometerRange: "กม.0+000 - กม.12+500",
  totalDistanceKm: 12.5,
  reportDate: new Date().toISOString().split("T")[0],

  totalProjectValue: 850000000,
  earthworkValue: 163500000,
  mainEarthworkName: "Earth Excavation",
  mainEarthworkValue: 45800000,
  nilaPricePerKm: 85000,
  competitor1PricePerKm: 120000,
  competitor2PricePerKm: 105000,

  earthworkRows: DEFAULT_EARTHWORK_ROWS,
  earthworkColorMode: "auto",

  coverImageUrl: "",

  observationTitle1: "Earth Embankment มีสัดส่วนสูงสุดของงาน Earthwork",
  observationBody1:
    "รายการนี้คิดเป็นสัดส่วนสูงของมูลค่างานดินทั้งหมด หากปริมาณหรือราคาคลาดเคลื่อน จะส่งผลกระทบต่อโครงการอย่างมาก",
  observationTitle2: "ความเสี่ยงด้านต้นทุนกระจุกตัวอยู่ใน 3 รายการหลัก",
  observationBody2:
    "3 รายการสูงสุดคิดเป็นสัดส่วนสูงของมูลค่างานดินทั้งหมด แสดงให้เห็นว่าต้นทุนกระจุกตัวในงานหลักไม่กี่รายการ",

  earthworkObservations: DEFAULT_EARTHWORK_OBSERVATIONS,

  riskCards: DEFAULT_RISK_CARDS,
  includedDeliverables: DEFAULT_INCLUDED_DELIVERABLES,
  optionalAddOns: DEFAULT_OPTIONAL_ADDONS,
  comparisonFeatures: DEFAULT_COMPARISON_FEATURES,
};

function normalizeEarthworkRows(rows?: EarthworkRow[]): EarthworkRow[] {
  if (!rows || rows.length === 0) return [];
  return rows.map((row, index) => ({
    id: ensureStableId(row.id, "ew", index),
    boQ: row.boQ ?? "",
    itemName: row.itemName ?? "",
    valueBaht: Number.isFinite(row.valueBaht) ? row.valueBaht : 0,
    color: row.color ?? "",
  }));
}

function buildKilometerRangeFromLegacy(
  startKm?: string,
  endKm?: string,
): string {
  if (!startKm && !endKm) return "";
  const start = (startKm || "—").replace(/^กม\.?\s*/i, "");
  const end = (endKm || "—").replace(/^กม\.?\s*/i, "");
  return `กม.${start} - กม.${end}`;
}

export function getMainEarthworkFromRows(rows: EarthworkRow[]): {
  name: string;
  value: number;
} {
  if (!rows.length) {
    return { name: "—", value: 0 };
  }

  const dominant = rows.reduce((best, row) =>
    row.valueBaht > best.valueBaht ? row : best,
  );

  return {
    name: dominant.itemName?.trim() || "—",
    value: Number.isFinite(dominant.valueBaht) ? dominant.valueBaht : 0,
  };
}

export function enrichReportData(data: ReportData): ReportData {
  const main = getMainEarthworkFromRows(data.earthworkRows);
  const earthworkObservations = ensureEarthworkObservations(
    data.earthworkObservations,
  );
  const comparisonFeatures = ensureComparisonFeatures(
    normalizeComparisonFeatures(data.comparisonFeatures),
  );

  return {
    ...data,
    mainEarthworkName: main.name,
    mainEarthworkValue: main.value,
    earthworkObservations,
    comparisonFeatures,
    ...syncLegacyObservationFields(earthworkObservations),
    riskCards: ensureRiskCards(
      data.riskCards.map((card) => ({
        ...card,
        impactHighlight: card.impactHighlight || card.impact || "",
        impact: card.impactHighlight || card.impact || "",
      })),
    ),
  };
}

export function mergeReportData(stored: Partial<ReportData>): ReportData {
  const kilometerRange =
    stored.kilometerRange?.trim() ||
    buildKilometerRangeFromLegacy(stored.startKm, stored.endKm) ||
    DEFAULT_REPORT_DATA.kilometerRange;

  const earthworkObservations = ensureEarthworkObservations(
    mergeEarthworkObservations(stored),
  );

  const merged: ReportData = {
    ...DEFAULT_REPORT_DATA,
    ...stored,
    kilometerRange,
    earthworkColorMode: stored.earthworkColorMode ?? "auto",
    earthworkRows: normalizeEarthworkRows(
      stored.earthworkRows ?? DEFAULT_EARTHWORK_ROWS,
    ),
    earthworkObservations,
    ...syncLegacyObservationFields(earthworkObservations),
    riskCards: ensureRiskCards(mergeRiskCards(stored.riskCards)),
    includedDeliverables: mergeDeliverableItems(
      stored.includedDeliverables,
      DEFAULT_INCLUDED_DELIVERABLES,
    ),
    optionalAddOns: mergeDeliverableItems(
      stored.optionalAddOns,
      DEFAULT_OPTIONAL_ADDONS,
    ),
    comparisonFeatures: ensureComparisonFeatures(
      normalizeComparisonFeatures(stored.comparisonFeatures),
    ),
    coverImageUrl: stored.coverImageUrl ?? "",
  };

  return enrichReportData(merged);
}
