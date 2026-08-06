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
    accentColor: "",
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
    stationCalculationMethod: "surface_to_surface",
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

/** Full guided Full Cut & Fill template used after user chooses report generation. */
export function createFullCutFillTemplateData(
  sourceData?: FullCutFillReportData,
): FullCutFillReportData {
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
    accentColor: "",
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
  const finding = (sectionIndex: number, order: number) =>
    ({
      ...componentBase(sections[sectionIndex].id, order),
      type: "finding",
      content: { title: "", body: "" },
    }) satisfies FullCutFillReportData["components"][number];
  const note = (sectionIndex: number, order: number) =>
    ({
      ...componentBase(sections[sectionIndex].id, order),
      type: "note",
      content: { title: "", body: "", bodyStartsOnNewLine: false },
    }) satisfies FullCutFillReportData["components"][number];
  type ProjectSummaryContent = Extract<
    FullCutFillReportData["components"][number],
    { type: "project_summary" }
  >["content"];
  const projectSummary = (
    sectionIndex: number,
    order: number,
    headingText: string,
    variant: ProjectSummaryContent["variant"],
  ) =>
    ({
      ...componentBase(sections[sectionIndex].id, order),
      factBinding: {
        presetId: `project.${variant}`,
        mode: "linked",
        overrides: {},
      },
      type: "project_summary",
      content: {
        heading: headingText,
        variant,
        figures: [],
      },
    }) satisfies FullCutFillReportData["components"][number];
  type VolumeSummaryContent = Extract<
    FullCutFillReportData["components"][number],
    { type: "volume_summary" }
  >["content"];
  const volumeSummary = (
    sectionIndex: number,
    order: number,
    methods: VolumeSummaryContent["methods"],
    metric: VolumeSummaryContent["metric"] = "all",
  ) =>
    ({
      ...componentBase(sections[sectionIndex].id, order),
      factBinding: {
        presetId: `volume.${methods}.${metric}`,
        mode: "linked",
        overrides: {},
      },
      type: "volume_summary",
      content: { methods, metric },
    }) satisfies FullCutFillReportData["components"][number];
  const dataTable = (
    sectionIndex: number,
    order: number,
    content: Extract<
      FullCutFillReportData["components"][number],
      { type: "data_table" }
    >["content"],
    presetId?: string,
  ) =>
    ({
      ...componentBase(sections[sectionIndex].id, order),
      ...(presetId
        ? { factBinding: { presetId, mode: "linked" as const, overrides: {} } }
        : {}),
      type: "data_table",
      content,
    }) satisfies FullCutFillReportData["components"][number];
  const segmentPlaceholderId = (index: number) => `__segment_${index}__`;
  const sourceSegments = sourceData?.facts.surveySegments ?? [];
  const segmentRefs =
    sourceSegments.length > 0
      ? sourceSegments.map((segment, index) => ({
          id: segment.id,
          label: segment.label.trim() || `ช่วงที่ ${index + 1}`,
          range:
            segment.startStation.trim() || segment.endStation.trim()
              ? `กม. ${segment.startStation.trim() || "—"} ถึง ${
                  segment.endStation.trim() || "—"
                }`
              : "กม. —",
        }))
      : [
          {
            id: segmentPlaceholderId(0),
            label: "ช่วงที่ 1",
            range: "กม. —",
          },
        ];
  const segmentReferenceId = (index: number) =>
    segmentRefs[index]?.id || segmentPlaceholderId(index);
  const stationTable = (order: number, segmentIndex: number) =>
    ({
      ...componentBase(sections[2].id, order),
      type: "station_table",
      content: { segmentId: segmentReferenceId(segmentIndex) },
    }) satisfies FullCutFillReportData["components"][number];
  const stationChart = (order: number, segmentIndex: number) =>
    ({
      ...componentBase(sections[2].id, order),
      type: "interval_volume_chart",
      content: { segmentId: segmentReferenceId(segmentIndex) },
    }) satisfies FullCutFillReportData["components"][number];
  const stationTimeline = (order: number, segmentIndex: number) =>
    ({
      ...componentBase(sections[2].id, order),
      type: "segmented_timeline",
      content: {
        segmentId: segmentReferenceId(segmentIndex),
        segments: [],
        deriveFromFacts: true,
      },
    }) satisfies FullCutFillReportData["components"][number];
  const segmentKpiCards = (order: number, segmentIndex: number) => {
    const segment = segmentRefs[segmentIndex];
    return {
      ...componentBase(sections[2].id, order),
      factBinding: {
        presetId: `kpi.earthwork_distribution.${segment.id}`,
        mode: "linked",
        overrides: {},
      },
      type: "stat_card_group",
      content: {
        heading: `สรุปการกระจายงานดิน — ${segment.label}`,
        subheading: segment.range,
        cards: [
          {
            id: createFullCutFillId("card"),
            label: "ดินตัด",
            value: "—",
            unit: "ช่วง",
            tag: "",
            tone: "cut" as const,
          },
          {
            id: createFullCutFillId("card"),
            label: "ดินถม",
            value: "—",
            unit: "ช่วง",
            tag: "",
            tone: "fill" as const,
          },
        ],
      },
    } satisfies FullCutFillReportData["components"][number];
  };
  const figure = (sectionIndex: number, order: number) =>
    ({
      ...componentBase(sections[sectionIndex].id, order),
      type: "figure",
      content: {
        assetId: "",
        storagePath: "",
        url: "",
        alt: "",
        caption: "",
        figureLabel: "",
        credit: "",
        displayMode: "contain",
        captionPlacement: "bottom",
        frameHeightMm: null,
      },
    }) satisfies FullCutFillReportData["components"][number];
  const pageBreak = (sectionIndex: number, order: number) =>
    ({
      ...componentBase(sections[sectionIndex].id, order),
      type: "page_break",
      content: { reason: "" },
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
  const surfaceSegmentTable = (sectionIndex: number, order: number) =>
    dataTable(sectionIndex, order, {
      title: "Detailed volume table",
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
    }, "table.segment_summary");
  const averageSegmentTable = (sectionIndex: number, order: number) =>
    dataTable(sectionIndex, order, {
      title: "Segment volume summary",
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
    }, "table.segment_volume_summary");
  const methodComparisonTable = (sectionIndex: number, order: number) =>
    dataTable(sectionIndex, order, {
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
    }, "table.method_comparison");
  const section3Components = (() => {
    const output: FullCutFillReportData["components"] = [];
    let order = 0;
    output.push(heading(2, order++, "3.1 ภาพรวมการกระจายพื้นที่ดินตัดและดินถม"));
    output.push(narrative(2, order++));
    output.push(
      projectSummary(2, order++, "การกระจายงานดิน", "earthwork_distribution"),
    );
    output.push(projectSummary(2, order++, "ภาพรวมโครงการ", "project_overview"));
    segmentRefs.forEach((_, index) => {
      output.push(segmentKpiCards(order++, index));
    });
    output.push(
      heading(
        2,
        order++,
        "3.2 การวิเคราะห์ปริมาณงานดินและการเคลื่อนย้ายรายช่วง",
      ),
    );
    segmentRefs.forEach((segment, index) => {
      output.push(
        heading(
          2,
          order++,
          `3.2.${index * 2 + 1} ปริมาณดินตัด - ดินถมแยกตามกิโลเมตร ${segment.label}`,
          3,
        ),
      );
      output.push(stationTable(order++, index));
      output.push(
        heading(
          2,
          order++,
          `3.2.${index * 2 + 2} กราฟการเคลื่อนย้ายมวลดิน โดย Mass Haul Diagram ${segment.label}`,
          3,
        ),
      );
      output.push(stationChart(order++, index));
      output.push(stationTimeline(order++, index));
    });
    output.push(
      heading(
        2,
        order++,
        "3.3 สรุปการวิเคราะห์ปริมาณงานดินและการเคลื่อนย้ายรายช่วง",
        3,
      ),
    );
    output.push({
      ...componentBase(sections[2].id, order++),
      type: "haul_plan_table",
      content: { segmentId: "", rowCount: 3 },
    });
    output.push({
      ...componentBase(sections[2].id, order++),
      type: "earthwork_balance_overview",
      content: {
        title: "ภาพรวมเชิงพื้นที่",
        body: "",
        cutLabel: "แหล่งดินตัดทั้งหมด",
        fillLabel: "ความต้องการดินถมทั้งหมด",
        netLabel: "ปริมาณดินส่วนเกินโดยประมาณ",
      },
    });
    output.push(heading(2, order++, "3.4 ช่วงสถานีที่มีปริมาณงานดินสูง"));
    output.push({
      ...componentBase(sections[2].id, order++),
      type: "ranked_interval_list",
      content: { metric: "cut" },
    });
    output.push({
      ...componentBase(sections[2].id, order++),
      type: "ranked_interval_list",
      content: { metric: "fill" },
    });
    return output;
  })();
  const components: FullCutFillReportData["components"] = [
    projectSummary(0, 0, "1.1 ขอบเขตการสำรวจ", "survey_scope"),
    heading(0, 1, "1.2 สรุปผลการวิเคราะห์ดินตัด - ดินถม"),
    volumeSummary(0, 2, "average_end_area", "all"),
    heading(0, 3, "1.2 สรุปผลการวิเคราะห์ดินตัด - ดินถม (ต่อ)"),
    volumeSummary(0, 4, "surface_to_surface", "all"),
    volumeSummary(0, 5, "both", "cut_fill"),
    heading(0, 6, "1.3 ข้อค้นพบสำคัญจากการสำรวจ"),
    finding(0, 7),
    finding(0, 8),
    finding(0, 9),
    finding(0, 10),
    heading(0, 11, "1.4 แนวทางการวางแผนและบริหารงานดิน"),
    recommendation(0, 12),
    recommendation(0, 13),
    recommendation(0, 14),
    recommendation(0, 15),
    note(0, 16),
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
    narrative(1, 3),
    surfaceSegmentTable(1, 4),
    pageBreak(1, 5),
    heading(1, 6, "2.3 ผลการคำนวณแบบ Average End Area"),
    narrative(1, 7),
    note(1, 8),
    averageSegmentTable(1, 9),
    note(1, 10),
    heading(1, 11, "2.4 การเปรียบเทียบผลระหว่างวิธีคำนวณ"),
    methodComparisonTable(1, 12),
    note(1, 13),
    heading(1, 14, "2.5 ภาพถ่ายทางอากาศของโครงการ"),
    figure(1, 15),
    figure(1, 16),
    ...section3Components,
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
      canvasInitialized: true,
      showHeader: true,
      showFooter: true,
      showPageNumbers: true,
      headerPrimaryText: "",
      headerSecondaryText: "",
    },
  };
}

/** Fresh report payload: untouched reports should show an unmarked blank canvas. */
export function createDefaultFullCutFillData(): FullCutFillReportData {
  return {
    schemaVersion: 1,
    facts: createEmptyFacts(),
    sections: [],
    components: [],
    document: {
      canvasInitialized: false,
      showHeader: false,
      showFooter: true,
      showPageNumbers: false,
      headerPrimaryText: "",
      headerSecondaryText: "",
    },
  };
}
