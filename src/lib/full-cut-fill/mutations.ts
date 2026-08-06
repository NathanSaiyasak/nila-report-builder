/**
 * Pure Full Cut & Fill section/component mutation helpers (Checkpoint 2C).
 *
 * Contract:
 * - Never mutate inputs.
 * - Successful ops return a new root; no-ops return the same root reference.
 * - Do not call normalizeFullCutFillData or any persistence layer.
 * - Array order is canonical; rewrite order fields after structural changes.
 */

import { allocateFullCutFillId, createFullCutFillId } from "./defaults";
import type {
  ComponentOrigin,
  ComponentFactBinding,
  ComponentSourceMeta,
  ComponentWidthVariant,
  AttachmentLinkRowContent,
  DeliverableItemContent,
  EarthworkBalanceOverviewContent,
  FigureCaptionPlacement,
  FigureContent,
  FigureDisplayMode,
  GenericDataTableContent,
  HaulPlanTableContent,
  FindingContent,
  EarthworkMovementFlowContent,
  FullCutFillComponent,
  FullCutFillComponentType,
  FullCutFillReportData,
  FullCutFillSection,
  HeadingContent,
  IntervalClassificationTableContent,
  MassBalanceSummaryContent,
  NarrativeContent,
  NoteContent,
  ImagePairContent,
  PageBreakContent,
  RankedIntervalMetric,
  RecommendationContent,
  ReviewStatus,
  ProcessFlowContent,
  ProjectSummaryContent,
  ProjectSummaryVariant,
  SegmentedTimelineContent,
  SignatureTableContent,
  StatCardGroupContent,
  TableSizingContent,
  TextPanelContent,
  TruckTripTableContent,
  TruckTypeComparisonContent,
  VolumeSummaryMethods,
  VolumeSummaryMetric,
  BoqSummaryView,
} from "./types";
import {
  createComponentFactBinding,
  inferFactPresetId,
} from "./component-bindings";
import {
  inferDataTableVisualStyle,
  isDataTableVisualStyle,
} from "./data-table-style";

// ---------------------------------------------------------------------------
// Public input types
// ---------------------------------------------------------------------------

export interface FullCutFillSectionCreateInput {
  title: string;
  key?: string;
  numberLabel?: string;
  subtitle?: string;
  intro?: string;
  accentColor?: string;
  visible?: boolean;
}

export type FullCutFillSectionUpdatePatch = {
  key?: string;
  numberLabel?: string;
  title?: string;
  subtitle?: string;
  intro?: string;
  accentColor?: string;
};

type ComponentCreateBase = {
  width?: ComponentWidthVariant;
  visible?: boolean;
  origin?: ComponentOrigin;
  reviewStatus?: ReviewStatus;
  sourceMeta?: ComponentSourceMeta;
  factBinding?: ComponentFactBinding;
};

/** Type-safe create input: discriminant + content; no id / sectionId / order. */
export type FullCutFillComponentCreateInput =
  | (ComponentCreateBase & { type: "heading"; content: HeadingContent })
  | (ComponentCreateBase & { type: "narrative"; content: NarrativeContent })
  | (ComponentCreateBase & { type: "note"; content: NoteContent })
  | (ComponentCreateBase & { type: "finding"; content: FindingContent })
  | (ComponentCreateBase & {
      type: "recommendation";
      content: RecommendationContent;
    })
  | (ComponentCreateBase & { type: "figure"; content: Partial<FigureContent> })
  | (ComponentCreateBase & {
      type: "project_summary";
      content?: Partial<ProjectSummaryContent>;
    })
  | (ComponentCreateBase & {
      type: "volume_summary";
      content?: {
        methods?: VolumeSummaryMethods;
        metric?: VolumeSummaryMetric;
      };
    })
  | (ComponentCreateBase & {
      type: "mass_balance_summary";
      content?: Partial<MassBalanceSummaryContent>;
    })
  | (ComponentCreateBase & {
      type: "earthwork_movement_flow";
      content?: Partial<EarthworkMovementFlowContent>;
    })
  | (ComponentCreateBase & {
      type: "earthwork_balance_overview";
      content?: Partial<EarthworkBalanceOverviewContent>;
    })
  | (ComponentCreateBase & {
      type: "boq_summary";
      content?: { view?: BoqSummaryView };
    })
  | (ComponentCreateBase & {
      type: "station_table";
      content?: { segmentId?: string; sizing?: Partial<TableSizingContent> };
    })
  | (ComponentCreateBase & {
      type: "interval_volume_chart";
      content?: { segmentId?: string; title?: string };
    })
  | (ComponentCreateBase & {
      type: "ranked_interval_list";
      content?: { metric?: RankedIntervalMetric; heading?: string };
    })
  | (ComponentCreateBase & {
      type: "haul_plan_table";
      content?: Partial<HaulPlanTableContent>;
    })
  | (ComponentCreateBase & {
      type: "truck_trip_table";
      content?: Partial<TruckTripTableContent>;
    })
  | (ComponentCreateBase & {
      type: "truck_type_comparison";
      content?: Partial<TruckTypeComparisonContent>;
    })
  | (ComponentCreateBase & {
      type: "stat_card_group";
      content?: Partial<StatCardGroupContent>;
    })
  | (ComponentCreateBase & {
      type: "data_table";
      content?: Partial<GenericDataTableContent>;
    })
  | (ComponentCreateBase & {
      type: "segmented_timeline";
      content?: Partial<SegmentedTimelineContent>;
    })
  | (ComponentCreateBase & {
      type: "interval_classification_table";
      content?: Partial<IntervalClassificationTableContent>;
    })
  | (ComponentCreateBase & {
      type: "process_flow";
      content?: Partial<ProcessFlowContent>;
    })
  | (ComponentCreateBase & {
      type: "text_panel";
      content?: Partial<TextPanelContent>;
    })
  | (ComponentCreateBase & {
      type: "image_pair";
      content?: Partial<ImagePairContent>;
    })
  | (ComponentCreateBase & {
      type: "signature_table";
      content?: Partial<SignatureTableContent>;
    })
  | (ComponentCreateBase & {
      type: "deliverable_item";
      content: Partial<DeliverableItemContent>;
    })
  | (ComponentCreateBase & {
      type: "attachment_link_row";
      content?: Partial<AttachmentLinkRowContent>;
    })
  | (ComponentCreateBase & { type: "page_break"; content?: PageBreakContent });

type ContentOf<T extends FullCutFillComponentType> = Extract<
  FullCutFillComponent,
  { type: T }
>["content"];

export type FullCutFillComponentUpdatePatch<T extends FullCutFillComponentType> =
  {
    content?: Partial<ContentOf<T>>;
    width?: ComponentWidthVariant;
    visible?: boolean;
    origin?: ComponentOrigin;
    reviewStatus?: ReviewStatus;
    sourceMeta?: ComponentSourceMeta;
    factBinding?: ComponentFactBinding;
  };

// ---------------------------------------------------------------------------
// Internal utilities
// ---------------------------------------------------------------------------

function collectSeenIds(data: FullCutFillReportData): Set<string> {
  const seen = new Set<string>();
  for (const segment of data.facts.surveySegments) {
    if (typeof segment.id === "string" && segment.id) seen.add(segment.id);
  }
  for (const section of data.sections) {
    if (typeof section.id === "string" && section.id) seen.add(section.id);
  }
  for (const component of data.components) {
    if (typeof component.id === "string" && component.id) seen.add(component.id);
  }
  return seen;
}

/**
 * Finite index → clamped into [0, maxInclusive].
 * Non-finite (NaN / ±Infinity) → null (caller treats as no-op).
 */
function clampFiniteIndex(
  index: number | undefined,
  maxInclusive: number,
): number | null {
  if (index === undefined) return maxInclusive;
  if (!Number.isFinite(index)) return null;
  if (index < 0) return 0;
  if (index > maxInclusive) return maxInclusive;
  return Math.trunc(index);
}

function reindexSections(sections: FullCutFillSection[]): FullCutFillSection[] {
  let changed = false;
  const next = sections.map((section, index) => {
    const numberLabel = String(index + 1).padStart(2, "0");
    if (
      section.order === index &&
      section.numberLabel === numberLabel
    ) {
      return section;
    }
    changed = true;
    return { ...section, order: index, numberLabel };
  });
  return changed ? next : sections;
}

/**
 * Rebuild flat components grouped by section array order.
 * Unrecognized/orphan sectionIds are preserved at the end (relative order kept).
 */
function rebuildComponents(
  sections: FullCutFillSection[],
  components: FullCutFillComponent[],
): FullCutFillComponent[] {
  const sectionIds = new Set(sections.map((section) => section.id));
  const buckets = new Map<string, FullCutFillComponent[]>();
  for (const section of sections) {
    buckets.set(section.id, []);
  }
  const orphans: FullCutFillComponent[] = [];

  for (const component of components) {
    const bucket = buckets.get(component.sectionId);
    if (bucket && sectionIds.has(component.sectionId)) {
      bucket.push(component);
    } else {
      orphans.push(component);
    }
  }

  const result: FullCutFillComponent[] = [];
  for (const section of sections) {
    const bucket = buckets.get(section.id) ?? [];
    bucket.forEach((component, index) => {
      if (component.order === index && component.sectionId === section.id) {
        result.push(component);
      } else {
        result.push({ ...component, sectionId: section.id, order: index });
      }
    });
  }

  orphans.forEach((component, index) => {
    if (component.order === index) {
      result.push(component);
    } else {
      result.push({ ...component, order: index });
    }
  });

  return result;
}

function componentsEqualSequence(
  a: FullCutFillComponent[],
  b: FullCutFillComponent[],
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function withSectionsAndComponents(
  data: FullCutFillReportData,
  sections: FullCutFillSection[],
  components: FullCutFillComponent[],
): FullCutFillReportData {
  if (sections === data.sections && components === data.components) {
    return data;
  }
  return {
    ...data,
    sections,
    components,
  };
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function asWidth(value: unknown): ComponentWidthVariant {
  return value === "half" || value === "third" || value === "full"
    ? value
    : "full";
}

function asOrigin(value: unknown): ComponentOrigin {
  return value === "template" ||
    value === "manual" ||
    value === "upload" ||
    value === "import" ||
    value === "system"
    ? value
    : "manual";
}

function asReviewStatus(value: unknown): ReviewStatus {
  return value === "draft" ||
    value === "in_review" ||
    value === "approved" ||
    value === "rejected"
    ? value
    : "draft";
}

function asFigureDisplayMode(value: unknown): FigureDisplayMode {
  return value === "contain" || value === "full" ? value : "full";
}

function asFigureCaptionPlacement(value: unknown): FigureCaptionPlacement {
  return value === "top_left" || value === "bottom" ? value : "bottom";
}

function asRankedIntervalMetric(value: unknown): RankedIntervalMetric {
  return value === "cut" || value === "fill" ? value : "cut";
}

function normalizeSizingPercentages(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  const widths = value
    .map((item) =>
      typeof item === "number" && Number.isFinite(item) ? item : 0,
    )
    .filter((item) => item > 0)
    .map((item) => Math.max(6, item));
  const total = widths.reduce((sum, item) => sum + item, 0);
  if (total <= 0) return [];
  return widths.map((item) => Math.round((item / total) * 1000) / 10);
}

function normalizeTableSizing(
  value: unknown,
): Partial<TableSizingContent> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }
  const raw = value as Partial<TableSizingContent>;
  const sizing: Partial<TableSizingContent> = {};
  const columnWidthsPercent = normalizeSizingPercentages(
    raw.columnWidthsPercent,
  );
  const headerColumnWidthsPercent = normalizeSizingPercentages(
    raw.headerColumnWidthsPercent,
  );
  if (columnWidthsPercent.length) {
    sizing.columnWidthsPercent = columnWidthsPercent;
  }
  if (headerColumnWidthsPercent.length) {
    sizing.headerColumnWidthsPercent = headerColumnWidthsPercent;
  }
  if (typeof raw.headerHeightPx === "number" && Number.isFinite(raw.headerHeightPx)) {
    sizing.headerHeightPx = Math.min(96, Math.max(24, raw.headerHeightPx));
  }
  if (typeof raw.rowHeightPx === "number" && Number.isFinite(raw.rowHeightPx)) {
    sizing.rowHeightPx = Math.min(72, Math.max(22, raw.rowHeightPx));
  }
  if (typeof raw.decimalPlaces === "number" && Number.isFinite(raw.decimalPlaces)) {
    sizing.decimalPlaces = Math.min(4, Math.max(0, Math.round(raw.decimalPlaces)));
  }
  return Object.keys(sizing).length ? sizing : undefined;
}

function asVolumeMethods(value: unknown): VolumeSummaryMethods {
  return value === "average_end_area" ||
    value === "surface_to_surface" ||
    value === "both" ||
    value === "boq_lidar_comparison"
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

function buildNewComponent(
  id: string,
  sectionId: string,
  order: number,
  input: FullCutFillComponentCreateInput,
): FullCutFillComponent {
  const base = {
    id,
    sectionId,
    order,
    width: asWidth(input.width),
    visible: asBoolean(input.visible, true),
    origin: asOrigin(input.origin),
    reviewStatus: asReviewStatus(input.reviewStatus),
    ...(input.sourceMeta ? { sourceMeta: input.sourceMeta } : {}),
  };

  switch (input.type) {
    case "heading": {
      const level = input.content.level;
      return {
        ...base,
        type: "heading",
        content: {
          text: asString(input.content.text),
          level: level === 1 || level === 2 || level === 3 ? level : 1,
          fontWeight: asHeadingFontWeight(input.content.fontWeight),
        },
      };
    }
    case "narrative":
      return {
        ...base,
        type: "narrative",
        content: { body: asString(input.content.body) },
      };
    case "note":
      return {
        ...base,
        type: "note",
        content: {
          title: asString(input.content.title),
          body: asString(input.content.body),
          bodyStartsOnNewLine: input.content.bodyStartsOnNewLine ?? false,
        },
      };
    case "finding":
      return {
        ...base,
        type: "finding",
        content: {
          title: asString(input.content.title),
          body: asString(input.content.body),
          numberLabel: asString(input.content.numberLabel),
        },
      };
    case "recommendation":
      return {
        ...base,
        type: "recommendation",
        content: {
          title: asString(input.content.title),
          body: asString(input.content.body),
          numberLabel: asString(input.content.numberLabel),
        },
      };
    case "figure": {
      const raw = input.content ?? {};
      return {
        ...base,
        type: "figure",
        content: {
          assetId: asString(raw.assetId),
          storagePath: asString(raw.storagePath),
          url: asString(raw.url),
          alt: asString(raw.alt),
          caption: asString(raw.caption),
          figureLabel: asString(raw.figureLabel),
          credit: asString(raw.credit),
          displayMode: asFigureDisplayMode(raw.displayMode),
          captionPlacement: asFigureCaptionPlacement(raw.captionPlacement),
          frameHeightMm:
            typeof raw.frameHeightMm === "number" &&
            Number.isFinite(raw.frameHeightMm)
              ? Math.min(220, Math.max(24, raw.frameHeightMm))
              : null,
        },
      };
    }
    case "project_summary":
      return {
        ...base,
        type: "project_summary",
        content: {
          heading: asString(
            input.content?.heading,
            "1.1 ภาพรวมโครงการและขอบเขตการสำรวจ",
          ),
          variant: asProjectSummaryVariant(input.content?.variant),
          figures: (input.content?.figures ?? []).map((item) => ({
            id: item.id || createFullCutFillId("summary-figure"),
            segmentId: asString(item.segmentId),
            figure: {
              assetId: asString(item.figure?.assetId),
              storagePath: asString(item.figure?.storagePath),
              url: asString(item.figure?.url),
              alt: asString(item.figure?.alt),
              caption: asString(item.figure?.caption),
              figureLabel: asString(item.figure?.figureLabel),
              credit: asString(item.figure?.credit),
              displayMode: asFigureDisplayMode(item.figure?.displayMode),
              captionPlacement: asFigureCaptionPlacement(
                item.figure?.captionPlacement,
              ),
              frameHeightMm:
                typeof item.figure?.frameHeightMm === "number" &&
                Number.isFinite(item.figure.frameHeightMm)
                  ? Math.min(220, Math.max(24, item.figure.frameHeightMm))
                  : null,
            },
          })),
        },
      };
    case "volume_summary":
      {
        const content = {
          methods: asVolumeMethods(input.content?.methods),
          metric:
            input.content?.metric === "cut_fill" ||
            input.content?.metric === "cut" ||
            input.content?.metric === "fill" ||
            input.content?.metric === "net"
              ? input.content.metric
              : "all",
        } as const;
      return {
        ...base,
        factBinding:
          input.factBinding ??
          createComponentFactBinding(
            inferFactPresetId("volume_summary", content),
          ),
        type: "volume_summary",
        content,
      };
      }
    case "mass_balance_summary":
      return {
        ...base,
        factBinding:
          input.factBinding ?? createComponentFactBinding("mass_balance.summary"),
        type: "mass_balance_summary",
        content: {
          segmentId: asString(input.content?.segmentId),
          heading: asString(input.content?.heading),
          subheading: asString(input.content?.subheading),
          cutLabel: asString(input.content?.cutLabel),
          fillLabel: asString(input.content?.fillLabel),
          netLabel: asString(input.content?.netLabel),
        },
      };
    case "earthwork_movement_flow":
      return {
        ...base,
        factBinding:
          input.factBinding ??
          createComponentFactBinding("earthwork.movement_flow"),
        type: "earthwork_movement_flow",
        content: {
          cutTitle: asString(input.content?.cutTitle),
          cutDescription: asString(input.content?.cutDescription),
          movementTitle: asString(input.content?.movementTitle),
          movementDescription: asString(input.content?.movementDescription),
          fillTitle: asString(input.content?.fillTitle),
          fillDescription: asString(input.content?.fillDescription),
        },
      };
    case "earthwork_balance_overview":
      return {
        ...base,
        factBinding:
          input.factBinding ??
          createComponentFactBinding("earthwork.balance_overview"),
        type: "earthwork_balance_overview",
        content: {
          title: asString(input.content?.title),
          body: asString(input.content?.body),
          cutLabel: asString(input.content?.cutLabel),
          fillLabel: asString(input.content?.fillLabel),
          netLabel: asString(input.content?.netLabel),
        },
      };
    case "boq_summary":
      return {
        ...base,
        factBinding:
          input.factBinding ??
          createComponentFactBinding(
            `boq.${
              input.content?.view === "cut" ||
              input.content?.view === "fill" ||
              input.content?.view === "difference" ||
              input.content?.view === "variance"
                ? input.content.view
                : "both"
            }`,
          ),
        type: "boq_summary",
        content: {
          view:
            input.content?.view === "cut" ||
            input.content?.view === "fill" ||
            input.content?.view === "difference" ||
            input.content?.view === "variance"
              ? input.content.view
              : "both",
        },
      };
    case "station_table":
      return {
        ...base,
        type: "station_table",
        content: {
          segmentId: asString(input.content?.segmentId),
          ...(normalizeTableSizing(input.content?.sizing)
            ? { sizing: normalizeTableSizing(input.content?.sizing) }
            : {}),
        },
      };
    case "interval_volume_chart":
      return {
        ...base,
        type: "interval_volume_chart",
        content: { segmentId: asString(input.content?.segmentId) },
      };
    case "ranked_interval_list":
      return {
        ...base,
        type: "ranked_interval_list",
        content: {
          metric: asRankedIntervalMetric(input.content?.metric),
          heading: asString(input.content?.heading),
        },
      };
    case "haul_plan_table": {
      const rowCount = Number(input.content?.rowCount);
      return {
        ...base,
        type: "haul_plan_table",
        content: {
          segmentId: asString(input.content?.segmentId),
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
          truckType: asString(input.content?.truckType),
          capacityM3:
            typeof input.content?.capacityM3 === "number" &&
            Number.isFinite(input.content.capacityM3)
              ? input.content.capacityM3
              : null,
          volumeMethod:
            input.content?.volumeMethod === "average_end_area"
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
            input.content?.volumeMethod === "surface_to_surface"
              ? "surface_to_surface"
              : "average_end_area",
        },
      };
    case "stat_card_group":
      return {
        ...base,
        type: "stat_card_group",
        content: {
          heading: asString(input.content?.heading),
          subheading: asString(input.content?.subheading),
          cards: (input.content?.cards ?? []).map((card) => ({
            id: card.id || createFullCutFillId("stat"),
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
          })),
        },
      };
    case "data_table":
      return {
        ...base,
        type: "data_table",
        content: {
          title: asString(input.content?.title),
          columns: input.content?.columns ?? ["Column 1", "Column 2"],
          rows: input.content?.rows ?? [["", ""]],
          totalsRow: input.content?.totalsRow ?? ["", ""],
          showTotals: input.content?.showTotals === true,
          sortable: input.content?.sortable !== false,
          style: isDataTableVisualStyle(input.content?.style)
            ? input.content.style
            : inferDataTableVisualStyle({
                title: asString(input.content?.title),
                columns: input.content?.columns ?? ["Column 1", "Column 2"],
                rows: input.content?.rows ?? [["", ""]],
                methodologyVariant:
                  input.content?.methodologyVariant === "setup" ||
                  input.content?.methodologyVariant === "reference_volume"
                    ? input.content.methodologyVariant
                    : undefined,
              }),
          ...(input.content?.methodologyVariant === "setup" ||
          input.content?.methodologyVariant === "reference_volume"
            ? { methodologyVariant: input.content.methodologyVariant }
            : {}),
          ...(normalizeTableSizing(input.content?.sizing)
            ? { sizing: normalizeTableSizing(input.content?.sizing) }
            : {}),
        },
      };
    case "segmented_timeline":
      return {
        ...base,
        type: "segmented_timeline",
        content: {
          segmentId: asString(input.content?.segmentId),
          deriveFromFacts: input.content?.deriveFromFacts !== false,
          segments: (input.content?.segments ?? []).map((segment) => ({
            ...segment,
            id: segment.id || createFullCutFillId("timeline"),
          })),
        },
      };
    case "interval_classification_table":
      return {
        ...base,
        type: "interval_classification_table",
        content: { segmentId: asString(input.content?.segmentId) },
      };
    case "process_flow":
      return {
        ...base,
        type: "process_flow",
        content: {
          title: asString(input.content?.title),
          nodes: (input.content?.nodes ?? []).map((node) => ({
            ...node,
            id: node.id || createFullCutFillId("flow"),
          })),
        },
      };
    case "text_panel":
      return {
        ...base,
        type: "text_panel",
        content: {
          title: asString(input.content?.title),
          body: asString(input.content?.body),
        },
      };
    case "image_pair": {
      const emptyFigure: FigureContent = {
        assetId: "",
        storagePath: "",
        url: "",
        alt: "",
        caption: "",
        figureLabel: "",
        credit: "",
        displayMode: "full" as const,
        captionPlacement: "bottom" as const,
        frameHeightMm: null,
      };
      const images =
        input.content?.images && input.content.images.length > 0
          ? input.content.images
          : [emptyFigure, emptyFigure];
      return {
        ...base,
        type: "image_pair",
        content: {
          images: images.map((image) => ({ ...emptyFigure, ...image })),
          widths: input.content?.widths ?? images.map(() => 100 / images.length),
          frameHeightPx: Math.max(80, Number(input.content?.frameHeightPx) || 192),
          pairCaption: asString(input.content?.pairCaption),
        },
      };
    }
    case "signature_table":
      return {
        ...base,
        type: "signature_table",
        content: {
          rows: (input.content?.rows ?? []).map((row) => ({
            ...row,
            id: row.id || createFullCutFillId("sig"),
          })),
        },
      };
    case "deliverable_item":
      return {
        ...base,
        type: "deliverable_item",
        content: {
          title: asString(input.content.title),
          description: asString(input.content.description),
          linkLabel: asString(input.content.linkLabel),
          linkUrl: asString(input.content.linkUrl),
          thumbnailUrl: asString(input.content.thumbnailUrl),
        },
      };
    case "attachment_link_row":
      return {
        ...base,
        type: "attachment_link_row",
        content: {
          label: asString(input.content?.label),
          linkLabel: asString(input.content?.linkLabel),
          linkUrl: asString(input.content?.linkUrl),
        },
      };
    case "page_break":
      return {
        ...base,
        type: "page_break",
        content:
          typeof input.content?.reason === "string"
            ? { reason: input.content.reason }
            : {},
      };
  }
}

function shallowContentEqual(
  a: Record<string, unknown>,
  b: Record<string, unknown>,
): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    if (a[key] !== b[key]) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Section helpers
// ---------------------------------------------------------------------------

/**
 * Add a section. `targetIndex` undefined → append.
 * Non-finite `targetIndex` → no-op (same root reference).
 */
export function addFullCutFillSection(
  data: FullCutFillReportData,
  input: FullCutFillSectionCreateInput,
  targetIndex?: number,
): FullCutFillReportData {
  const insertAt = clampFiniteIndex(targetIndex, data.sections.length);
  if (insertAt === null) return data;

  const seenIds = collectSeenIds(data);
  const id = allocateFullCutFillId("sec", seenIds);

  const section: FullCutFillSection = {
    id,
    key: asString(input.key),
    numberLabel: asString(input.numberLabel),
    title: asString(input.title),
    subtitle: asString(input.subtitle),
    intro: asString(input.intro),
    accentColor: asString(input.accentColor),
    visible: asBoolean(input.visible, true),
    order: insertAt,
  };

  const sections = [
    ...data.sections.slice(0, insertAt),
    section,
    ...data.sections.slice(insertAt),
  ];
  const reindexed = reindexSections(sections);
  const components = rebuildComponents(reindexed, data.components);
  return withSectionsAndComponents(data, reindexed, components);
}

/**
 * Update authored section fields. Cannot change id, order, or visible.
 */
export function updateFullCutFillSection(
  data: FullCutFillReportData,
  sectionId: string,
  patch: FullCutFillSectionUpdatePatch,
): FullCutFillReportData {
  const index = data.sections.findIndex((section) => section.id === sectionId);
  if (index === -1) return data;

  const current = data.sections[index];
  const next: FullCutFillSection = {
    ...current,
    ...(patch.key !== undefined ? { key: asString(patch.key) } : {}),
    ...(patch.numberLabel !== undefined
      ? { numberLabel: asString(patch.numberLabel) }
      : {}),
    ...(patch.title !== undefined ? { title: asString(patch.title) } : {}),
    ...(patch.subtitle !== undefined
      ? { subtitle: asString(patch.subtitle) }
      : {}),
    ...(patch.intro !== undefined ? { intro: asString(patch.intro) } : {}),
    ...(patch.accentColor !== undefined
      ? { accentColor: asString(patch.accentColor) }
      : {}),
    id: current.id,
    order: current.order,
    visible: current.visible,
  };

  if (
    next.key === current.key &&
    next.numberLabel === current.numberLabel &&
    next.title === current.title &&
    next.subtitle === current.subtitle &&
    next.intro === current.intro &&
    next.accentColor === current.accentColor
  ) {
    return data;
  }

  const sections = data.sections.map((section, i) =>
    i === index ? next : section,
  );
  return withSectionsAndComponents(data, sections, data.components);
}

/** Set section visibility explicitly. */
export function setFullCutFillSectionVisibility(
  data: FullCutFillReportData,
  sectionId: string,
  visible: boolean,
): FullCutFillReportData {
  const index = data.sections.findIndex((section) => section.id === sectionId);
  if (index === -1) return data;

  const current = data.sections[index];
  if (current.visible === visible) return data;

  const sections = data.sections.map((section, i) =>
    i === index ? { ...section, visible } : section,
  );
  return withSectionsAndComponents(data, sections, data.components);
}

/**
 * Move a section to a zero-based destination index (clamped).
 * Non-finite targetIndex → no-op.
 */
export function moveFullCutFillSection(
  data: FullCutFillReportData,
  sectionId: string,
  targetIndex: number,
): FullCutFillReportData {
  const fromIndex = data.sections.findIndex(
    (section) => section.id === sectionId,
  );
  if (fromIndex === -1) return data;

  const toIndex = clampFiniteIndex(targetIndex, data.sections.length - 1);
  if (toIndex === null) return data;
  if (toIndex === fromIndex) return data;

  const sections = [...data.sections];
  const [moved] = sections.splice(fromIndex, 1);
  sections.splice(toIndex, 0, moved);

  const reindexed = reindexSections(sections);
  const components = rebuildComponents(reindexed, data.components);
  return withSectionsAndComponents(data, reindexed, components);
}

/**
 * Hard-delete a section and cascade-delete its components.
 */
export function deleteFullCutFillSection(
  data: FullCutFillReportData,
  sectionId: string,
): FullCutFillReportData {
  const fromIndex = data.sections.findIndex(
    (section) => section.id === sectionId,
  );
  if (fromIndex === -1) return data;

  const sections = reindexSections(
    data.sections.filter((section) => section.id !== sectionId),
  );
  const remaining = data.components.filter(
    (component) => component.sectionId !== sectionId,
  );
  const components = rebuildComponents(sections, remaining);
  return withSectionsAndComponents(data, sections, components);
}

// ---------------------------------------------------------------------------
// Component helpers
// ---------------------------------------------------------------------------

/**
 * Add a component to an existing section.
 * Non-finite targetIndex → no-op. Missing section → no-op (no ID allocated).
 */
export function addFullCutFillComponent(
  data: FullCutFillReportData,
  sectionId: string,
  componentInput: FullCutFillComponentCreateInput,
  targetIndex?: number,
): FullCutFillReportData {
  if (!data.sections.some((section) => section.id === sectionId)) {
    return data;
  }

  const inSection = data.components.filter(
    (component) => component.sectionId === sectionId,
  );
  const insertAt = clampFiniteIndex(targetIndex, inSection.length);
  if (insertAt === null) return data;

  const seenIds = collectSeenIds(data);
  const id = allocateFullCutFillId("cmp", seenIds);
  const created = buildNewComponent(id, sectionId, insertAt, componentInput);

  const sectionComponents = [
    ...inSection.slice(0, insertAt),
    created,
    ...inSection.slice(insertAt),
  ];
  const otherComponents = data.components.filter(
    (component) => component.sectionId !== sectionId,
  );
  const merged = [...otherComponents, ...sectionComponents];
  const components = rebuildComponents(data.sections, merged);
  return withSectionsAndComponents(data, data.sections, components);
}

/**
 * Type-safe component update. Runtime type must match `expectedType`.
 */
export function updateFullCutFillComponent<T extends FullCutFillComponentType>(
  data: FullCutFillReportData,
  componentId: string,
  expectedType: T,
  patch: FullCutFillComponentUpdatePatch<T>,
): FullCutFillReportData {
  const index = data.components.findIndex(
    (component) => component.id === componentId,
  );
  if (index === -1) return data;

  const current = data.components[index];
  if (current.type !== expectedType) return data;

  const nextContent = {
    ...current.content,
    ...(patch.content ?? {}),
  } as ContentOf<T>;

  const nextWidth =
    patch.width !== undefined ? asWidth(patch.width) : current.width;
  const nextVisible =
    patch.visible !== undefined
      ? asBoolean(patch.visible, current.visible)
      : current.visible;
  const nextOrigin =
    patch.origin !== undefined ? asOrigin(patch.origin) : current.origin;
  const nextReview =
    patch.reviewStatus !== undefined
      ? asReviewStatus(patch.reviewStatus)
      : current.reviewStatus;
  const nextSourceMeta =
    patch.sourceMeta !== undefined ? patch.sourceMeta : current.sourceMeta;
  const nextFactBinding =
    patch.factBinding !== undefined ? patch.factBinding : current.factBinding;

  const contentChanged = !shallowContentEqual(
    current.content as Record<string, unknown>,
    nextContent as Record<string, unknown>,
  );
  const sourceMetaChanged = nextSourceMeta !== current.sourceMeta;
  const factBindingChanged = nextFactBinding !== current.factBinding;

  if (
    !contentChanged &&
    nextWidth === current.width &&
    nextVisible === current.visible &&
    nextOrigin === current.origin &&
    nextReview === current.reviewStatus &&
    !sourceMetaChanged &&
    !factBindingChanged
  ) {
    return data;
  }

  const updated = {
    ...current,
    type: expectedType,
    content: nextContent,
    width: nextWidth,
    visible: nextVisible,
    origin: nextOrigin,
    reviewStatus: nextReview,
    id: current.id,
    sectionId: current.sectionId,
    order: current.order,
  } as FullCutFillComponent;

  if (nextSourceMeta !== undefined) {
    updated.sourceMeta = nextSourceMeta;
  } else {
    delete (updated as { sourceMeta?: ComponentSourceMeta }).sourceMeta;
  }
  if (nextFactBinding !== undefined) {
    updated.factBinding = nextFactBinding;
  } else {
    delete (updated as { factBinding?: ComponentFactBinding }).factBinding;
  }

  const components = data.components.map((component, i) =>
    i === index ? updated : component,
  );
  return withSectionsAndComponents(data, data.sections, components);
}

/**
 * Move/reorder a component.
 * `targetIndex` is the final within-section index *after* removal from the source.
 * Non-finite targetIndex → no-op.
 */
export function moveFullCutFillComponent(
  data: FullCutFillReportData,
  componentId: string,
  targetSectionId: string,
  targetIndex: number,
): FullCutFillReportData {
  const componentIndex = data.components.findIndex(
    (component) => component.id === componentId,
  );
  if (componentIndex === -1) return data;
  if (!data.sections.some((section) => section.id === targetSectionId)) {
    return data;
  }

  const moving = data.components[componentIndex];
  const sourceSectionId = moving.sectionId;

  const sourceList = data.components.filter(
    (component) => component.sectionId === sourceSectionId,
  );
  const sourcePos = sourceList.findIndex(
    (component) => component.id === componentId,
  );
  if (sourcePos === -1) return data;

  const sameSection = sourceSectionId === targetSectionId;
  const destLength = sameSection
    ? sourceList.length - 1
    : data.components.filter(
        (component) => component.sectionId === targetSectionId,
      ).length;

  const insertAt = clampFiniteIndex(targetIndex, destLength);
  if (insertAt === null) return data;

  if (sameSection && insertAt === sourcePos) {
    return data;
  }

  const without = data.components.filter(
    (component) => component.id !== componentId,
  );

  const destCurrent = without.filter(
    (component) => component.sectionId === targetSectionId,
  );
  const relocated: FullCutFillComponent = {
    ...moving,
    sectionId: targetSectionId,
  };

  const newDest = [
    ...destCurrent.slice(0, insertAt),
    relocated,
    ...destCurrent.slice(insertAt),
  ];

  const others = without.filter(
    (component) => component.sectionId !== targetSectionId,
  );
  const merged = [...others, ...newDest];
  const components = rebuildComponents(data.sections, merged);

  if (componentsEqualSequence(components, data.components)) {
    return data;
  }

  return withSectionsAndComponents(data, data.sections, components);
}

/**
 * Duplicate a component into an ordered position. The copied component keeps
 * authored content and presentation settings but receives a new component ID.
 */
export function duplicateFullCutFillComponent(
  data: FullCutFillReportData,
  componentId: string,
  targetSectionId: string,
  targetIndex: number,
): FullCutFillReportData {
  const source = data.components.find(
    (component) => component.id === componentId,
  );
  if (!source) return data;
  return duplicateFullCutFillComponentSnapshot(
    data,
    source,
    targetSectionId,
    targetIndex,
  );
}

/**
 * Duplicate a component snapshot into an ordered position. This is used by
 * clipboard paste so the copied component can still be pasted after the
 * original source component has been deleted.
 */
export function duplicateFullCutFillComponentSnapshot(
  data: FullCutFillReportData,
  source: FullCutFillComponent,
  targetSectionId: string,
  targetIndex: number,
): FullCutFillReportData {
  if (!data.sections.some((section) => section.id === targetSectionId)) {
    return data;
  }

  const destination = data.components.filter(
    (component) => component.sectionId === targetSectionId,
  );
  const insertAt = clampFiniteIndex(targetIndex, destination.length);
  if (insertAt === null) return data;

  const id = allocateFullCutFillId("cmp", collectSeenIds(data));
  const duplicate: FullCutFillComponent = {
    ...structuredClone(source),
    id,
    sectionId: targetSectionId,
    order: insertAt,
    origin: "manual",
    reviewStatus: "draft",
  };
  const nextDestination = [
    ...destination.slice(0, insertAt),
    duplicate,
    ...destination.slice(insertAt),
  ];
  const others = data.components.filter(
    (component) => component.sectionId !== targetSectionId,
  );
  const components = rebuildComponents(data.sections, [
    ...others,
    ...nextDestination,
  ]);
  return withSectionsAndComponents(data, data.sections, components);
}

/** Delete exactly one component by id. */
export function deleteFullCutFillComponent(
  data: FullCutFillReportData,
  componentId: string,
): FullCutFillReportData {
  if (!data.components.some((component) => component.id === componentId)) {
    return data;
  }

  const remaining = data.components.filter(
    (component) => component.id !== componentId,
  );
  const components = rebuildComponents(data.sections, remaining);
  return withSectionsAndComponents(data, data.sections, components);
}
