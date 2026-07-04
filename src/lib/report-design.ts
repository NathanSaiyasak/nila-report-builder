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

export const INCLUDED_DELIVERABLES = [
  {
    title: "Report Cut and Fill Volume",
    description:
      "รายงานปริมาณดินตัด-ถม พร้อมตารางสรุปและกราฟแสดงผล",
  },
  {
    title: "Report GCP/CP",
    description:
      "รายงานจุดควบคุมพื้นที่ (GCP/CP) พร้อมภาพถ่ายและพิกัด",
  },
  {
    title: "CAD File",
    description:
      "ไฟล์ CAD พร้อม Cross-Section และปริมาณดินตัด-ถม",
  },
] as const;

export const OPTIONAL_ADDONS = [
  { title: "Contour", description: "แผนที่เส้นชั้นความสูง" },
  { title: "Orthomosaic Map", description: "แผนที่ภาพถ่ายต่อเนื่อง" },
  { title: "Video", description: "วิดีโอบินทางโดรน" },
  { title: "DSM / DTM", description: "โมเดลพื้นผิวดิจิทัล" },
  { title: "Point Cloud", description: "ข้อมูล Point Cloud 3D" },
  { title: "DEM", description: "โมเดลความสูงดิจิทัล" },
] as const;
