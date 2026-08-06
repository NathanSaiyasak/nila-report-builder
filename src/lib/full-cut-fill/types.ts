/**
 * Full Cut & Fill report data model (A4, section + movable components).
 * Components are a flat list; placement is sectionId + order only.
 */

export type ComponentWidthVariant = "full" | "half" | "third";

export type ComponentOrigin =
  | "template"
  | "manual"
  | "upload"
  | "import"
  | "system";

export type ReviewStatus = "draft" | "in_review" | "approved" | "rejected";

export type FactBindingMode = "linked" | "customized" | "manual";

export type FactOverrideValue = string | number | boolean | null;

/**
 * Presentation components keep a reference to their Facts preset instead of
 * copying generated values. Individual authored exceptions live in overrides,
 * so untouched fields continue to follow Facts.
 */
export interface ComponentFactBinding {
  presetId: string;
  mode: FactBindingMode;
  overrides: Record<string, FactOverrideValue>;
}

/** Canonical P0 component discriminators (Checkpoint 2B). */
export type FullCutFillComponentType =
  | "heading"
  | "narrative"
  | "note"
  | "finding"
  | "recommendation"
  | "figure"
  | "project_summary"
  | "volume_summary"
  | "mass_balance_summary"
  | "earthwork_movement_flow"
  | "earthwork_balance_overview"
  | "boq_summary"
  | "station_table"
  | "interval_volume_chart"
  | "ranked_interval_list"
  | "haul_plan_table"
  | "truck_trip_table"
  | "truck_type_comparison"
  | "stat_card_group"
  | "data_table"
  | "segmented_timeline"
  | "interval_classification_table"
  | "process_flow"
  | "text_panel"
  | "image_pair"
  | "signature_table"
  | "deliverable_item"
  | "attachment_link_row"
  | "page_break";

export type FigureDisplayMode = "full" | "contain";
export type FigureCaptionPlacement = "bottom" | "top_left";

export type VolumeSummaryMethods =
  | "average_end_area"
  | "surface_to_surface"
  | "both"
  | "boq_lidar_comparison";

export type VolumeSummaryMetric =
  | "all"
  | "cut_fill"
  | "cut"
  | "fill"
  | "net";

export type BoqSummaryView =
  | "both"
  | "cut"
  | "fill"
  | "difference"
  | "variance";

export type NetVolumeClassification =
  | "cut"
  | "fill"
  | "balanced"
  | "unspecified";

export interface ComponentSourceMeta {
  tool?: string;
  fileName?: string;
  importedAt?: string;
  note?: string;
}

export interface FullCutFillProjectFacts {
  reportTitle: string;
  coverImageUrl: string;
  coverImageStoragePath: string;
  projectName: string;
  clientName: string;
  highwayNumber: string;
  routeName: string;
  province: string;
  totalDistanceKm: number | null;
  surveyDate: string;
  surveyDateRange: string;
  preparedBy: string;
  flightRestriction: string;
  projectNotes: string;
}

export type FullCutFillSourceCategory =
  | "cad"
  | "station_data"
  | "orthomosaic"
  | "elevation_surface"
  | "point_cloud"
  | "contour"
  | "gcp"
  | "gnss_report"
  | "qa_report"
  | "boq"
  | "media"
  | "other";

export type FullCutFillSourceStatus =
  | "expected"
  | "received"
  | "imported"
  | "reviewed";

export interface FullCutFillSourceDataset {
  id: string;
  category: FullCutFillSourceCategory;
  label: string;
  fileName: string;
  format: string;
  status: FullCutFillSourceStatus;
  note: string;
}

export interface FullCutFillSurveySetup {
  existingSurface: string;
  designSurface: string;
  processingSoftware: string;
  coordinateReferenceSystem: string;
  verticalDatum: string;
  crossSectionIntervalM: number | null;
  volumeUnit: string;
  referenceVolumeMethod: string;
  materialType: string;
  truckType: string;
  truckCapacity: string;
  truckEfficiency: string;
  calculationTruckVolume: string;
}

export interface FullCutFillQualityFacts {
  rmseZM: number | null;
  accuracyClass: string;
  standardReference: string;
  checkpointCount: number | null;
  status: "not_checked" | "passed" | "needs_review" | "failed";
}

export interface FullCutFillSurveySegment {
  id: string;
  label: string;
  /** Chainage string e.g. "3+515.000" — not a numeric value. */
  startStation: string;
  endStation: string;
  distanceKm: number | null;
  startLatitude: number | null;
  startLongitude: number | null;
  endLatitude: number | null;
  endLongitude: number | null;
  /** Station-by-station volume series for this segment. Array order is display order. */
  stationSeries: FullCutFillStationPoint[];
}

/** One row of a segment's station-by-station volume table (report §3.2). */
export interface FullCutFillStationPoint {
  id: string;
  /** Chainage string e.g. "4+250" — not a numeric value. */
  station: string;
  /** Source interval values used by optional Stage 1 automation. */
  intervalCutM3: number | null;
  intervalFillM3: number | null;
  cumCutM3: number | null;
  cumFillM3: number | null;
  intervalVolumeM3: number | null;
  cumNetM3: number | null;
}

export interface FullCutFillVolumeMethodResult {
  cutM3: number | null;
  fillM3: number | null;
  netM3: number | null;
  netClassification: NetVolumeClassification;
}

export interface FullCutFillBoqCutComparison {
  lidarCutM3: number | null;
  boqCutM3: number | null;
  differenceM3: number | null;
}

export interface FullCutFillBoqFillComparison {
  boqFillM3: number | null;
  lidarFillM3: number | null;
  differenceM3: number | null;
}

/** Authoritative project / calculation values — not narrative-only. */
export interface FullCutFillFacts {
  project: FullCutFillProjectFacts;
  sourceDatasets: FullCutFillSourceDataset[];
  surveySetup: FullCutFillSurveySetup;
  surveySegments: FullCutFillSurveySegment[];
  stationCalculationMethod: StationCalculationMethod;
  volumes: {
    averageEndArea: FullCutFillVolumeMethodResult;
    surfaceToSurface: FullCutFillVolumeMethodResult;
  };
  boqComparison: {
    cut: FullCutFillBoqCutComparison;
    fill: FullCutFillBoqFillComparison;
  };
  quality: FullCutFillQualityFacts;
}

export interface FullCutFillSection {
  id: string;
  key: string;
  /** Authored display number (e.g. "01", "1.2", "6.10"). Not auto-derived. */
  numberLabel: string;
  title: string;
  subtitle: string;
  intro: string;
  /** Optional authored hex accent override for all themed content in this section. */
  accentColor: string;
  visible: boolean;
  /** Mirror of array index after normalization. Array order is canonical. */
  order: number;
}

export interface FullCutFillDocumentSettings {
  canvasInitialized: boolean;
  showHeader: boolean;
  showFooter: boolean;
  showPageNumbers: boolean;
  headerPrimaryText: string;
  headerSecondaryText: string;
}

export interface FullCutFillComponentBase {
  id: string;
  sectionId: string;
  order: number;
  width: ComponentWidthVariant;
  visible: boolean;
  origin: ComponentOrigin;
  reviewStatus: ReviewStatus;
  sourceMeta?: ComponentSourceMeta;
  factBinding?: ComponentFactBinding;
}

export interface HeadingContent {
  text: string;
  level: 1 | 2 | 3;
  fontWeight: "normal" | "medium" | "semibold" | "bold";
}

/** Plain multiline narrative — no HTML / rich-text document model. */
export interface NarrativeContent {
  body: string;
}

export interface NoteContent {
  title: string;
  body: string;
  bodyStartsOnNewLine?: boolean;
}

export interface FindingContent {
  title: string;
  body: string;
  /** Optional authored number. Blank uses automatic heading-scoped numbering. */
  numberLabel?: string;
}

export interface RecommendationContent {
  title: string;
  body: string;
  /** Optional authored number. Blank uses automatic heading-scoped numbering. */
  numberLabel?: string;
}

/**
 * Figure asset reference + metadata. `url` normally holds a durable reference;
 * a supported image data URL is allowed transiently (local drafts) and is
 * converted to a durable Storage reference on Supabase save.
 */
export interface FigureContent {
  assetId: string;
  storagePath: string;
  url: string;
  alt: string;
  caption: string;
  figureLabel: string;
  credit: string;
  displayMode: FigureDisplayMode;
  captionPlacement: FigureCaptionPlacement;
  /** Optional authored image-frame height in millimeters. Null uses natural height. */
  frameHeightMm: number | null;
}

export type ProjectSummaryVariant =
  | "project_overview"
  | "survey_scope"
  | "earthwork_distribution";

export interface ProjectSummaryFigure {
  id: string;
  segmentId: string;
  figure: FigureContent;
}

/** Labels/layout are authored; project and survey values remain derived from Facts. */
export interface ProjectSummaryContent {
  heading: string;
  variant: ProjectSummaryVariant;
  /** Optional, independently resizable images associated with survey segments. */
  figures: ProjectSummaryFigure[];
}

export interface VolumeSummaryContent {
  methods: VolumeSummaryMethods;
  metric: VolumeSummaryMetric;
}

export interface MassBalanceSummaryContent {
  segmentId: string;
  heading?: string;
  subheading?: string;
  cutLabel?: string;
  fillLabel?: string;
  netLabel?: string;
}

export interface EarthworkMovementFlowContent {
  cutTitle?: string;
  cutDescription?: string;
  movementTitle?: string;
  movementDescription?: string;
  fillTitle?: string;
  fillDescription?: string;
}

export interface EarthworkBalanceOverviewContent {
  title?: string;
  body?: string;
  cutLabel?: string;
  fillLabel?: string;
  netLabel?: string;
}

/** Derived at render time from facts.boqComparison — no copied values. */
export interface BoqSummaryContent {
  view: BoqSummaryView;
}

export interface TableSizingContent {
  columnWidthsPercent: number[];
  headerColumnWidthsPercent: number[];
  headerHeightPx: number;
  rowHeightPx: number;
  decimalPlaces: number;
}

/**
 * References one facts.surveySegments entry by id; the table rows themselves
 * are derived at render time from that segment's stationSeries — no copied
 * values. An empty/unresolved segmentId renders as a placeholder.
 */
export interface StationTableContent {
  segmentId: string;
  sizing?: Partial<TableSizingContent>;
}

/**
 * References one facts.surveySegments entry by id; plotted points are derived
 * at render time from that segment's stationSeries (station vs. interval
 * volume) — no copied values. An empty/unresolved segmentId renders as a
 * placeholder.
 */
export interface IntervalVolumeChartContent {
  segmentId: string;
  title?: string;
}

export type RankedIntervalMetric = "cut" | "fill";

/**
 * Top-N station-to-station intervals ranked by cut or fill volume, pooled
 * across all facts.surveySegments and derived at render time from consecutive
 * cumCutM3/cumFillM3 differences within each segment — no copied values.
 */
export interface RankedIntervalListContent {
  metric: RankedIntervalMetric;
  heading?: string;
}

export interface HaulPlanTableContent {
  segmentId: string;
  rowCount?: number;
}

export type TruckTripVolumeMethod =
  | "average_end_area"
  | "surface_to_surface";

export type StationCalculationMethod = TruckTripVolumeMethod | "both";

export interface TruckTripTableContent {
  truckType: string;
  capacityM3: number | null;
  volumeMethod: TruckTripVolumeMethod;
}

export interface TruckTypeComparisonContent {
  volumeMethod: TruckTripVolumeMethod;
}

export interface StatCardItem {
  id: string;
  label: string;
  value: string;
  unit: string;
  tag: string;
  tone: "neutral" | "cut" | "fill" | "accent";
}

export interface StatCardGroupContent {
  heading?: string;
  subheading?: string;
  cards: StatCardItem[];
}

export type DataTableVisualStyle =
  | "standard"
  | "key_value"
  | "calculation_methodology"
  | "accuracy_badge_summary"
  | "segment_volume"
  | "method_comparison";

export interface GenericDataTableContent {
  title: string;
  columns: string[];
  rows: string[][];
  totalsRow: string[];
  showTotals: boolean;
  sortable: boolean;
  style?: DataTableVisualStyle;
  methodologyVariant?: "setup" | "reference_volume";
  sizing?: Partial<TableSizingContent>;
}

export interface TimelineSegment {
  id: string;
  label: string;
  startStation: string;
  endStation: string;
  classification: "cut" | "fill" | "balanced";
}

export interface SegmentedTimelineContent {
  segmentId: string;
  segments: TimelineSegment[];
  deriveFromFacts: boolean;
}

export interface IntervalClassificationTableContent {
  segmentId: string;
}

export interface ProcessFlowNode {
  id: string;
  label: string;
  description: string;
}

export interface ProcessFlowContent {
  title: string;
  nodes: ProcessFlowNode[];
}

export interface TextPanelContent {
  title: string;
  body: string;
}

export interface ImagePairContent {
  images: FigureContent[];
  widths: number[];
  frameHeightPx: number;
  pairCaption: string;
}

/**
 * Authored directly on the component (not derived from Facts) — sign-off
 * records aren't project facts. `groupLabel` clusters consecutive rows under
 * one sub-heading (e.g. "Prepared by", "Reviewed / Approved by",
 * "Certified by"); blank groups render without a sub-heading. Text only —
 * `signature` stores an editable sign-off/status value; blank rows render a
 * signature line in the report.
 */
export interface FullCutFillSignatureRow {
  id: string;
  groupLabel: string;
  name: string;
  role: string;
  signature: string;
  date: string;
}

export interface SignatureTableContent {
  rows: FullCutFillSignatureRow[];
}

/**
 * One deliverable/attachment entry (report §06) — title, description, and an
 * optional link. Authored directly on the component, one instance per item.
 * `thumbnailUrl` accepts the same local draft image formats as figures and is
 * converted to durable Storage during Supabase saves.
 */
export interface DeliverableItemContent {
  title: string;
  description: string;
  linkLabel: string;
  linkUrl: string;
  thumbnailUrl: string;
}

export interface AttachmentLinkRowContent {
  label: string;
  linkLabel: string;
  linkUrl: string;
}

export interface PageBreakContent {
  /** Explicit soft break marker; no page number or coordinates. */
  reason?: string;
}

export type FullCutFillComponent =
  | (FullCutFillComponentBase & {
      type: "heading";
      content: HeadingContent;
    })
  | (FullCutFillComponentBase & {
      type: "narrative";
      content: NarrativeContent;
    })
  | (FullCutFillComponentBase & {
      type: "note";
      content: NoteContent;
    })
  | (FullCutFillComponentBase & {
      type: "finding";
      content: FindingContent;
    })
  | (FullCutFillComponentBase & {
      type: "recommendation";
      content: RecommendationContent;
    })
  | (FullCutFillComponentBase & {
      type: "figure";
      content: FigureContent;
    })
  | (FullCutFillComponentBase & {
      type: "project_summary";
      content: ProjectSummaryContent;
    })
  | (FullCutFillComponentBase & {
      type: "volume_summary";
      content: VolumeSummaryContent;
    })
  | (FullCutFillComponentBase & {
      type: "mass_balance_summary";
      content: MassBalanceSummaryContent;
    })
  | (FullCutFillComponentBase & {
      type: "earthwork_movement_flow";
      content: EarthworkMovementFlowContent;
    })
  | (FullCutFillComponentBase & {
      type: "earthwork_balance_overview";
      content: EarthworkBalanceOverviewContent;
    })
  | (FullCutFillComponentBase & {
      type: "boq_summary";
      content: BoqSummaryContent;
    })
  | (FullCutFillComponentBase & {
      type: "station_table";
      content: StationTableContent;
    })
  | (FullCutFillComponentBase & {
      type: "interval_volume_chart";
      content: IntervalVolumeChartContent;
    })
  | (FullCutFillComponentBase & {
      type: "ranked_interval_list";
      content: RankedIntervalListContent;
    })
  | (FullCutFillComponentBase & {
      type: "haul_plan_table";
      content: HaulPlanTableContent;
    })
  | (FullCutFillComponentBase & {
      type: "truck_trip_table";
      content: TruckTripTableContent;
    })
  | (FullCutFillComponentBase & {
      type: "truck_type_comparison";
      content: TruckTypeComparisonContent;
    })
  | (FullCutFillComponentBase & {
      type: "stat_card_group";
      content: StatCardGroupContent;
    })
  | (FullCutFillComponentBase & {
      type: "data_table";
      content: GenericDataTableContent;
    })
  | (FullCutFillComponentBase & {
      type: "segmented_timeline";
      content: SegmentedTimelineContent;
    })
  | (FullCutFillComponentBase & {
      type: "interval_classification_table";
      content: IntervalClassificationTableContent;
    })
  | (FullCutFillComponentBase & {
      type: "process_flow";
      content: ProcessFlowContent;
    })
  | (FullCutFillComponentBase & {
      type: "text_panel";
      content: TextPanelContent;
    })
  | (FullCutFillComponentBase & {
      type: "image_pair";
      content: ImagePairContent;
    })
  | (FullCutFillComponentBase & {
      type: "signature_table";
      content: SignatureTableContent;
    })
  | (FullCutFillComponentBase & {
      type: "deliverable_item";
      content: DeliverableItemContent;
    })
  | (FullCutFillComponentBase & {
      type: "attachment_link_row";
      content: AttachmentLinkRowContent;
    })
  | (FullCutFillComponentBase & {
      type: "page_break";
      content: PageBreakContent;
    });

export interface FullCutFillReportData {
  schemaVersion: 1;
  facts: FullCutFillFacts;
  sections: FullCutFillSection[];
  components: FullCutFillComponent[];
  document: FullCutFillDocumentSettings;
}
