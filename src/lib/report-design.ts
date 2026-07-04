import type { ReportData } from "./report-data";

export const SLIDE_WIDTH = 1920;
export const SLIDE_HEIGHT = 1080;

export function buildReportSubtitle(data: ReportData): string {
  return `${data.highwayNumber} • ${data.routeName} • ${data.contractorName}`;
}

export const COMPARISON_FEATURES = [
  { name: "LiDAR 3D Aerial Map (Point Cloud)", nila: true, c1: true, c2: true },
  { name: "Orthophoto (Format TIFF)", nila: true, c1: true, c2: true },
  { name: "Digital Elevation Model (DEM)", nila: true, c1: true, c2: true },
  { name: "รายงานการสำรวจ (Survey Report)", nila: true, c1: true, c2: false },
  { name: "Cross-Section ทุก 25 เมตร", nila: true, c1: false, c2: true },
  { name: "Raw Data ภาคสนามทั้งหมด", nila: true, c1: true, c2: false },
  { name: "ภาพถ่ายและพิกัดรังวัดจากโดรน", nila: true, c1: true, c2: true },
  { name: "รายงานปริมาณดินตัด-ดินถม", nila: true, c1: false, c2: false },
  { name: "Contour Line C20", nila: true, c1: false, c2: true },
  { name: "ไฟล์ CAD พร้อมปริมาณดินตัด-ดินถม", nila: true, c1: false, c2: false },
] as const;
