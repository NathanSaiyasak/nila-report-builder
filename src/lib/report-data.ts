export interface EarthworkRow {
  boQ: string;
  itemName: string;
  valueBaht: number;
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
};

export function loadReportData(): ReportData {
  if (typeof window === "undefined") return DEFAULT_REPORT_DATA;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return DEFAULT_REPORT_DATA;
    return { ...DEFAULT_REPORT_DATA, ...JSON.parse(stored) };
  } catch {
    return DEFAULT_REPORT_DATA;
  }
}

export function saveReportData(data: ReportData): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
