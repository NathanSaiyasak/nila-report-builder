import type {
  FullCutFillFacts,
  FullCutFillReportData,
  FullCutFillSection,
  FullCutFillSignatureRow,
  FullCutFillSourceDataset,
  FullCutFillStationPoint,
  FullCutFillSurveySegment,
  FullCutFillVolumeMethodResult,
} from "./types";

/** Canonical key for the synthetic orphan-holding section. */
export const UNASSIGNED_SECTION_KEY = "unassigned";

/**
 * Stable ID helper for Full Cut & Fill entities.
 * Kept separate so duplication can later allocate fresh IDs.
 */
export function createFullCutFillId(prefix: string): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Allocate a unique ID: keep preferred when valid and unused, otherwise generate.
 * Always registers the returned id in `seenIds`.
 */
export function allocateFullCutFillId(
  prefix: string,
  seenIds: Set<string>,
  preferred?: string,
): string {
  const trimmed = typeof preferred === "string" ? preferred.trim() : "";
  if (trimmed && !seenIds.has(trimmed)) {
    seenIds.add(trimmed);
    return trimmed;
  }

  let id = createFullCutFillId(prefix);
  while (seenIds.has(id)) {
    id = createFullCutFillId(prefix);
  }
  seenIds.add(id);
  return id;
}

export function createEmptyVolumeMethodResult(): FullCutFillVolumeMethodResult {
  return {
    cutM3: null,
    fillM3: null,
    netM3: null,
    netClassification: "unspecified",
  };
}

export function createSuggestedSourceDatasets(): FullCutFillSourceDataset[] {
  const suggestions: Array<
    Pick<FullCutFillSourceDataset, "category" | "label" | "format">
  > = [
    { category: "cad", label: "แบบแนวโครงการ / CAD", format: ".dwg" },
    {
      category: "station_data",
      label: "ตารางข้อมูลปริมาณตาม Station",
      format: ".csv",
    },
    {
      category: "orthomosaic",
      label: "ภาพถ่ายทางอากาศ Orthomosaic",
      format: ".tif",
    },
    {
      category: "elevation_surface",
      label: "พื้นผิว DTM / DSM / DEM",
      format: ".tif",
    },
    {
      category: "point_cloud",
      label: "Point Cloud",
      format: ".las / .laz",
    },
    {
      category: "contour",
      label: "เส้นชั้นความสูง",
      format: ".shp / .dwg",
    },
    { category: "gcp", label: "จุดควบคุมภาคพื้นดิน GCP", format: ".csv" },
    {
      category: "gnss_report",
      label: "รายงาน GNSS / Base Station",
      format: ".pdf",
    },
    {
      category: "qa_report",
      label: "รายงานตรวจสอบคุณภาพ / Pix4D",
      format: ".pdf",
    },
    { category: "boq", label: "บัญชีปริมาณงาน BOQ", format: ".xlsx / .pdf" },
    { category: "media", label: "ภาพนิ่ง / วิดีโอสำรวจ", format: ".jpg / .mp4" },
  ];

  return suggestions.map((suggestion) => ({
    id: createFullCutFillId("src"),
    ...suggestion,
    fileName: "",
    status: "expected",
    note: "",
  }));
}

export function createEmptySurveySegment(
  index = 0,
): FullCutFillSurveySegment {
  return {
    id: createFullCutFillId("seg"),
    label: `ช่วงสำรวจ ${index + 1}`,
    startStation: "",
    endStation: "",
    distanceKm: null,
    startLatitude: null,
    startLongitude: null,
    endLatitude: null,
    endLongitude: null,
    stationSeries: [],
  };
}

export function createEmptyStationPoint(): FullCutFillStationPoint {
  return {
    id: createFullCutFillId("stp"),
    station: "",
    intervalCutM3: null,
    intervalFillM3: null,
    cumCutM3: null,
    cumFillM3: null,
    intervalVolumeM3: null,
    cumNetM3: null,
  };
}

export function createEmptySignatureRow(): FullCutFillSignatureRow {
  return {
    id: createFullCutFillId("sig"),
    groupLabel: "",
    name: "",
    role: "",
    signature: "",
    date: "",
  };
}

/** Synthetic section used only when orphan components exist. */
export function createUnassignedSection(
  seenIds: Set<string>,
  order: number,
): FullCutFillSection {
  return {
    id: allocateFullCutFillId("sec", seenIds),
    key: UNASSIGNED_SECTION_KEY,
    numberLabel: "",
    title: "Unassigned",
    subtitle: "",
    intro: "",
    visible: true,
    order,
  };
}

export function createEmptyFacts(): FullCutFillFacts {
  return {
    project: {
      reportTitle: "",
      coverImageUrl: "",
      coverImageStoragePath: "",
      projectName: "",
      clientName: "",
      highwayNumber: "",
      routeName: "",
      province: "",
      totalDistanceKm: null,
      surveyDate: "",
      surveyDateRange: "",
      preparedBy: "",
      flightRestriction: "",
      projectNotes: "",
    },
    sourceDatasets: [],
    surveySetup: {
      existingSurface: "Existing Ground / Digital Terrain Model (DTM)",
      designSurface: "Datum / Design Surface",
      processingSoftware: "Autodesk Civil 3D",
      coordinateReferenceSystem: "",
      verticalDatum: "",
      crossSectionIntervalM: 25,
      volumeUnit: "ลูกบาศก์เมตร (ลบ.ม.)",
      referenceVolumeMethod: "ผลการคำนวณแบบ Average End Area",
      materialType: "ดินจากการขุดตัดภายในแนวโครงการ (กรณีใช้ดินได้ทั้งหมด)",
      truckType: "รถบรรทุก 10 ล้อ",
      truckCapacity: "ประมาณ 15 ลบ.ม./เที่ยว",
      truckEfficiency: "90% ของความจุตามพิกัด",
      calculationTruckVolume: "ประมาณ 14 ลบ.ม./เที่ยว",
    },
    surveySegments: [],
    stationCalculationMethod: "average_end_area",
    volumes: {
      averageEndArea: createEmptyVolumeMethodResult(),
      surfaceToSurface: createEmptyVolumeMethodResult(),
    },
    boqComparison: {
      cut: {
        lidarCutM3: null,
        boqCutM3: null,
        differenceM3: null,
      },
      fill: {
        boqFillM3: null,
        lidarFillM3: null,
        differenceM3: null,
      },
    },
    quality: {
      rmseZM: null,
      accuracyClass: "",
      standardReference: "",
      checkpointCount: null,
      status: "not_checked",
    },
  };
}

/** Fresh default Full Cut & Fill payload (no shared mutable singleton). */
export function createDefaultFullCutFillData(): FullCutFillReportData {
  const sectionDefinitions = [
    ["summary", "01", "บทสรุปผลการสำรวจและข้อค้นพบสำคัญ"],
    ["calculation", "02", "ผลการคำนวณปริมาณดินตัดและดินถม"],
    ["station-analysis", "03", "การวิเคราะห์ปริมาณดินตามแนวสถานี"],
    ["transport", "04", "แผนการขนย้ายดิน"],
    ["recommendations", "05", "ข้อเสนอแนะและแนวทางดำเนินงาน"],
    ["deliverables", "06", "รายการส่งมอบ"],
    ["approval", "07", "การตรวจสอบและอนุมัติ"],
  ] as const;
  const sections = sectionDefinitions.map(([key, numberLabel, title], order) => ({
    id: createFullCutFillId("sec"),
    key,
    numberLabel,
    title,
    subtitle: "",
    intro: "",
    visible: true,
    order,
  }));
  const componentBase = (sectionId: string, order: number) => ({
    id: createFullCutFillId("cmp"),
    sectionId,
    order,
    width: "full" as const,
    visible: true,
    origin: "template" as const,
    reviewStatus: "draft" as const,
  });
  const heading = (
    sectionIndex: number,
    order: number,
    text: string,
    level: 1 | 2 | 3 = 2,
  ) =>
    ({
      ...componentBase(sections[sectionIndex].id, order),
      type: "heading",
      content: { text, level, fontWeight: "bold" },
    }) satisfies FullCutFillReportData["components"][number];
  const narrative = (sectionIndex: number, order: number) =>
    ({
      ...componentBase(sections[sectionIndex].id, order),
      type: "narrative",
      content: { body: "" },
    }) satisfies FullCutFillReportData["components"][number];
  const recommendation = (
    sectionIndex: number,
    order: number,
    title = "",
  ) =>
    ({
      ...componentBase(sections[sectionIndex].id, order),
      type: "recommendation",
      content: { title, body: "" },
    }) satisfies FullCutFillReportData["components"][number];
  const dataTable = (
    sectionIndex: number,
    order: number,
    content: Extract<
      FullCutFillReportData["components"][number],
      { type: "data_table" }
    >["content"],
  ) =>
    ({
      ...componentBase(sections[sectionIndex].id, order),
      type: "data_table",
      content,
    }) satisfies FullCutFillReportData["components"][number];
  const segmentPlaceholderId = (index: number) => `__segment_${index}__`;
  const stationTable = (order: number, segmentIndex: number) =>
    ({
      ...componentBase(sections[2].id, order),
      type: "station_table",
      content: { segmentId: segmentPlaceholderId(segmentIndex) },
    }) satisfies FullCutFillReportData["components"][number];
  const stationChart = (order: number, segmentIndex: number) =>
    ({
      ...componentBase(sections[2].id, order),
      type: "interval_volume_chart",
      content: { segmentId: segmentPlaceholderId(segmentIndex) },
    }) satisfies FullCutFillReportData["components"][number];
  const stationTimeline = (order: number, segmentIndex: number) =>
    ({
      ...componentBase(sections[2].id, order),
      type: "segmented_timeline",
      content: {
        segmentId: segmentPlaceholderId(segmentIndex),
        segments: [],
        deriveFromFacts: true,
      },
    }) satisfies FullCutFillReportData["components"][number];
  const imagePlaceholder = (
    sectionIndex: number,
    order: number,
    caption = "",
    frameHeightPx = 192,
    slots = 2,
  ) =>
    ({
      ...componentBase(sections[sectionIndex].id, order),
      type: "image_pair",
      content: {
        images: Array.from({ length: slots }, () => ({
          assetId: "",
          storagePath: "",
          url: "",
          alt: "",
          caption: "",
          figureLabel: "",
          credit: "",
          displayMode: "contain" as const,
          captionPlacement: "bottom" as const,
          frameHeightMm: null,
        })),
        widths: Array.from({ length: slots }, () => 100 / slots),
        frameHeightPx,
        pairCaption: caption,
      },
    }) satisfies FullCutFillReportData["components"][number];
  const deliverable = (
    order: number,
    title: string,
    description: string,
  ) =>
    ({
      ...componentBase(sections[5].id, order),
      type: "deliverable_item",
      content: {
        title,
        description,
        linkLabel: "",
        linkUrl: "",
        thumbnailUrl: "",
      },
    }) satisfies FullCutFillReportData["components"][number];
  const components: FullCutFillReportData["components"] = [
    {
      ...componentBase(sections[0].id, 0),
      factBinding: {
        presetId: "project.project_overview",
        mode: "linked",
        overrides: {},
      },
      type: "project_summary",
      content: {
        heading: "1.1 ภาพรวมโครงการและขอบเขตการสำรวจ",
        variant: "project_overview",
        figures: [],
      },
    },
    heading(0, 1, "1.2 สรุปผลการวิเคราะห์ดินตัด - ดินถม"),
    {
      ...componentBase(sections[0].id, 2),
      factBinding: {
        presetId: "volume.average_end_area.all",
        mode: "linked",
        overrides: {},
      },
      type: "volume_summary",
      content: { methods: "average_end_area", metric: "all" },
    },
    {
      ...componentBase(sections[0].id, 3),
      factBinding: { presetId: "boq.both", mode: "linked", overrides: {} },
      type: "boq_summary",
      content: { view: "both" },
    },
    dataTable(0, 4, {
      title: "",
      columns: [
        "รายการ",
        "Surface to Surface (ลบ.ม.)",
        "Average End Area (ลบ.ม.)",
        "ผลต่าง (ลบ.ม.)",
        "ผลต่าง (%)",
      ],
      rows: [],
      totalsRow: ["", "", "", "", ""],
      showTotals: false,
      sortable: true,
      style: "method_comparison",
    }),
    heading(0, 5, "1.3 ข้อค้นพบสำคัญจากการสำรวจ"),
    { ...componentBase(sections[0].id, 6), type: "finding", content: { title: "", body: "" } },
    { ...componentBase(sections[0].id, 7), type: "finding", content: { title: "", body: "" } },
    { ...componentBase(sections[0].id, 8), type: "finding", content: { title: "", body: "" } },
    heading(0, 9, "1.4 แนวทางการวางแผนและบริหารงานดิน"),
    { ...componentBase(sections[0].id, 10), type: "earthwork_movement_flow", content: { cutTitle: "แหล่งดินตัด", cutDescription: "", movementTitle: "การเคลื่อนย้ายภายในโครงการ", movementDescription: "", fillTitle: "พื้นที่รับดินถม", fillDescription: "" } },
    recommendation(0, 11),
    heading(1, 0, "2.1 ข้อมูลและหลักเกณฑ์ที่ใช้ในการคำนวณ"),
    dataTable(1, 1, {
      title: "ข้อมูลการสำรวจและการคำนวณ",
      columns: ["รายการ", "รายละเอียด"],
      rows: [],
      totalsRow: ["", ""],
      showTotals: false,
      sortable: false,
      style: "calculation_methodology",
      methodologyVariant: "setup",
    }),
    heading(1, 2, "2.2 ผลการคำนวณแบบ Surface to Surface"),
    {
      ...componentBase(sections[1].id, 3),
      factBinding: {
        presetId: "volume.surface_to_surface.all",
        mode: "linked",
        overrides: {},
      },
      type: "volume_summary",
      content: { methods: "surface_to_surface", metric: "all" },
    },
    dataTable(1, 4, {
      title: "",
      columns: [
        "ช่วงโครงการ",
        "Surface 1",
        "Surface 2",
        "พื้นที่ 2D\n(ตร.ม.)",
        "ดินตัด\n(ลบ.ม.)",
        "ดินถม\n(ลบ.ม.)",
        "ดินสุทธิ",
      ],
      rows: [],
      totalsRow: ["รวม", "", "", "", "", "", ""],
      showTotals: true,
      sortable: false,
      style: "segment_volume",
    }),
    narrative(1, 5),
    heading(1, 6, "2.3 ผลการคำนวณแบบ Average End Area"),
    {
      ...componentBase(sections[1].id, 7),
      factBinding: {
        presetId: "volume.average_end_area.all",
        mode: "linked",
        overrides: {},
      },
      type: "volume_summary",
      content: { methods: "average_end_area", metric: "all" },
    },
    dataTable(1, 8, {
      title: "",
      columns: [
        "ช่วงโครงการ",
        "ดินตัด\n(ลบ.ม.)",
        "ดินถม\n(ลบ.ม.)",
        "ดินสุทธิ\n(ลบ.ม.)",
      ],
      rows: [],
      totalsRow: ["สรุปปริมาตร", "", "", ""],
      showTotals: true,
      sortable: false,
      style: "segment_volume",
    }),
    narrative(1, 9),
    heading(1, 10, "2.4 การเปรียบเทียบผลระหว่างวิธีคำนวณ"),
    dataTable(1, 11, {
      title: "",
      columns: [
        "รายการ",
        "Surface to Surface (ลบ.ม.)",
        "Average End Area (ลบ.ม.)",
        "ผลต่าง (ลบ.ม.)",
        "ผลต่าง (%)",
      ],
      rows: [],
      totalsRow: ["", "", "", "", ""],
      showTotals: false,
      sortable: true,
      style: "method_comparison",
    }),
    narrative(1, 12),
    heading(1, 13, "2.5 ภาพถ่ายทางอากาศของโครงการ"),
    imagePlaceholder(1, 14, "", 220),
    heading(2, 0, "3.1 ภาพรวมการกระจายพื้นที่ดินตัดและดินถม"),
    { ...componentBase(sections[2].id, 1), type: "mass_balance_summary", content: { segmentId: segmentPlaceholderId(0), heading: "สรุปการกระจายงานดิน", subheading: "", cutLabel: "Total cut volume", fillLabel: "Total fill volume", netLabel: "Net volume" } },
    { ...componentBase(sections[2].id, 2), type: "mass_balance_summary", content: { segmentId: segmentPlaceholderId(1), heading: "สรุปการกระจายงานดิน", subheading: "", cutLabel: "Total cut volume", fillLabel: "Total fill volume", netLabel: "Net volume" } },
    heading(2, 3, "3.2 การวิเคราะห์ปริมาณงานดินและการเคลื่อนย้ายรายช่วง"),
    heading(2, 4, "3.2.1 ปริมาณดินตัด - ดินถมแยกตามกิโลเมตร ช่วงที่ 1", 3),
    stationTable(5, 0),
    heading(2, 6, "3.2.2 กราฟการเคลื่อนย้ายมวลดิน โดย Mass Haul Diagram ช่วงที่ 1", 3),
    stationChart(7, 0),
    stationTimeline(8, 0),
    heading(2, 9, "3.2.3 ปริมาณดินตัด - ดินถมแยกตามกิโลเมตร ช่วงที่ 2", 3),
    stationTable(10, 1),
    heading(2, 11, "3.2.4 กราฟการเคลื่อนย้ายมวลดิน โดย Mass Haul Diagram ช่วงที่ 2", 3),
    stationChart(12, 1),
    stationTimeline(13, 1),
    heading(2, 14, "3.2.5 สรุปการวิเคราะห์ปริมาณงานดินและการเคลื่อนย้ายรายช่วง", 3),
    { ...componentBase(sections[2].id, 15), type: "haul_plan_table", content: { segmentId: "", rowCount: 3 } },
    { ...componentBase(sections[2].id, 16), type: "earthwork_balance_overview", content: { title: "ภาพรวมเชิงพื้นที่", body: "", cutLabel: "แหล่งดินตัดทั้งหมด", fillLabel: "ความต้องการดินถมทั้งหมด", netLabel: "ปริมาณดินส่วนเกินโดยประมาณ" } },
    heading(2, 17, "3.3 ช่วงสถานีที่มีปริมาณงานดินสูง"),
    { ...componentBase(sections[2].id, 18), type: "ranked_interval_list", content: { metric: "cut" } },
    { ...componentBase(sections[2].id, 19), type: "ranked_interval_list", content: { metric: "fill" } },
    heading(3, 0, "4.1 ภาพรวมแนวคิดการเคลื่อนย้ายมวลดิน"),
    { ...componentBase(sections[3].id, 1), type: "earthwork_movement_flow", content: { cutTitle: "แหล่งดินตัด", cutDescription: "", movementTitle: "การเคลื่อนย้ายภายในโครงการ", movementDescription: "", fillTitle: "พื้นที่รับดินถม", fillDescription: "" } },
    { ...componentBase(sections[3].id, 2), type: "earthwork_balance_overview", content: { title: "ภาพรวมสมดุลมวลดิน", body: "", cutLabel: "แหล่งดินตัดทั้งหมด", fillLabel: "ความต้องการดินถมทั้งหมด", netLabel: "ปริมาณดินส่วนเกินโดยประมาณ" } },
    heading(3, 3, "4.2 สมมติฐานและข้อมูลที่ใช้ในการวิเคราะห์"),
    dataTable(3, 4, {
      title: "",
      columns: ["รายการ", "รายละเอียด"],
      rows: [],
      totalsRow: ["", ""],
      showTotals: false,
      sortable: false,
      style: "calculation_methodology",
      methodologyVariant: "reference_volume",
    }),
    { ...componentBase(sections[3].id, 5), type: "truck_type_comparison", content: { volumeMethod: "average_end_area" } },
    heading(3, 6, "4.3 แนวทางการวางแผนและบริหารงานดิน"),
    { ...componentBase(sections[3].id, 7), type: "truck_trip_table", content: { truckType: "", capacityM3: null, volumeMethod: "average_end_area" } },
    recommendation(3, 8),
    heading(4, 0, "5.1 ภาพรวมกระบวนการควบคุมคุณภาพงานสำรวจ"),
    { ...componentBase(sections[4].id, 1), type: "process_flow", content: { title: "", nodes: [] } },
    heading(4, 2, "5.2 การจัดชั้นความถูกต้องตามมาตรฐาน"),
    dataTable(4, 3, {
      title: "สรุปคุณภาพและความถูกต้อง",
      columns: ["รายการตรวจสอบ", "ผลลัพธ์"],
      rows: [],
      totalsRow: ["", ""],
      showTotals: false,
      sortable: false,
      style: "accuracy_badge_summary",
    }),
    recommendation(4, 4),
    deliverable(0, "6.1 รายงานคำนวณปริมาตร ดินตัด-ดินถม (.pdf)", ""),
    imagePlaceholder(5, 1, "", 210),
    deliverable(2, "6.2 CAD (.dwg)", ""),
    imagePlaceholder(5, 3, "", 190),
    deliverable(4, "6.3 วีดีโอ (.mp4)", ""),
    imagePlaceholder(5, 5, "", 190),
    deliverable(6, "6.4 Orthomosaic ภาพถ่ายทางอากาศความละเอียดสูง (.TIF)", ""),
    imagePlaceholder(5, 7, "", 190),
    deliverable(8, "6.5 Digital Surface Model [DSM], Digital Elevation Model [DEM] (.TIF)", ""),
    imagePlaceholder(5, 9, "", 190),
    deliverable(10, "6.6 Point Cloud (LAS/LAZ)", ""),
    imagePlaceholder(5, 11, "", 190),
    deliverable(12, "6.7 Contour Line แผนที่เส้นชันความสูง (.shp, .dwg)", ""),
    imagePlaceholder(5, 13, "", 190),
    deliverable(14, "6.8 รายงานสถานีฐาน GNSS / Base Station Report (.pdf)", ""),
    imagePlaceholder(5, 15, "", 190),
    deliverable(16, "6.9 ชุดข้อมูลจุดควบคุมภาคพื้นดิน / GCP (.csv)", ""),
    imagePlaceholder(5, 17, "", 190),
    { ...componentBase(sections[5].id, 18), type: "attachment_link_row", content: { label: "ลิงก์เอกสารประกอบ", linkLabel: "", linkUrl: "" } },
    {
      ...componentBase(sections[6].id, 0),
      type: "signature_table",
      content: {
        rows: [
          { ...createEmptySignatureRow(), groupLabel: "รายชื่อผู้ตรวจสอบ / จัดทำโดย" },
          { ...createEmptySignatureRow(), groupLabel: "ตรวจทาน / อนุมัติโดย" },
          { ...createEmptySignatureRow(), groupLabel: "รับรองโดย" },
        ],
      },
    },
  ];
  return {
    schemaVersion: 1,
    facts: createEmptyFacts(),
    sections,
    components,
    document: {
      showHeader: true,
      showFooter: true,
      showPageNumbers: true,
    },
  };
}
