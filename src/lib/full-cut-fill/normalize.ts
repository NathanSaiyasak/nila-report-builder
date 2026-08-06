import {
  allocateFullCutFillId,
  createDefaultFullCutFillData,
  createEmptyFacts,
  createEmptyVolumeMethodResult,
  createFullCutFillTemplateData,
  createUnassignedSection,
  UNASSIGNED_SECTION_KEY,
} from "./defaults";
import type {
  ComponentOrigin,
  ComponentFactBinding,
  ComponentSourceMeta,
  ComponentWidthVariant,
  FigureCaptionPlacement,
  FigureDisplayMode,
  FullCutFillComponent,
  FullCutFillComponentType,
  FullCutFillDocumentSettings,
  FullCutFillFacts,
  HeadingContent,
  ProjectSummaryVariant,
  FullCutFillReportData,
  FullCutFillSection,
  FullCutFillSignatureRow,
  FullCutFillSourceCategory,
  FullCutFillSourceDataset,
  FullCutFillSourceStatus,
  FullCutFillStationPoint,
  FullCutFillSurveySegment,
  FullCutFillVolumeMethodResult,
  NetVolumeClassification,
  RankedIntervalMetric,
  ReviewStatus,
  TableSizingContent,
  VolumeSummaryMethods,
  VolumeSummaryMetric,
  BoqSummaryView,
} from "./types";
import {
  componentSupportsFactsBinding,
  inferFactPresetId,
  normalizeComponentFactBinding,
} from "./component-bindings";
import {
  inferDataTableVisualStyle,
  isDataTableVisualStyle,
} from "./data-table-style";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function asNumberOrNull(value: unknown): number | null {
  if (value === null) return null;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return null;
}

function normalizeSizingPercentages(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  const widths = value
    .map((item) => (typeof item === "number" && Number.isFinite(item) ? item : 0))
    .filter((item) => item > 0)
    .map((item) => Math.max(6, item));
  const total = widths.reduce((sum, item) => sum + item, 0);
  if (total <= 0) return [];
  return widths.map((item) => Math.round((item / total) * 1000) / 10);
}

function normalizeTableSizing(value: unknown): Partial<TableSizingContent> | undefined {
  if (!isRecord(value)) return undefined;
  const sizing: Partial<TableSizingContent> = {};
  const columnWidthsPercent = normalizeSizingPercentages(
    value.columnWidthsPercent,
  );
  const headerColumnWidthsPercent = normalizeSizingPercentages(
    value.headerColumnWidthsPercent,
  );
  if (columnWidthsPercent.length) {
    sizing.columnWidthsPercent = columnWidthsPercent;
  }
  if (headerColumnWidthsPercent.length) {
    sizing.headerColumnWidthsPercent = headerColumnWidthsPercent;
  }
  if (typeof value.headerHeightPx === "number" && Number.isFinite(value.headerHeightPx)) {
    sizing.headerHeightPx = Math.min(96, Math.max(24, value.headerHeightPx));
  }
  if (typeof value.rowHeightPx === "number" && Number.isFinite(value.rowHeightPx)) {
    sizing.rowHeightPx = Math.min(72, Math.max(22, value.rowHeightPx));
  }
  if (typeof value.decimalPlaces === "number" && Number.isFinite(value.decimalPlaces)) {
    sizing.decimalPlaces = Math.min(4, Math.max(0, Math.round(value.decimalPlaces)));
  }
  return Object.keys(sizing).length ? sizing : undefined;
}

const WIDTHS: readonly ComponentWidthVariant[] = ["full", "half", "third"];
const ORIGINS: readonly ComponentOrigin[] = [
  "template",
  "manual",
  "upload",
  "import",
  "system",
];
const REVIEW_STATUSES: readonly ReviewStatus[] = [
  "draft",
  "in_review",
  "approved",
  "rejected",
];

/** Canonical P0 types accepted after normalization. */
const COMPONENT_TYPES: readonly FullCutFillComponentType[] = [
  "heading",
  "narrative",
  "note",
  "finding",
  "recommendation",
  "figure",
  "project_summary",
  "volume_summary",
  "mass_balance_summary",
  "earthwork_movement_flow",
  "earthwork_balance_overview",
  "boq_summary",
  "station_table",
  "interval_volume_chart",
  "ranked_interval_list",
  "haul_plan_table",
  "truck_trip_table",
  "truck_type_comparison",
  "stat_card_group",
  "data_table",
  "segmented_timeline",
  "interval_classification_table",
  "process_flow",
  "text_panel",
  "image_pair",
  "signature_table",
  "deliverable_item",
  "attachment_link_row",
  "page_break",
];

const NET_CLASSIFICATIONS: readonly NetVolumeClassification[] = [
  "cut",
  "fill",
  "balanced",
  "unspecified",
];

const VOLUME_SUMMARY_METHODS: readonly VolumeSummaryMethods[] = [
  "average_end_area",
  "surface_to_surface",
  "both",
  "boq_lidar_comparison",
];

const FIGURE_DISPLAY_MODES: readonly FigureDisplayMode[] = ["full", "contain"];
const FIGURE_CAPTION_PLACEMENTS: readonly FigureCaptionPlacement[] = [
  "bottom",
  "top_left",
];
const SOURCE_CATEGORIES: readonly FullCutFillSourceCategory[] = [
  "cad",
  "station_data",
  "orthomosaic",
  "elevation_surface",
  "point_cloud",
  "contour",
  "gcp",
  "gnss_report",
  "qa_report",
  "boq",
  "media",
  "other",
];
const SOURCE_STATUSES: readonly FullCutFillSourceStatus[] = [
  "expected",
  "received",
  "imported",
  "reviewed",
];

function asWidth(value: unknown): ComponentWidthVariant {
  return WIDTHS.includes(value as ComponentWidthVariant)
    ? (value as ComponentWidthVariant)
    : "full";
}

function asOrigin(value: unknown): ComponentOrigin {
  return ORIGINS.includes(value as ComponentOrigin)
    ? (value as ComponentOrigin)
    : "manual";
}

function asReviewStatus(value: unknown): ReviewStatus {
  return REVIEW_STATUSES.includes(value as ReviewStatus)
    ? (value as ReviewStatus)
    : "draft";
}

function asNetClassification(value: unknown): NetVolumeClassification {
  return NET_CLASSIFICATIONS.includes(value as NetVolumeClassification)
    ? (value as NetVolumeClassification)
    : "unspecified";
}

function asVolumeSummaryMethods(value: unknown): VolumeSummaryMethods {
  return VOLUME_SUMMARY_METHODS.includes(value as VolumeSummaryMethods)
    ? (value as VolumeSummaryMethods)
    : "both";
}

function asVolumeSummaryMetric(value: unknown): VolumeSummaryMetric {
  return value === "cut_fill" ||
    value === "cut" ||
    value === "fill" ||
    value === "net"
    ? value
    : "all";
}

function asBoqSummaryView(value: unknown): BoqSummaryView {
  return value === "cut" ||
    value === "fill" ||
    value === "difference" ||
    value === "variance"
    ? value
    : "both";
}

function asHeadingFontWeight(
  value: unknown,
): HeadingContent["fontWeight"] {
  return value === "normal" ||
    value === "medium" ||
    value === "semibold" ||
    value === "bold"
    ? value
    : "bold";
}

function asProjectSummaryVariant(value: unknown): ProjectSummaryVariant {
  return value === "project_overview" ||
    value === "survey_scope" ||
    value === "earthwork_distribution"
    ? value
    : "project_overview";
}

function asFigureDisplayMode(value: unknown): FigureDisplayMode {
  return FIGURE_DISPLAY_MODES.includes(value as FigureDisplayMode)
    ? (value as FigureDisplayMode)
    : "full";
}

function asFigureCaptionPlacement(value: unknown): FigureCaptionPlacement {
  return FIGURE_CAPTION_PLACEMENTS.includes(value as FigureCaptionPlacement)
    ? (value as FigureCaptionPlacement)
    : "bottom";
}

function asRankedIntervalMetric(value: unknown): RankedIntervalMetric {
  return value === "cut" || value === "fill" ? value : "cut";
}

function normalizeSourceMeta(
  value: unknown,
): ComponentSourceMeta | undefined {
  if (!isRecord(value)) return undefined;
  const meta: ComponentSourceMeta = {};
  if (typeof value.tool === "string") meta.tool = value.tool;
  if (typeof value.fileName === "string") meta.fileName = value.fileName;
  if (typeof value.importedAt === "string") meta.importedAt = value.importedAt;
  if (typeof value.note === "string") meta.note = value.note;
  return Object.keys(meta).length > 0 ? meta : undefined;
}

function normalizeVolumeMethod(
  value: unknown,
  legacyFlat?: Record<string, unknown>,
): FullCutFillVolumeMethodResult {
  if (isRecord(value)) {
    return {
      cutM3: asNumberOrNull(value.cutM3),
      fillM3: asNumberOrNull(value.fillM3),
      netM3: asNumberOrNull(value.netM3),
      netClassification: asNetClassification(value.netClassification),
    };
  }

  if (legacyFlat) {
    const cut = asNumberOrNull(legacyFlat.cutM3);
    const fill = asNumberOrNull(legacyFlat.fillM3);
    const net = asNumberOrNull(legacyFlat.netM3);
    if (cut !== null || fill !== null || net !== null) {
      return {
        cutM3: cut,
        fillM3: fill,
        netM3: net,
        netClassification: "unspecified",
      };
    }
  }

  return createEmptyVolumeMethodResult();
}

function normalizeStationSeries(
  value: unknown,
  seenIds: Set<string>,
): FullCutFillStationPoint[] {
  if (!Array.isArray(value)) return [];

  const points: FullCutFillStationPoint[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    points.push({
      id: allocateFullCutFillId("stp", seenIds, asString(item.id)),
      station: asString(item.station),
      intervalCutM3: asNumberOrNull(item.intervalCutM3),
      intervalFillM3: asNumberOrNull(item.intervalFillM3),
      cumCutM3: asNumberOrNull(item.cumCutM3),
      cumFillM3: asNumberOrNull(item.cumFillM3),
      intervalVolumeM3: asNumberOrNull(item.intervalVolumeM3),
      cumNetM3: asNumberOrNull(item.cumNetM3),
    });
  }
  return points;
}

function normalizeSignatureRows(
  value: unknown,
  seenIds: Set<string>,
): FullCutFillSignatureRow[] {
  if (!Array.isArray(value)) return [];

  const rows: FullCutFillSignatureRow[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    rows.push({
      id: allocateFullCutFillId("sig", seenIds, asString(item.id)),
      groupLabel: asString(item.groupLabel),
      name: asString(item.name),
      role: asString(item.role),
      signature: asString(item.signature),
      date: asString(item.date),
    });
  }
  return rows;
}

function normalizeSurveySegments(
  value: unknown,
  legacyStations: Record<string, unknown> | undefined,
  seenIds: Set<string>,
): FullCutFillSurveySegment[] {
  const segments: FullCutFillSurveySegment[] = [];

  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      if (!isRecord(item)) return;

      const id = allocateFullCutFillId("seg", seenIds, asString(item.id));

      segments.push({
        id,
        label: asString(item.label, `ช่วงสำรวจ ${index + 1}`),
        startStation: asString(item.startStation),
        endStation: asString(item.endStation),
        distanceKm: asNumberOrNull(item.distanceKm),
        startLatitude: asNumberOrNull(item.startLatitude),
        startLongitude: asNumberOrNull(item.startLongitude),
        endLatitude: asNumberOrNull(item.endLatitude),
        endLongitude: asNumberOrNull(item.endLongitude),
        stationSeries: normalizeStationSeries(item.stationSeries, seenIds),
      });
    });
  }

  if (
    segments.length === 0 &&
    legacyStations &&
    (asString(legacyStations.from).trim() ||
      asString(legacyStations.to).trim() ||
      asNumberOrNull(legacyStations.lengthKm) !== null)
  ) {
    segments.push({
      id: allocateFullCutFillId("seg", seenIds),
      label: "ช่วงสำรวจ 1",
      startStation: asString(legacyStations.from),
      endStation: asString(legacyStations.to),
      distanceKm: asNumberOrNull(legacyStations.lengthKm),
      startLatitude: null,
      startLongitude: null,
      endLatitude: null,
      endLongitude: null,
      stationSeries: [],
    });
  }

  return segments;
}

function normalizeSourceDatasets(
  value: unknown,
  seenIds: Set<string>,
): FullCutFillSourceDataset[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!isRecord(item)) return [];
    return [
      {
        id: allocateFullCutFillId("src", seenIds, asString(item.id)),
        category: SOURCE_CATEGORIES.includes(
          item.category as FullCutFillSourceCategory,
        )
          ? (item.category as FullCutFillSourceCategory)
          : "other",
        label: asString(item.label),
        fileName: asString(item.fileName),
        format: asString(item.format),
        status: SOURCE_STATUSES.includes(
          item.status as FullCutFillSourceStatus,
        )
          ? (item.status as FullCutFillSourceStatus)
          : "expected",
        note: asString(item.note),
      },
    ];
  });
}

function normalizeFacts(
  value: unknown,
  seenIds: Set<string>,
): FullCutFillFacts {
  if (!isRecord(value)) return createEmptyFacts();

  const projectRaw = isRecord(value.project) ? value.project : {};
  const surveySetupRaw = isRecord(value.surveySetup) ? value.surveySetup : {};
  const qualityRaw = isRecord(value.quality) ? value.quality : {};
  const legacyStations = isRecord(value.stations) ? value.stations : undefined;
  const volumesRaw = isRecord(value.volumes) ? value.volumes : {};
  const boqRaw = isRecord(value.boqComparison) ? value.boqComparison : {};
  const boqCutRaw = isRecord(boqRaw.cut) ? boqRaw.cut : {};
  const boqFillRaw = isRecord(boqRaw.fill) ? boqRaw.fill : {};

  // Checkpoint 1A field aliases → current shape (additive, schemaVersion stays 1)
  const province =
    asString(projectRaw.province) || asString(projectRaw.districtOrArea);
  const preparedBy =
    asString(projectRaw.preparedBy) ||
    asString(projectRaw.contractorName) ||
    asString(projectRaw.ownerName);
  const surveyDate =
    asString(projectRaw.surveyDate) || asString(projectRaw.reportDate);
  const surveyDateRange =
    asString(projectRaw.surveyDateRange) ||
    asString(projectRaw.kilometerRange);

  const hasNestedMethods =
    isRecord(volumesRaw.averageEndArea) ||
    isRecord(volumesRaw.surfaceToSurface);
  const legacyFlatVolumes = hasNestedMethods ? undefined : volumesRaw;

  return {
    project: {
      reportTitle: asString(projectRaw.reportTitle),
      coverImageUrl: asString(projectRaw.coverImageUrl),
      coverImageStoragePath: asString(projectRaw.coverImageStoragePath),
      projectName: asString(projectRaw.projectName),
      clientName:
        asString(projectRaw.clientName) || asString(projectRaw.ownerName),
      highwayNumber: asString(projectRaw.highwayNumber),
      routeName: asString(projectRaw.routeName),
      province,
      totalDistanceKm: asNumberOrNull(projectRaw.totalDistanceKm),
      surveyDate,
      surveyDateRange,
      preparedBy,
      flightRestriction: asString(projectRaw.flightRestriction),
      projectNotes: asString(projectRaw.projectNotes),
    },
    sourceDatasets: normalizeSourceDatasets(value.sourceDatasets, seenIds),
    surveySetup: {
      existingSurface:
        asString(surveySetupRaw.existingSurface) ||
        "Existing Ground / Digital Terrain Model (DTM)",
      designSurface:
        asString(surveySetupRaw.designSurface) || "Datum / Design Surface",
      processingSoftware:
        asString(surveySetupRaw.processingSoftware) || "Autodesk Civil 3D",
      coordinateReferenceSystem: asString(
        surveySetupRaw.coordinateReferenceSystem,
      ),
      verticalDatum: asString(surveySetupRaw.verticalDatum),
      crossSectionIntervalM:
        "crossSectionIntervalM" in surveySetupRaw
          ? asNumberOrNull(surveySetupRaw.crossSectionIntervalM)
          : 25,
      volumeUnit:
        asString(surveySetupRaw.volumeUnit) || "ลูกบาศก์เมตร (ลบ.ม.)",
      referenceVolumeMethod:
        asString(surveySetupRaw.referenceVolumeMethod) ||
        "ผลการคำนวณแบบ Average End Area",
      materialType:
        asString(surveySetupRaw.materialType) ||
        "ดินจากการขุดตัดภายในแนวโครงการ (กรณีใช้ดินได้ทั้งหมด)",
      truckType: asString(surveySetupRaw.truckType) || "รถบรรทุก 10 ล้อ",
      truckCapacity:
        asString(surveySetupRaw.truckCapacity) || "ประมาณ 15 ลบ.ม./เที่ยว",
      truckEfficiency:
        asString(surveySetupRaw.truckEfficiency) || "90% ของความจุตามพิกัด",
      calculationTruckVolume:
        asString(surveySetupRaw.calculationTruckVolume) ||
        "ประมาณ 14 ลบ.ม./เที่ยว",
    },
    surveySegments: normalizeSurveySegments(
      value.surveySegments,
      legacyStations,
      seenIds,
    ),
    stationCalculationMethod:
      value.stationCalculationMethod === "average_end_area" ||
      value.stationCalculationMethod === "surface_to_surface" ||
      value.stationCalculationMethod === "both"
        ? value.stationCalculationMethod
        : "surface_to_surface",
    volumes: {
      averageEndArea: normalizeVolumeMethod(
        volumesRaw.averageEndArea,
        legacyFlatVolumes,
      ),
      surfaceToSurface: normalizeVolumeMethod(volumesRaw.surfaceToSurface),
    },
    boqComparison: {
      cut: {
        lidarCutM3: asNumberOrNull(boqCutRaw.lidarCutM3),
        boqCutM3: asNumberOrNull(boqCutRaw.boqCutM3),
        differenceM3: asNumberOrNull(boqCutRaw.differenceM3),
      },
      fill: {
        boqFillM3: asNumberOrNull(boqFillRaw.boqFillM3),
        lidarFillM3: asNumberOrNull(boqFillRaw.lidarFillM3),
        differenceM3: asNumberOrNull(boqFillRaw.differenceM3),
      },
    },
    quality: {
      rmseZM: asNumberOrNull(qualityRaw.rmseZM),
      accuracyClass: asString(qualityRaw.accuracyClass),
      standardReference: asString(qualityRaw.standardReference),
      checkpointCount: asNumberOrNull(qualityRaw.checkpointCount),
      status:
        qualityRaw.status === "passed" ||
        qualityRaw.status === "needs_review" ||
        qualityRaw.status === "failed"
          ? qualityRaw.status
          : "not_checked",
    },
  };
}

/**
 * Normalize sections in acceptance order.
 * Returns sections plus a remap of original trimmed IDs → final IDs only when the
 * *first* section claimant of that ID could not keep it (e.g. collision with a
 * segment). Later duplicate sections do not steal remapping.
 */
function normalizeSections(
  value: unknown,
  seenIds: Set<string>,
): {
  sections: FullCutFillSection[];
  sectionIdRemap: Map<string, string>;
} {
  const sections: FullCutFillSection[] = [];
  const sectionIdRemap = new Map<string, string>();
  /** Preferred IDs successfully kept by an earlier section in this pass. */
  const keptBySection = new Set<string>();

  if (!Array.isArray(value)) {
    return { sections, sectionIdRemap };
  }

  value.forEach((item, index) => {
    if (!isRecord(item)) return;

    const preferred = asString(item.id).trim();
    const earlierSectionKeptPreferred =
      Boolean(preferred) && keptBySection.has(preferred);
    const id = allocateFullCutFillId("sec", seenIds, preferred);

    if (preferred && preferred === id) {
      keptBySection.add(preferred);
    } else if (
      preferred &&
      preferred !== id &&
      !earlierSectionKeptPreferred &&
      !sectionIdRemap.has(preferred)
    ) {
      // First section claim for `preferred` was forced off (foreign collision).
      sectionIdRemap.set(preferred, id);
    }

    sections.push({
      id,
      key: asString(item.key, `section-${index + 1}`),
      numberLabel: asString(item.numberLabel),
      title: asString(item.title) || "Untitled section",
      subtitle: asString(item.subtitle),
      intro: asString(item.intro),
      accentColor: asString(item.accentColor),
      visible: asBoolean(item.visible, true),
      order: index,
    });
  });

  sections.forEach((section, index) => {
    section.order = index;
  });

  return { sections, sectionIdRemap };
}

function resolveCanonicalType(
  rawType: unknown,
): FullCutFillComponentType | null {
  if (rawType === "rich_text") return "narrative";
  if (
    typeof rawType === "string" &&
    COMPONENT_TYPES.includes(rawType as FullCutFillComponentType)
  ) {
    return rawType as FullCutFillComponentType;
  }
  return null;
}

function extractPlainNarrativeBody(contentRaw: Record<string, unknown>): string {
  // Prefer plain body; never interpret HTML structure.
  if (typeof contentRaw.body === "string") return contentRaw.body;
  if (typeof contentRaw.text === "string") return contentRaw.text;
  if (typeof contentRaw.html === "string") return contentRaw.html;
  return "";
}

function normalizeFigureContent(contentRaw: Record<string, unknown>) {
  const url =
    asString(contentRaw.url) ||
    asString(contentRaw.imageUrl); // Phase 1 placeholder alias

  return {
    assetId: asString(contentRaw.assetId),
    storagePath: asString(contentRaw.storagePath),
    url,
    alt: asString(contentRaw.alt),
    caption: asString(contentRaw.caption),
    figureLabel: asString(contentRaw.figureLabel),
    credit: asString(contentRaw.credit),
    displayMode: asFigureDisplayMode(contentRaw.displayMode),
    captionPlacement: asFigureCaptionPlacement(contentRaw.captionPlacement),
    frameHeightMm: asNumberOrNull(contentRaw.frameHeightMm),
  };
}

function normalizeStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map((item) => asString(item)) : [];
}

function normalizeStringRows(value: unknown): string[][] {
  return Array.isArray(value)
    ? value.filter(Array.isArray).map((row) => row.map((cell) => asString(cell)))
    : [];
}

function buildComponent(
  type: FullCutFillComponentType,
  base: {
    id: string;
    sectionId: string;
    order: number;
    width: ComponentWidthVariant;
    visible: boolean;
    origin: ComponentOrigin;
    reviewStatus: ReviewStatus;
    sourceMeta?: ComponentSourceMeta;
    factBinding?: ComponentFactBinding;
  },
  contentRaw: Record<string, unknown>,
  seenIds: Set<string>,
): FullCutFillComponent {
  switch (type) {
    case "heading": {
      const levelRaw = contentRaw.level;
      const level =
        levelRaw === 1 || levelRaw === 2 || levelRaw === 3 ? levelRaw : 1;
      return {
        ...base,
        type: "heading",
        content: {
          text: asString(contentRaw.text),
          level,
          fontWeight: asHeadingFontWeight(contentRaw.fontWeight),
        },
      };
    }
    case "narrative": {
      const body = extractPlainNarrativeBody(contentRaw);
      if (body.trim().startsWith("ภาพรวมพื้นที่สำรวจ")) {
        return {
          ...base,
          type: "text_panel",
          content: {
            title: "ภาพรวมเชิงพื้นที่",
            body: body.replace(/^ภาพรวมพื้นที่สำรวจ\s*/, "").trim(),
          },
        };
      }
      return {
        ...base,
        type: "narrative",
        content: { body },
      };
    }
    case "note":
      {
        const rawTitle = asString(contentRaw.title);
        const titleHadLineBreak = /\n/.test(rawTitle);
      return {
        ...base,
        type: "note",
        content: {
          title: rawTitle.replace(/\n+/g, " ").trimEnd(),
          body: asString(contentRaw.body),
          bodyStartsOnNewLine:
            typeof contentRaw.bodyStartsOnNewLine === "boolean"
              ? contentRaw.bodyStartsOnNewLine || titleHadLineBreak
              : titleHadLineBreak,
        },
      };
      }
    case "finding":
      return {
        ...base,
        type: "finding",
        content: {
          title: asString(contentRaw.title),
          body: asString(contentRaw.body),
          numberLabel: asString(contentRaw.numberLabel),
        },
      };
    case "recommendation":
      return {
        ...base,
        type: "recommendation",
        content: {
          title: asString(contentRaw.title),
          body: asString(contentRaw.body),
          numberLabel: asString(contentRaw.numberLabel),
        },
      };
    case "figure":
      return {
        ...base,
        type: "figure",
        content: normalizeFigureContent(contentRaw),
      };
    case "project_summary":
      return {
        ...base,
        type: "project_summary",
        content: {
          heading: asString(
            contentRaw.heading,
            "1.1 ภาพรวมโครงการและขอบเขตการสำรวจ",
          ),
          variant: asProjectSummaryVariant(contentRaw.variant),
          figures: Array.isArray(contentRaw.figures)
            ? contentRaw.figures.filter(isRecord).map((item) => ({
                id: allocateFullCutFillId(
                  "summary-figure",
                  seenIds,
                  asString(item.id),
                ),
                segmentId: asString(item.segmentId),
                figure: normalizeFigureContent(
                  isRecord(item.figure) ? item.figure : {},
                ),
              }))
            : [],
        },
      };
    case "volume_summary":
      return {
        ...base,
        type: "volume_summary",
        content: {
          methods: asVolumeSummaryMethods(contentRaw.methods),
          metric: asVolumeSummaryMetric(contentRaw.metric),
        },
      };
    case "mass_balance_summary":
      return {
        ...base,
        type: "mass_balance_summary",
        factBinding:
          base.factBinding ??
          normalizeComponentFactBinding(
            {},
            "mass_balance.summary",
          ),
        content: {
          segmentId: asString(contentRaw.segmentId),
          heading: asString(contentRaw.heading),
          subheading: asString(contentRaw.subheading),
          cutLabel: asString(contentRaw.cutLabel),
          fillLabel: asString(contentRaw.fillLabel),
          netLabel: asString(contentRaw.netLabel),
        },
      };
    case "earthwork_movement_flow":
      return {
        ...base,
        type: "earthwork_movement_flow",
        factBinding:
          base.factBinding ??
          normalizeComponentFactBinding(
            {},
            "earthwork.movement_flow",
          ),
        content: {
          cutTitle: asString(contentRaw.cutTitle),
          cutDescription: asString(contentRaw.cutDescription),
          movementTitle: asString(contentRaw.movementTitle),
          movementDescription: asString(contentRaw.movementDescription),
          fillTitle: asString(contentRaw.fillTitle),
          fillDescription: asString(contentRaw.fillDescription),
        },
      };
    case "earthwork_balance_overview":
      return {
        ...base,
        type: "earthwork_balance_overview",
        factBinding:
          base.factBinding ??
          normalizeComponentFactBinding(
            {},
            "earthwork.balance_overview",
          ),
        content: {
          title: asString(contentRaw.title),
          body: asString(contentRaw.body),
          cutLabel: asString(contentRaw.cutLabel),
          fillLabel: asString(contentRaw.fillLabel),
          netLabel: asString(contentRaw.netLabel),
        },
      };
    case "boq_summary":
      return {
        ...base,
        type: "boq_summary",
        content: { view: asBoqSummaryView(contentRaw.view) },
      };
    case "station_table":
      return {
        ...base,
        type: "station_table",
        content: {
          segmentId: asString(contentRaw.segmentId),
          ...(normalizeTableSizing(contentRaw.sizing)
            ? { sizing: normalizeTableSizing(contentRaw.sizing) }
            : {}),
        },
      };
    case "interval_volume_chart":
      return {
        ...base,
        type: "interval_volume_chart",
        content: {
          segmentId: asString(contentRaw.segmentId),
          title: asString(contentRaw.title),
        },
      };
    case "ranked_interval_list":
      return {
        ...base,
        type: "ranked_interval_list",
        content: {
          metric: asRankedIntervalMetric(contentRaw.metric),
          heading: asString(contentRaw.heading),
        },
      };
    case "haul_plan_table": {
      const rowCount = Number(contentRaw.rowCount);
      return {
        ...base,
        type: "haul_plan_table",
        content: {
          segmentId: asString(contentRaw.segmentId),
          rowCount: Number.isFinite(rowCount)
            ? Math.max(1, Math.min(8, Math.round(rowCount)))
            : 3,
        },
      };
    }
    case "truck_trip_table":
      return {
        ...base,
        type: "truck_trip_table",
        content: {
          truckType: asString(contentRaw.truckType),
          capacityM3: asNumberOrNull(contentRaw.capacityM3),
          volumeMethod:
            contentRaw.volumeMethod === "average_end_area"
              ? "average_end_area"
            : "surface_to_surface",
        },
      };
    case "truck_type_comparison":
      return {
        ...base,
        type: "truck_type_comparison",
        content: {
          volumeMethod:
            contentRaw.volumeMethod === "surface_to_surface"
              ? "surface_to_surface"
              : "average_end_area",
        },
      };
    case "stat_card_group":
      return {
        ...base,
        type: "stat_card_group",
        content: {
          heading: asString(contentRaw.heading),
          subheading: asString(contentRaw.subheading),
          cards: Array.isArray(contentRaw.cards)
            ? contentRaw.cards.filter(isRecord).map((card) => ({
                id: allocateFullCutFillId("stat", seenIds, asString(card.id)),
                label: asString(card.label),
                value: asString(card.value),
                unit: asString(card.unit),
                tag: asString(card.tag),
                tone:
                  card.tone === "cut" ||
                  card.tone === "fill" ||
                  card.tone === "accent"
                    ? card.tone
                    : "neutral",
              }))
            : [],
        },
      };
    case "data_table": {
      const title = asString(contentRaw.title);
      const columns = normalizeStringArray(contentRaw.columns);
      const rows = normalizeStringRows(contentRaw.rows);
      const totalsRow = normalizeStringArray(contentRaw.totalsRow);
      const isLegacySegmentSummary =
        title === "สรุปปริมาตรแยกตามช่วงสำรวจ" &&
        columns.length === 4 &&
        columns[0] === "ช่วงสำรวจ";
      const migratedColumns = isLegacySegmentSummary
        ? [
            "ช่วงโครงการ",
            "Surface 1",
            "Surface 2",
            "พื้นที่ 2D\n(ตร.ม.)",
            "ดินตัด\n(ลบ.ม.)",
            "ดินถม\n(ลบ.ม.)",
            "ดินสุทธิ",
          ]
        : columns;
      const migratedRows = isLegacySegmentSummary
        ? rows.map((row) => [
            row[0] ?? "",
            "Existing Ground",
            "Datum",
            "—",
            row[1] ?? "—",
            row[2] ?? "—",
            row[3] ?? "—",
          ])
        : rows;
      const migratedTotals = isLegacySegmentSummary
        ? [
            totalsRow[0] || "รวม",
            "",
            "",
            "—",
            totalsRow[1] ?? "—",
            totalsRow[2] ?? "—",
            totalsRow[3] ?? "—",
          ]
        : totalsRow;
      return {
        ...base,
        type: "data_table",
        content: {
          title: isLegacySegmentSummary ? "" : title,
          columns: migratedColumns,
          rows: migratedRows,
          totalsRow: migratedTotals,
          showTotals: asBoolean(contentRaw.showTotals, false),
          sortable: asBoolean(contentRaw.sortable, true),
          style: isDataTableVisualStyle(contentRaw.style)
            ? contentRaw.style
            : inferDataTableVisualStyle({
                title: isLegacySegmentSummary ? "" : title,
                columns: migratedColumns,
                rows: migratedRows,
                methodologyVariant:
                  contentRaw.methodologyVariant === "setup" ||
                  contentRaw.methodologyVariant === "reference_volume"
                    ? contentRaw.methodologyVariant
                    : undefined,
              }),
          ...(contentRaw.methodologyVariant === "setup" ||
          contentRaw.methodologyVariant === "reference_volume"
            ? { methodologyVariant: contentRaw.methodologyVariant }
            : {}),
          ...(normalizeTableSizing(contentRaw.sizing)
            ? { sizing: normalizeTableSizing(contentRaw.sizing) }
            : {}),
        },
      };
    }
    case "segmented_timeline":
      return {
        ...base,
        type: "segmented_timeline",
        content: {
          segmentId: asString(contentRaw.segmentId),
          deriveFromFacts: asBoolean(contentRaw.deriveFromFacts, true),
          segments: Array.isArray(contentRaw.segments)
            ? contentRaw.segments.filter(isRecord).map((segment) => ({
                id: allocateFullCutFillId("timeline", seenIds, asString(segment.id)),
                label: asString(segment.label),
                startStation: asString(segment.startStation),
                endStation: asString(segment.endStation),
                classification:
                  segment.classification === "fill" ||
                  segment.classification === "balanced"
                    ? segment.classification
                    : "cut",
              }))
            : [],
        },
      };
    case "interval_classification_table":
      return {
        ...base,
        type: "interval_classification_table",
        content: { segmentId: asString(contentRaw.segmentId) },
      };
    case "process_flow":
      return {
        ...base,
        type: "process_flow",
        content: {
          title: asString(contentRaw.title),
          nodes: Array.isArray(contentRaw.nodes)
            ? contentRaw.nodes.filter(isRecord).map((node) => ({
                id: allocateFullCutFillId("flow", seenIds, asString(node.id)),
                label: asString(node.label),
                description: asString(node.description),
              }))
            : [],
        },
      };
    case "text_panel":
      return {
        ...base,
        type: "text_panel",
        content: {
          title: asString(contentRaw.title),
          body: asString(contentRaw.body),
        },
      };
    case "image_pair":
    {
      const rawImages = Array.isArray(contentRaw.images)
        ? contentRaw.images.filter(isRecord)
        : [
            isRecord(contentRaw.left) ? contentRaw.left : {},
            isRecord(contentRaw.right) ? contentRaw.right : {},
          ];
      const images =
        rawImages.length > 0
          ? rawImages.map((image) => normalizeFigureContent(image))
          : [normalizeFigureContent({}), normalizeFigureContent({})];
      const rawWidths = Array.isArray(contentRaw.widths)
        ? contentRaw.widths.map((width) => Number(width))
        : [];
      const fallbackWidth = 100 / images.length;
      return {
        ...base,
        type: "image_pair",
        content: {
          images,
          widths: images.map((_, index) =>
            Number.isFinite(rawWidths[index]) && rawWidths[index] > 0
              ? rawWidths[index]
              : fallbackWidth,
          ),
          frameHeightPx: Math.max(80, Number(contentRaw.frameHeightPx) || 192),
          pairCaption: asString(contentRaw.pairCaption),
        },
      };
    }
    case "signature_table":
      return {
        ...base,
        type: "signature_table",
        content: {
          rows: normalizeSignatureRows(contentRaw.rows, seenIds),
        },
      };
    case "deliverable_item":
      return {
        ...base,
        type: "deliverable_item",
        content: {
          title: asString(contentRaw.title),
          description: asString(contentRaw.description),
          linkLabel: asString(contentRaw.linkLabel),
          linkUrl: asString(contentRaw.linkUrl),
          thumbnailUrl: asString(contentRaw.thumbnailUrl),
        },
      };
    case "attachment_link_row":
      return {
        ...base,
        type: "attachment_link_row",
        content: {
          label: asString(contentRaw.label),
          linkLabel: asString(contentRaw.linkLabel),
          linkUrl: asString(contentRaw.linkUrl),
        },
      };
    case "page_break":
      return {
        ...base,
        type: "page_break",
        content:
          typeof contentRaw.reason === "string"
            ? { reason: contentRaw.reason }
            : {},
      };
  }
}

type DraftComponent = {
  preferredSectionId: string;
  component: FullCutFillComponent;
};

function normalizeComponentsDraft(
  value: unknown,
  seenIds: Set<string>,
): DraftComponent[] {
  if (!Array.isArray(value)) return [];

  const drafts: DraftComponent[] = [];

  value.forEach((item) => {
    if (!isRecord(item)) return;

    const type = resolveCanonicalType(item.type);
    if (!type) return; // unknown types skipped

    const id = allocateFullCutFillId("cmp", seenIds, asString(item.id));
    const preferredSectionId = asString(item.sectionId).trim();
    const contentRaw = isRecord(item.content) ? item.content : {};
    const sourceMeta = normalizeSourceMeta(item.sourceMeta);
    const fallbackPresetId = inferFactPresetId(type, contentRaw);
    const factBinding = componentSupportsFactsBinding(type)
      ? normalizeComponentFactBinding(item.factBinding, fallbackPresetId)
      : undefined;

    const base = {
      id,
      sectionId: preferredSectionId,
      order: 0,
      width: asWidth(item.width),
      visible: asBoolean(item.visible, true),
      origin: asOrigin(item.origin),
      reviewStatus: asReviewStatus(item.reviewStatus),
      ...(sourceMeta ? { sourceMeta } : {}),
      ...(factBinding ? { factBinding } : {}),
    };

    drafts.push({
      preferredSectionId,
      component: buildComponent(type, base, contentRaw, seenIds),
    });
  });

  return drafts;
}

function normalizeDocument(
  value: unknown,
  fallbackCanvasInitialized: boolean,
): FullCutFillDocumentSettings {
  const defaults = createFullCutFillTemplateData().document;
  if (!isRecord(value)) {
    return {
      ...defaults,
      canvasInitialized: fallbackCanvasInitialized,
    };
  }
  return {
    canvasInitialized: asBoolean(
      value.canvasInitialized,
      fallbackCanvasInitialized,
    ),
    showHeader: asBoolean(value.showHeader, defaults.showHeader),
    showFooter: asBoolean(value.showFooter, defaults.showFooter),
    showPageNumbers: asBoolean(value.showPageNumbers, defaults.showPageNumbers),
    headerPrimaryText: asString(value.headerPrimaryText),
    headerSecondaryText: asString(value.headerSecondaryText),
  };
}

function findUnassignedSection(
  sections: FullCutFillSection[],
): FullCutFillSection | undefined {
  return sections.find((section) => section.key === UNASSIGNED_SECTION_KEY);
}

/**
 * Conservatively normalize unknown JSON into a valid FullCutFillReportData.
 * Never trust-casts; never treats data as Pre-Analysis.
 * Additive Checkpoint 1A → 2B field mapping keeps schemaVersion at 1.
 */
export function normalizeFullCutFillData(
  raw: unknown,
): FullCutFillReportData {
  if (!isRecord(raw)) {
    return createDefaultFullCutFillData();
  }

  const seenIds = new Set<string>();
  const facts = normalizeFacts(raw.facts, seenIds);
  const { sections: authoredSections, sectionIdRemap } = normalizeSections(
    raw.sections,
    seenIds,
  );

  const sections = [...authoredSections];
  const drafts = normalizeComponentsDraft(raw.components, seenIds);

  // Remap references when the first section claimant was forced off its preferred id.
  for (const draft of drafts) {
    if (
      draft.preferredSectionId &&
      sectionIdRemap.has(draft.preferredSectionId)
    ) {
      draft.preferredSectionId = sectionIdRemap.get(
        draft.preferredSectionId,
      ) as string;
      draft.component.sectionId = draft.preferredSectionId;
    } else {
      draft.component.sectionId = draft.preferredSectionId;
    }
  }

  const sectionIds = new Set(sections.map((section) => section.id));
  const assigned: DraftComponent[] = [];
  const orphans: DraftComponent[] = [];

  for (const draft of drafts) {
    if (
      draft.preferredSectionId &&
      sectionIds.has(draft.preferredSectionId)
    ) {
      assigned.push(draft);
    } else {
      orphans.push(draft);
    }
  }

  if (orphans.length > 0) {
    let unassigned = findUnassignedSection(sections);
    if (!unassigned) {
      unassigned = createUnassignedSection(seenIds, sections.length);
      sections.push(unassigned);
    } else {
      unassigned.visible = true;
      if (!unassigned.title.trim()) unassigned.title = "Unassigned";
      unassigned.numberLabel = asString(unassigned.numberLabel);
      unassigned.subtitle = asString(unassigned.subtitle);
      unassigned.intro = asString(unassigned.intro);
    }

    for (const orphan of orphans) {
      orphan.preferredSectionId = unassigned.id;
      orphan.component.sectionId = unassigned.id;
      assigned.push(orphan);
    }
  }

  // Rewrite section.order from final array positions.
  sections.forEach((section, index) => {
    section.order = index;
  });

  // Rebuild flat component list: section array order × acceptance order within section.
  const bySection = new Map<string, FullCutFillComponent[]>();
  for (const section of sections) {
    bySection.set(section.id, []);
  }
  for (const draft of assigned) {
    const bucket = bySection.get(draft.component.sectionId);
    if (bucket) {
      bucket.push(draft.component);
    }
  }

  const components: FullCutFillComponent[] = [];
  for (const section of sections) {
    const bucket = bySection.get(section.id) ?? [];
    bucket.forEach((component, index) => {
      components.push({
        ...component,
        sectionId: section.id,
        order: index,
      });
    });
  }

  return {
    schemaVersion: 1,
    facts,
    sections,
    components,
    document: normalizeDocument(
      raw.document,
      sections.length > 0 || components.length > 0,
    ),
  };
}
