export interface EarthworkRow {
  boQ: string;
  itemName: string;
  valueBaht: number;
}

export interface RiskCardData {
  title: string;
  problem: string;
  solution: string;
  impact: string;
}

export interface DeliverableItem {
  title: string;
  subtitle: string;
  description: string;
  previewImageUrl: string;
}

export interface ReportData {
  reportTitle: string;
  highwayNumber: string;
  routeName: string;
  districtOrArea: string;
  contractorName: string;
  ownerName: string;
  workType: string;
  startKm: string;
  endKm: string;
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

  coverImageUrl: string;

  observationTitle1: string;
  observationBody1: string;
  observationTitle2: string;
  observationBody2: string;

  riskCards: RiskCardData[];

  includedDeliverables: DeliverableItem[];
  optionalAddOns: DeliverableItem[];
}

export const STORAGE_KEY = "nila-report-data";

export const DEFAULT_EARTHWORK_ROWS: EarthworkRow[] = [
  { boQ: "01", itemName: "Clearing and Grubbing", valueBaht: 12500000 },
  { boQ: "02", itemName: "Earth Excavation", valueBaht: 45800000 },
  { boQ: "03", itemName: "Unsuitable Material Excavation", valueBaht: 8200000 },
  { boQ: "04", itemName: "Soft Material Excavation", valueBaht: 15600000 },
  { boQ: "05", itemName: "Earth Embankment", valueBaht: 38900000 },
  { boQ: "06", itemName: "Earth Embankment from Excavation", valueBaht: 22100000 },
  { boQ: "07", itemName: "Earth Fill in Median & Island", valueBaht: 9800000 },
  { boQ: "08", itemName: "Earth Fill in Under Sidewalk", valueBaht: 6400000 },
  { boQ: "09", itemName: "Porous Backfill", valueBaht: 4200000 },
];

export const DEFAULT_RISK_CARDS: RiskCardData[] = [
  {
    title: "Ground Survey แบบดั้งเดิมใช้คนเดินเก็บใช้เวลานาน",
    problem:
      "การสำรวจพื้นที่แบบเดิมใช้เวลาหลายสัปดาห์\nหากส่งงานล่าช้า อาจกระทบการเบิกจ่ายและกำหนดการก่อสร้าง",
    solution:
      "ใช้โดรนสำรวจลดระยะเวลาจากเดือนเหลือไม่กี่วัน ได้ข้อมูลครบถ้วนและแม่นยำกว่า",
    impact: "7–14 วัน",
  },
  {
    title: "ปริมาณดินใน BOQ อาจไม่สอดคล้องกับภูมิประเทศจริง",
    problem:
      "BOQ ออกแบบจากแบบ อาจไม่ตรงกับสภาพพื้นที่จริง\nภูมิประเทศเปลี่ยนแปลงจากแบบเดิม ทำให้ปริมาณดินคลาดเคลื่อน",
    solution:
      "NILA ใช้โดรนสำรวจ As-Built ก่อนเริ่มงาน ได้ข้อมูล Cut & Fill ที่แม่นยำ",
    impact: "ทราบจุดตัด-ถมที่ดีที่สุด",
  },
  {
    title: "การสำรวจที่อาจครอบคลุมพื้นที่ไม่ครบ",
    problem:
      "สำรวจพื้นที่ด้วยคน เข้าถึงได้เฉพาะจุดที่เข้าได้\nขาดข้อมูล Cross-Section ทำให้คำนวณปริมาณไม่แม่นยำ",
    solution:
      "โดรนครอบคลุมทั้งโครงการ ได้ Cross-Section ทุก 25 เมตรตลอดเส้นทาง",
    impact: "100%",
  },
];

export const DEFAULT_INCLUDED_DELIVERABLES: DeliverableItem[] = [
  {
    title: "Report Cut and Fill Volume",
    subtitle: "รายงานปริมาณดินตัด-ถม",
    description:
      "รายงานปริมาณดินตัด-ถม พร้อมตารางสรุปและกราฟแสดงผล",
    previewImageUrl: "",
  },
  {
    title: "Report GCP/CP",
    subtitle: "รายงานจุดควบคุมพื้นที่",
    description:
      "รายงานจุดควบคุมพื้นที่ (GCP/CP) พร้อมภาพถ่ายและพิกัด",
    previewImageUrl: "",
  },
  {
    title: "CAD File",
    subtitle: "ไฟล์ CAD",
    description: "ไฟล์ CAD พร้อม Cross-Section และปริมาณดินตัด-ถม",
    previewImageUrl: "",
  },
];

export const DEFAULT_OPTIONAL_ADDONS: DeliverableItem[] = [
  {
    title: "Contour",
    subtitle: "แผนที่เส้นชั้นความสูง",
    description: "แผนที่เส้นชั้นความสูง",
    previewImageUrl: "",
  },
  {
    title: "Orthomosaic Map",
    subtitle: "แผนที่ภาพถ่ายต่อเนื่อง",
    description: "แผนที่ภาพถ่ายต่อเนื่อง",
    previewImageUrl: "",
  },
  {
    title: "Video",
    subtitle: "วิดีโอบินทางโดรน",
    description: "วิดีโอบินทางโดรน",
    previewImageUrl: "",
  },
  {
    title: "DSM / DTM",
    subtitle: "โมเดลพื้นผิวดิจิทัล",
    description: "โมเดลพื้นผิวดิจิทัล",
    previewImageUrl: "",
  },
  {
    title: "Point Cloud",
    subtitle: "ข้อมูล Point Cloud 3D",
    description: "ข้อมูล Point Cloud 3D",
    previewImageUrl: "",
  },
  {
    title: "DEM",
    subtitle: "โมเดลความสูงดิจิทัล",
    description: "โมเดลความสูงดิจิทัล",
    previewImageUrl: "",
  },
];

function mergeArray<T>(stored: T[] | undefined, defaults: T[]): T[] {
  if (!stored || stored.length !== defaults.length) return defaults;
  return stored.map((item, i) => ({ ...defaults[i], ...item }));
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

  coverImageUrl: "",

  observationTitle1: "Earth Embankment มีสัดส่วนสูงสุดของงาน Earthwork",
  observationBody1:
    "รายการนี้คิดเป็นสัดส่วนสูงของมูลค่างานดินทั้งหมด หากปริมาณหรือราคาคลาดเคลื่อน จะส่งผลกระทบต่อโครงการอย่างมาก",
  observationTitle2: "ความเสี่ยงด้านต้นทุนกระจุกตัวอยู่ใน 3 รายการหลัก",
  observationBody2:
    "3 รายการสูงสุดคิดเป็นสัดส่วนสูงของมูลค่างานดินทั้งหมด แสดงให้เห็นว่าต้นทุนกระจุกตัวในงานหลักไม่กี่รายการ",

  riskCards: DEFAULT_RISK_CARDS,
  includedDeliverables: DEFAULT_INCLUDED_DELIVERABLES,
  optionalAddOns: DEFAULT_OPTIONAL_ADDONS,
};

export function mergeReportData(stored: Partial<ReportData>): ReportData {
  return {
    ...DEFAULT_REPORT_DATA,
    ...stored,
    earthworkRows: stored.earthworkRows ?? DEFAULT_EARTHWORK_ROWS,
    riskCards: mergeArray(stored.riskCards, DEFAULT_RISK_CARDS),
    includedDeliverables: mergeArray(
      stored.includedDeliverables,
      DEFAULT_INCLUDED_DELIVERABLES,
    ),
    optionalAddOns: mergeArray(stored.optionalAddOns, DEFAULT_OPTIONAL_ADDONS),
    coverImageUrl: stored.coverImageUrl ?? "",
  };
}

export function loadReportData(): ReportData {
  if (typeof window === "undefined") return DEFAULT_REPORT_DATA;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return DEFAULT_REPORT_DATA;
    return mergeReportData(JSON.parse(stored));
  } catch {
    return DEFAULT_REPORT_DATA;
  }
}

export function saveReportData(data: ReportData): boolean {
  if (typeof window === "undefined") return false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
