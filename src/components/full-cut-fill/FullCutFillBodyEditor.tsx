"use client";

import type { FullCutFillDraftChange } from "@/components/full-cut-fill/FullCutFillFactsEditor";
import { FullCutFillPageHeader } from "@/components/full-cut-fill/FullCutFillPageHeader";
import {
  FullCutFillComponentInspector,
  FullCutFillSectionComponents,
} from "@/components/full-cut-fill/FullCutFillComponentEditor";
import {
  FullCutFillComponentView,
  resolveDataTableContent,
} from "@/components/full-cut-fill/FullCutFillComponentBlocks";
import { normalizeRichTextMarkdown } from "@/components/full-cut-fill/FullCutFillInlineMarkdown";
import type {
  ComponentWidthVariant,
  FullCutFillComponent,
  FullCutFillComponentType,
  FullCutFillFacts,
  FullCutFillReportData,
  FullCutFillSection,
} from "@/lib/full-cut-fill/types";
import {
  addFullCutFillSection,
  addFullCutFillComponent,
  deleteFullCutFillComponent,
  duplicateFullCutFillComponent,
  duplicateFullCutFillComponentSnapshot,
  deleteFullCutFillSection,
  moveFullCutFillSection,
  moveFullCutFillComponent,
  updateFullCutFillComponent,
  updateFullCutFillSection,
} from "@/lib/full-cut-fill/mutations";
import { resolveCalloutNumbers } from "@/lib/full-cut-fill/component-numbering";
import {
  normalizeSectionAccentColor,
  resolveSectionAccent,
  sectionThemeStyle,
} from "@/lib/full-cut-fill/section-theme";
import {
  FULL_CUT_FILL_PALETTE,
  createPaletteComponentInput,
  type FullCutFillPaletteItem,
} from "@/lib/full-cut-fill/component-palette";
import { createFullCutFillId } from "@/lib/full-cut-fill/defaults";
import {
  dataTableUsesVisualHeader,
  resolveDataTableVisualStyle,
} from "@/lib/full-cut-fill/data-table-style";
import {
  useCallback,
  useId,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type DragEvent,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

const BUILDER_TOOLS_MIN_WIDTH = 240;
const BUILDER_TOOLS_DEFAULT_WIDTH = 270;
const BUILDER_TOOLS_MAX_WIDTH = 520;

const inputClassName =
  "w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm text-[#2B2B2B] focus:border-[#0869D8] focus:outline-none focus:ring-1 focus:ring-[#0869D8]";

const labelClassName = "mb-1 block text-sm font-medium text-[#2B2B2B]";

type CopiedComponentPayload = {
  components: FullCutFillComponent[];
};

function countComponentsForSection(
  data: FullCutFillReportData,
  sectionId: string,
): number {
  return data.components.filter((component) => component.sectionId === sectionId)
    .length;
}

function formatComponentCount(count: number): string {
  return count === 1 ? "1 component" : `${count} components`;
}

function sectionDisplayName(section: FullCutFillSection): string {
  const number = section.numberLabel.trim();
  const title = section.title.trim() || "Untitled section";
  return number ? `${number} ${title}` : title;
}

function widgetSpanClass(width: ComponentWidthVariant): string {
  if (width === "half") return "col-span-3";
  if (width === "third") return "col-span-2";
  return "col-span-6";
}

function paletteIcon(type: FullCutFillComponentType): string {
  switch (type) {
    case "heading":
      return "H";
    case "narrative":
      return "¶";
    case "note":
      return "i";
    case "finding":
      return "!";
    case "recommendation":
      return "✓";
    case "project_summary":
      return "▤";
    case "volume_summary":
      return "Σ";
    case "mass_balance_summary":
      return "∑";
    case "earthwork_movement_flow":
      return "⇄";
    case "earthwork_balance_overview":
      return "=";
    case "boq_summary":
      return "%";
    case "stat_card_group":
      return "K";
    case "data_table":
    case "station_table":
    case "haul_plan_table":
    case "truck_trip_table":
      return "▦";
    case "interval_volume_chart":
      return "⌁";
    case "ranked_interval_list":
      return "#";
    case "segmented_timeline":
      return "↔";
    case "interval_classification_table":
      return "▥";
    case "figure":
    case "image_pair":
      return "▧";
    case "process_flow":
      return "→";
    case "text_panel":
      return "T";
    case "signature_table":
      return "✎";
    case "deliverable_item":
    case "attachment_link_row":
      return "↗";
    case "page_break":
      return "↵";
    default:
      return "•";
  }
}

interface PaletteSectionDefinition {
  id: string;
  label: string;
  description: string;
  icon: string;
  itemIds: string[];
}

const PALETTE_SECTIONS: PaletteSectionDefinition[] = [
  {
    id: "text-callouts",
    label: "Text & callouts",
    description: "Headings, narrative, notes, and decisions",
    icon: "T",
    itemIds: [
      "heading",
      "narrative",
      "note",
      "finding",
      "recommendation",
      "text-panel",
    ],
  },
  {
    id: "tables-metrics",
    label: "Tables",
    description: "Manual and data-linked table layouts",
    icon: "▦",
    itemIds: [
      "data-table",
      "station-table",
      "haul-plan-table",
      "interval-classification-table",
      "truck-type-comparison",
    ],
  },
  {
    id: "metrics-summaries",
    label: "Metrics & summaries",
    description: "KPI cards, totals, rankings, and balance blocks",
    icon: "Σ",
    itemIds: [
      "kpi-cards",
      "volume-summary",
      "boq-summary",
      "ranked-intervals",
      "mass-balance",
      "earthwork-movement-flow",
      "earthwork-balance-overview",
      "truck-trips",
    ],
  },
  {
    id: "methodology-tables",
    label: "Methodology & comparisons",
    description: "Calculation setup, segment summaries, and QA",
    icon: "▤",
    itemIds: [
      "project-summary",
      "survey-setup",
      "calculation-summary",
      "segment-volume-summary",
      "segment-summary",
      "method-comparison",
      "classification-table",
      "quality-summary",
    ],
  },
  {
    id: "charts-timelines",
    label: "Charts & timelines",
    description: "Intervals, charts, rankings, and haul planning",
    icon: "⌁",
    itemIds: [
      "mass-haul-chart",
      "cut-fill-timeline",
    ],
  },
  {
    id: "images-media",
    label: "Images & media",
    description: "Figures, photos, and image comparisons",
    icon: "▧",
    itemIds: ["figure", "image-pair"],
  },
  {
    id: "workflow-signoff",
    label: "Workflow & sign-off",
    description: "Processes, approvals, and deliverables",
    icon: "→",
    itemIds: ["process-flow", "signature-table", "deliverable"],
  },
  {
    id: "page-structure",
    label: "Page structure",
    description: "Control report flow without changing section",
    icon: "↵",
    itemIds: ["page-break"],
  },
];

const PALETTE_ITEM_BY_ID = new Map(
  FULL_CUT_FILL_PALETTE.map((item) => [item.id, item]),
);

function paletteItemsForSection(
  section: PaletteSectionDefinition,
  query: string,
): FullCutFillPaletteItem[] {
  return section.itemIds
    .map((itemId) => PALETTE_ITEM_BY_ID.get(itemId))
    .filter((item): item is FullCutFillPaletteItem => Boolean(item))
    .filter(
      (item) =>
        !query ||
        item.label.toLocaleLowerCase().includes(query) ||
        item.description.toLocaleLowerCase().includes(query),
    );
}

interface FullCutFillBodyEditorProps {
  data: FullCutFillReportData;
  onChange: FullCutFillDraftChange;
  canvasActions?: ReactNode;
}

export function FullCutFillBodyEditor({
  data,
  onChange,
  canvasActions,
}: FullCutFillBodyEditorProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);
  const [sidebarMode, setSidebarMode] = useState<
    "components" | "properties"
  >("components");
  const [componentQuery, setComponentQuery] = useState("");
  const [builderToolsWidth, setBuilderToolsWidth] = useState(
    BUILDER_TOOLS_DEFAULT_WIDTH,
  );
  const [workspaceHeight, setWorkspaceHeight] = useState(620);
  const [canvasZoom, setCanvasZoom] = useState(1);
  const [canvasPanX, setCanvasPanX] = useState(0);
  const [duplicateModifierActive, setDuplicateModifierActive] = useState(false);
  const [liveDraggingComponentId, setLiveDraggingComponentId] = useState<
    string | null
  >(null);
  const [editingComponentId, setEditingComponentId] = useState<string | null>(
    null,
  );
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(
    null,
  );
  const [selectedComponentIds, setSelectedComponentIds] = useState<string[]>(
    [],
  );
  const [sectionPageCounts, setSectionPageCounts] = useState<
    Record<string, number>
  >({});
  const [pendingDeleteComponentId, setPendingDeleteComponentId] = useState<
    string | null
  >(null);
  const [copiedComponent, setCopiedComponent] =
    useState<CopiedComponentPayload | null>(null);
  const canvasViewportRef = useRef<HTMLElement | null>(null);
  const canvasScrollRef = useRef<HTMLDivElement | null>(null);
  const canvasStageRef = useRef<HTMLDivElement | null>(null);
  const canvasPositionInitializedRef = useRef(false);
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const builderResizeCleanupRef = useRef<(() => void) | null>(null);
  const canvasZoomAnchorRef = useRef<{
    element: HTMLElement;
    clientX: number;
    clientY: number;
    ratioX: number;
    ratioY: number;
  } | null>(null);
  const pendingSelectionRef = useRef<{
    sectionId: string;
    targetIndex: number;
    type: FullCutFillComponentType;
  } | null>(null);
  const selectedComponent =
    data.components.find((component) => component.id === selectedComponentId) ??
    null;
  const visiblePageCount = data.sections
    .filter((section) => section.visible)
    .reduce((sum, section) => sum + (sectionPageCounts[section.id] ?? 1), 0);
  const pendingDeleteComponent =
    data.components.find(
      (component) => component.id === pendingDeleteComponentId,
    ) ?? null;
  const normalizedQuery = componentQuery.trim().toLocaleLowerCase();
  const visiblePaletteSections = PALETTE_SECTIONS.map((section) => ({
      section,
      items: paletteItemsForSection(section, normalizedQuery),
    }))
    .filter(({ items }) => items.length > 0);
  const matchingComponentCount = visiblePaletteSections.reduce(
    (total, { items }) => total + items.length,
    0,
  );

  useLayoutEffect(() => {
    const anchor = canvasZoomAnchorRef.current;
    canvasZoomAnchorRef.current = null;
    if (!anchor || !anchor.element.isConnected) return;

    const nextRect = anchor.element.getBoundingClientRect();
    const nextX = nextRect.left + nextRect.width * anchor.ratioX;
    const nextY = nextRect.top + nextRect.height * anchor.ratioY;
    const deltaX = nextX - anchor.clientX;
    const deltaY = nextY - anchor.clientY;

    if (canvasScrollRef.current && Math.abs(deltaX) > 0.01) {
      const previousScrollLeft = canvasScrollRef.current.scrollLeft;
      canvasScrollRef.current.scrollLeft += deltaX;
      const consumedDelta =
        canvasScrollRef.current.scrollLeft - previousScrollLeft;
      const remainingDelta = deltaX - consumedDelta;

      // A centered page can be narrower than its viewport, leaving no
      // horizontal scroll range. Pan by the unconsumed amount so the point
      // beneath the cursor still remains stationary in that case.
      if (Math.abs(remainingDelta) > 0.01) {
        setCanvasPanX((currentPan) => currentPan - remainingDelta);
      }
    }
    if (canvasScrollRef.current && Math.abs(deltaY) > 0.01) {
      canvasScrollRef.current.scrollTop += deltaY;
    }
  }, [canvasZoom]);

  useLayoutEffect(() => {
    const workspace = workspaceRef.current;
    if (!workspace) return;

    const syncWorkspaceHeight = () => {
      const top = workspace.getBoundingClientRect().top;
      setWorkspaceHeight(
        Math.max(420, Math.floor(window.innerHeight - Math.max(0, top) - 20)),
      );
    };

    syncWorkspaceHeight();
    window.addEventListener("resize", syncWorkspaceHeight);
    const resizeObserver = new ResizeObserver(syncWorkspaceHeight);
    resizeObserver.observe(workspace);

    return () => {
      window.removeEventListener("resize", syncWorkspaceHeight);
      resizeObserver.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    const scrollContainer = canvasScrollRef.current;
    if (!scrollContainer || canvasPositionInitializedRef.current) return;

    const centerCanvas = () => {
      if (
        canvasPositionInitializedRef.current ||
        scrollContainer.clientWidth === 0 ||
        scrollContainer.clientHeight === 0
      ) {
        return;
      }
      scrollContainer.scrollLeft = Math.max(
        0,
        (scrollContainer.scrollWidth - scrollContainer.clientWidth) / 2,
      );
      scrollContainer.scrollTop = 80;
      canvasPositionInitializedRef.current = true;
    };

    centerCanvas();
    const resizeObserver = new ResizeObserver(centerCanvas);
    resizeObserver.observe(scrollContainer);
    return () => resizeObserver.disconnect();
  }, []);

  const setCanvasZoomAnchor = useCallback((clientX: number, clientY: number) => {
    const target =
      document.elementFromPoint(clientX, clientY);
    const element =
      target?.closest<HTMLElement>(
      "[data-fcf-canvas-page='true']",
      ) ?? canvasStageRef.current;

    if (!element) return;

    const rect = element.getBoundingClientRect();
    canvasZoomAnchorRef.current = {
      element,
      clientX,
      clientY,
      ratioX:
        rect.width > 0
          ? Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
          : 0.5,
      ratioY:
        rect.height > 0
          ? Math.min(1, Math.max(0, (clientY - rect.top) / rect.height))
          : 0.5,
    };
  }, []);

  const setCanvasZoomFromViewportCenter = useCallback(() => {
    const scrollContainer = canvasScrollRef.current;
    if (!scrollContainer) return;
    const rect = scrollContainer.getBoundingClientRect();
    setCanvasZoomAnchor(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
    );
  }, [setCanvasZoomAnchor]);

  const handleCanvasPinchZoom = useCallback((event: WheelEvent) => {
    if (!event.ctrlKey) return;
    if (event.cancelable) event.preventDefault();

    setCanvasZoomAnchor(event.clientX, event.clientY);

    const deltaPixels =
      event.deltaMode === 1
        ? event.deltaY * 16
        : event.deltaMode === 2
          ? event.deltaY * window.innerHeight
          : event.deltaY;
    const boundedDelta = Math.min(120, Math.max(-120, deltaPixels));

    setCanvasZoom((currentZoom) => {
      // Native pinch deltas grow with gesture speed. Applying them
      // exponentially makes slow pinches precise and fast pinches responsive.
      const nextZoom = currentZoom * Math.exp(-boundedDelta * 0.01);
      return Math.min(1.4, Math.max(0.1, Number(nextZoom.toFixed(4))));
    });
  }, [setCanvasZoomAnchor]);

  const zoomCanvasTo = useCallback((nextZoom: number) => {
    setCanvasZoomFromViewportCenter();
    setCanvasZoom(
      Math.min(1.4, Math.max(0.1, Number(nextZoom.toFixed(4)))),
    );
  }, [setCanvasZoomFromViewportCenter]);

  const zoomCanvasBy = useCallback((delta: number) => {
    setCanvasZoomFromViewportCenter();
    setCanvasZoom((currentZoom) =>
      Math.min(1.4, Math.max(0.1, Number((currentZoom + delta).toFixed(2)))),
    );
  }, [setCanvasZoomFromViewportCenter]);

  useEffect(() => {
    const viewport = canvasViewportRef.current;
    if (!viewport) return;

    // React/browser root wheel listeners may be passive, which lets Chrome
    // perform browser-level pinch zoom even after the canvas handles it.
    // An explicit non-passive listener guarantees preventDefault takes effect.
    viewport.addEventListener("wheel", handleCanvasPinchZoom, {
      passive: false,
    });
    return () => {
      viewport.removeEventListener("wheel", handleCanvasPinchZoom);
    };
  }, [handleCanvasPinchZoom]);

  const visibleCanvasInsertionTarget = useCallback((): {
    sectionId: string;
    targetIndex: number;
  } | null => {
    const pages = Array.from(
      document.querySelectorAll<HTMLElement>(
        "[data-fcf-canvas-page='true'][data-fcf-section-id]",
      ),
    );
    const viewportTop = 130;
    const viewportBottom = window.innerHeight;
    const page = pages
      .map((element) => {
        const rect = element.getBoundingClientRect();
        const visibleHeight = Math.max(
          0,
          Math.min(rect.bottom, viewportBottom) -
            Math.max(rect.top, viewportTop),
        );
        return { element, rect, visibleHeight };
      })
      .filter((candidate) => candidate.visibleHeight > 0)
      .sort((left, right) => right.visibleHeight - left.visibleHeight)[0];
    if (!page) return null;

    const sectionId = page.element.dataset.fcfSectionId;
    if (!sectionId) return null;
    const sectionComponents = data.components.filter(
      (component) => component.sectionId === sectionId,
    );
    const pageComponentElements = Array.from(
      page.element.querySelectorAll<HTMLElement>("[data-fcf-component-id]"),
    );
    const focusY =
      Math.max(page.rect.top, viewportTop) + page.visibleHeight / 2;
    const nearestFollowing = pageComponentElements.find(
      (element) => element.getBoundingClientRect().bottom >= focusY,
    );
    const nearestId =
      nearestFollowing?.dataset.fcfComponentId ??
      pageComponentElements.at(-1)?.dataset.fcfComponentId;
    const componentIndex = nearestId
      ? sectionComponents.findIndex((component) => component.id === nearestId)
      : -1;
    const insertAfterLast =
      !nearestFollowing && pageComponentElements.length > 0;

    return {
      sectionId,
      targetIndex:
        componentIndex >= 0
          ? componentIndex + (insertAfterLast ? 1 : 0)
          : Number(page.element.dataset.fcfPageEndIndex ?? 0),
    };
  }, [data.components]);

  useEffect(() => {
    function isEditableTarget(target: EventTarget | null): boolean {
      const element = target as HTMLElement | null;
      return Boolean(
        element?.isContentEditable ||
          element?.closest("input, textarea, select, [contenteditable='true']"),
      );
    }

    function hasActiveTextSelection(): boolean {
      const selection = window.getSelection();
      return Boolean(selection && !selection.isCollapsed && selection.toString());
    }

    function pasteCopiedComponent() {
      if (!copiedComponent) return;
      const sources = copiedComponent.components;
      const source = sources[0];
      if (!source) return;

      const selected = selectedComponentId
        ? data.components.find((component) => component.id === selectedComponentId)
        : null;
      const selectedSectionComponents = selected
        ? data.components.filter(
            (component) => component.sectionId === selected.sectionId,
          )
        : [];
      const selectedIndex = selected
        ? selectedSectionComponents.findIndex(
            (component) => component.id === selected.id,
          )
        : -1;
      const visibleTarget = selected ? null : visibleCanvasInsertionTarget();
      const targetSectionId =
        selected?.sectionId ?? visibleTarget?.sectionId ?? source.sectionId;
      const targetIndex =
        selectedIndex >= 0
          ? selectedIndex + 1
          : visibleTarget?.targetIndex ??
            data.components.filter(
              (component) => component.sectionId === targetSectionId,
            ).length;

      pendingSelectionRef.current = {
        sectionId: targetSectionId,
        targetIndex,
        type: source.type,
      };
      onChange((prev) =>
        sources.reduce(
          (next, copied, offset) =>
            duplicateFullCutFillComponentSnapshot(
              next,
              copied,
              targetSectionId,
              targetIndex + offset,
            ),
          prev,
        ),
      );
    }

    function handleCanvasShortcut(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape" && pendingDeleteComponentId) {
        event.preventDefault();
        setPendingDeleteComponentId(null);
        return;
      }

      const key = event.key.toLocaleLowerCase();
      const commandKey = event.metaKey || event.ctrlKey;
      if (commandKey && key === "c" && selectedComponentId) {
        if (isEditableTarget(event.target) || hasActiveTextSelection()) return;
        const selectedIds =
          selectedComponentIds.length > 0
            ? selectedComponentIds
            : [selectedComponentId];
        const selected = data.components.filter((component) =>
          selectedIds.includes(component.id),
        );
        if (selected.length === 0) return;
        event.preventDefault();
        setCopiedComponent({
          components: structuredClone(selected),
        });
        return;
      }

      if (commandKey && key === "v" && copiedComponent) {
        if (isEditableTarget(event.target)) return;
        event.preventDefault();
        pasteCopiedComponent();
        return;
      }

      if (
        (event.key !== "Backspace" && event.key !== "Delete") ||
        !selectedComponentId ||
        pendingDeleteComponentId
      ) {
        return;
      }

      if (isEditableTarget(event.target)) {
        return;
      }

      event.preventDefault();
      if (selectedComponentIds.length > 1) {
        const ids = new Set(selectedComponentIds);
        onChange((prev) =>
          selectedComponentIds.reduce(
            (next, id) => (ids.has(id) ? deleteFullCutFillComponent(next, id) : next),
            prev,
          ),
        );
        setSelectedComponentId(null);
        setSelectedComponentIds([]);
        setSidebarMode("components");
        return;
      }
      setPendingDeleteComponentId(selectedComponentId);
    }

    window.addEventListener("keydown", handleCanvasShortcut);
    return () => window.removeEventListener("keydown", handleCanvasShortcut);
  }, [
    copiedComponent,
    data.components,
    onChange,
    pendingDeleteComponentId,
    selectedComponentId,
    selectedComponentIds,
    visibleCanvasInsertionTarget,
  ]);

  useEffect(() => {
    const updateModifier = (event: globalThis.KeyboardEvent) => {
      setDuplicateModifierActive(event.altKey || event.ctrlKey);
    };
    const resetModifier = () => setDuplicateModifierActive(false);
    window.addEventListener("keydown", updateModifier);
    window.addEventListener("keyup", updateModifier);
    window.addEventListener("blur", resetModifier);
    return () => {
      window.removeEventListener("keydown", updateModifier);
      window.removeEventListener("keyup", updateModifier);
      window.removeEventListener("blur", resetModifier);
    };
  }, []);

  function addPaletteWidget(item: FullCutFillPaletteItem) {
    const { type } = item;
    const visibleTarget = visibleCanvasInsertionTarget();
    const targetSection = visibleTarget
      ? data.sections.find(
          (section) => section.id === visibleTarget.sectionId,
        )
      :
      (selectedComponent
        ? data.sections.find(
            (section) => section.id === selectedComponent.sectionId,
          )
        : null) ??
      data.sections.find((section) => section.visible) ??
      data.sections[0];
    if (!targetSection) return;
    const targetIndex =
      visibleTarget?.targetIndex ??
      data.components.filter(
        (component) => component.sectionId === targetSection.id,
      ).length;
    pendingSelectionRef.current = {
      sectionId: targetSection.id,
      targetIndex,
      type,
    };
    onChange((prev) =>
      addFullCutFillComponent(
        prev,
        targetSection.id,
        createPaletteComponentInput(type, prev.facts.surveySegments, item.preset),
        targetIndex,
      ),
    );
  }

  function inlineEditorHasFocus(): boolean {
    const activeElement = document.activeElement;
    return (
      activeElement instanceof HTMLElement &&
      activeElement.isContentEditable &&
      activeElement.closest("[data-inline-edit-surface]") !== null
    );
  }

  useEffect(() => {
    const pending = pendingSelectionRef.current;
    if (!pending) return;
    const components = data.components.filter(
      (component) => component.sectionId === pending.sectionId,
    );
    const inserted = components[pending.targetIndex];
    if (inserted?.type === pending.type) {
      setSelectedComponentId(inserted.id);
      setSelectedComponentIds([inserted.id]);
      setSidebarMode("properties");
      pendingSelectionRef.current = null;
    }
  }, [data.components]);

  function dropOnCanvas(
    event: DragEvent<HTMLElement>,
    sectionId: string,
    targetIndex: number,
  ) {
    event.preventDefault();
    event.stopPropagation();
    let fallbackPayload: {
      componentId?: string;
      paletteId?: string;
      componentType?: FullCutFillComponentType;
      duplicate?: boolean;
    } = {};
    try {
      fallbackPayload = JSON.parse(
        event.dataTransfer.getData("text/plain") || "{}",
      ) as typeof fallbackPayload;
    } catch {
      fallbackPayload = {};
    }
    const componentId =
      event.dataTransfer.getData("application/x-nila-component-id") ||
      fallbackPayload.componentId ||
      "";
    const paletteType =
      (event.dataTransfer.getData(
        "application/x-nila-component-type",
      ) as FullCutFillComponentType) || fallbackPayload.componentType;
    const paletteId =
      event.dataTransfer.getData("application/x-nila-palette-id") ||
      fallbackPayload.paletteId ||
      "";
    const shouldDuplicate =
      event.dataTransfer.getData("application/x-nila-duplicate") === "true" ||
      fallbackPayload.duplicate === true;
    const paletteItem = FULL_CUT_FILL_PALETTE.find(
      (item) => item.id === paletteId,
    );
    onChange((prev) => {
      if (componentId) {
        if (
          !shouldDuplicate &&
          selectedComponentIds.length > 1 &&
          selectedComponentIds.includes(componentId)
        ) {
          return selectedComponentIds.reduce(
            (next, id, offset) =>
              moveFullCutFillComponent(next, id, sectionId, targetIndex + offset),
            prev,
          );
        }
        if (shouldDuplicate) {
          return duplicateFullCutFillComponent(
            prev,
            componentId,
            sectionId,
            targetIndex,
          );
        }
        return moveFullCutFillComponent(
          prev,
          componentId,
          sectionId,
          targetIndex,
        );
      }
      if (paletteItem && paletteItem.type === paletteType) {
        pendingSelectionRef.current = {
          sectionId,
          targetIndex,
          type: paletteType,
        };
        return addFullCutFillComponent(
          prev,
          sectionId,
          createPaletteComponentInput(
            paletteType,
            prev.facts.surveySegments,
            paletteItem.preset,
          ),
          targetIndex,
        );
      }
      return prev;
    });
  }

  const handleBuilderToolsResizeStart = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!window.matchMedia("(min-width: 768px)").matches) return;

      event.preventDefault();
      builderResizeCleanupRef.current?.();
      const startX = event.clientX;
      const startWidth = builderToolsWidth;
      const previousCursor = document.body.style.cursor;
      const previousUserSelect = document.body.style.userSelect;

      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";

      const handlePointerMove = (pointerEvent: PointerEvent) => {
        const nextWidth = Math.min(
          BUILDER_TOOLS_MAX_WIDTH,
          Math.max(
            BUILDER_TOOLS_MIN_WIDTH,
            startWidth + pointerEvent.clientX - startX,
          ),
        );
        setBuilderToolsWidth(Math.round(nextWidth));
      };

      const finishResize = () => {
        document.body.style.cursor = previousCursor;
        document.body.style.userSelect = previousUserSelect;
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerup", finishResize);
        window.removeEventListener("pointercancel", finishResize);
        window.removeEventListener("blur", finishResize);
        document.removeEventListener("visibilitychange", handleVisibilityChange);
        builderResizeCleanupRef.current = null;
      };

      const handleVisibilityChange = () => {
        if (document.hidden) finishResize();
      };

      builderResizeCleanupRef.current = finishResize;
      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerup", finishResize, { once: true });
      window.addEventListener("pointercancel", finishResize, { once: true });
      window.addEventListener("blur", finishResize, { once: true });
      document.addEventListener("visibilitychange", handleVisibilityChange);
    },
    [builderToolsWidth],
  );

  useEffect(() => {
    if (document.body.style.cursor === "col-resize") {
      document.body.style.cursor = "";
    }
    if (document.body.style.userSelect === "none") {
      document.body.style.userSelect = "";
    }

    return () => {
      builderResizeCleanupRef.current?.();
    };
  }, []);

  return (
    <div
      ref={workspaceRef}
      className="fcf-body-builder grid items-start gap-4"
      style={
        {
          "--fcf-builder-tools-width": `${builderToolsWidth}px`,
          height: `${workspaceHeight}px`,
        } as CSSProperties
      }
    >
      <div className="fcf-left-workspace relative min-h-0 overflow-visible">
        <div
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label="Resize Builder Tools"
          aria-valuemin={BUILDER_TOOLS_MIN_WIDTH}
          aria-valuemax={BUILDER_TOOLS_MAX_WIDTH}
          aria-valuenow={builderToolsWidth}
          onPointerDown={handleBuilderToolsResizeStart}
          onDoubleClick={() =>
            setBuilderToolsWidth(BUILDER_TOOLS_DEFAULT_WIDTH)
          }
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              setBuilderToolsWidth((width) =>
                Math.max(BUILDER_TOOLS_MIN_WIDTH, width - 16),
              );
            } else if (event.key === "ArrowRight") {
              event.preventDefault();
              setBuilderToolsWidth((width) =>
                Math.min(BUILDER_TOOLS_MAX_WIDTH, width + 16),
              );
            } else if (event.key === "Home") {
              event.preventDefault();
              setBuilderToolsWidth(BUILDER_TOOLS_MIN_WIDTH);
            } else if (event.key === "End") {
              event.preventDefault();
              setBuilderToolsWidth(BUILDER_TOOLS_MAX_WIDTH);
            }
          }}
          className="fcf-builder-tools-resizer absolute -right-[7px] top-0 z-30 hidden h-full w-[14px] cursor-col-resize touch-none items-start justify-center bg-transparent pt-24 md:flex"
          title="Drag to resize · double-click to reset"
        >
          <span
            aria-hidden="true"
            className="flex h-9 w-[14px] items-center justify-center rounded-[7px] border border-[#CBD7E4] bg-white text-[9px] font-bold tracking-[-0.15em] text-[#718096]"
          >
            ⋮
          </span>
        </div>
        <div className="fcf-left-scroll flex h-full min-h-0 flex-col overflow-hidden">
      <aside className="fcf-builder-tools fcf-builder-panel fcf-hidden-scrollbar relative z-20 h-full min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain rounded-[5px] border border-[#CBD7E4] bg-white">
        <div>
        <div className="border-b border-[#E2E8F0] p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-extrabold uppercase tracking-normal text-[#2A6BB5]">
              Builder tools
            </p>
            <span className="text-[10px] font-semibold text-[#94A3B8]">
              {FULL_CUT_FILL_PALETTE.length} tools
            </span>
          </div>
          <div className="fcf-sidebar-tabs mt-3 grid grid-cols-2 bg-[#EEF2F7] p-1">
            <button
              type="button"
              onClick={() => setSidebarMode("components")}
              className={
                sidebarMode === "components"
                  ? "fcf-builder-primary-tab bg-white px-2 py-2 font-bold text-[#1B4F8A]"
                  : "fcf-builder-primary-tab px-2 py-2 font-bold text-[#64748B] hover:text-[#334155]"
              }
            >
              Components
            </button>
            <button
              type="button"
              onClick={() => setSidebarMode("properties")}
              className={
                sidebarMode === "properties"
                  ? "fcf-builder-primary-tab bg-white px-2 py-2 font-bold text-[#1B4F8A]"
                  : "fcf-builder-primary-tab px-2 py-2 font-bold text-[#64748B] hover:text-[#334155]"
              }
            >
              Properties
            </button>
          </div>
        </div>
        {sidebarMode === "components" ? (
          <div>
            <div className="border-b border-[#E2E8F0] bg-white p-3">
              <label className="relative block">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#6F8195]"
                >
                  <circle
                    cx="10.5"
                    cy="10.5"
                    r="5.5"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <path
                    d="m15 15 4 4"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="sr-only">Search components</span>
                <input
                  type="search"
                  value={componentQuery}
                  onChange={(event) => setComponentQuery(event.target.value)}
                  placeholder="Search components…"
                  className="fcf-component-search h-10 w-full rounded-[5px] border border-[#D5DEE8] bg-[#F8FAFC] py-2 pl-9 pr-3 font-medium text-[#334155] outline-none transition focus:border-[#2A6BB5] focus:bg-white focus:ring-1 focus:ring-[#2A6BB5]/15"
                />
              </label>
            </div>
            <div className="divide-y divide-[#E7ECF1]">
              {visiblePaletteSections.map(
                ({ section, items }) => (
                <details
                  key={`${normalizedQuery ? "search" : "browse"}-${section.id}`}
                  open={normalizedQuery ? true : undefined}
                  className="group/palette bg-white last:mb-5"
                >
                  <summary className="flex cursor-pointer list-none items-center gap-2.5 px-3 py-3 transition hover:bg-[#E9EFF5]">
                    <span
                      aria-hidden="true"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-[#EDF4FB] text-[11px] font-bold text-[#2A6BB5]"
                    >
                      {section.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] font-bold leading-[1.2] text-[#334155]">
                        {section.label}
                      </span>
                      <span className="mt-px block truncate text-[9px] leading-[1.2] text-[#8A97A6]">
                        {section.description}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-[14px] leading-none text-[#8A97A6] transition group-open/palette:rotate-90"
                    >
                      ›
                    </span>
                  </summary>
                  <div className="fcf-palette-component-list border-t border-[#EEF1F4] bg-[#FBFCFD] px-2 py-1.5">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        draggable
                        onClick={() => addPaletteWidget(item)}
                        onKeyDown={(event) => {
                          if (event.key !== "Enter" && event.key !== " ") return;
                          event.preventDefault();
                          addPaletteWidget(item);
                        }}
                        onDragStart={(event) => {
                          if (inlineEditorHasFocus()) {
                            event.preventDefault();
                            return;
                          }
                          event.dataTransfer.effectAllowed = "copy";
                          event.dataTransfer.setData(
                            "application/x-nila-component-type",
                            item.type,
                          );
                          event.dataTransfer.setData(
                            "application/x-nila-palette-id",
                            item.id,
                          );
                          event.dataTransfer.setData(
                            "text/plain",
                            JSON.stringify({
                              paletteId: item.id,
                              componentType: item.type,
                            }),
                          );
                          const rect =
                            event.currentTarget.getBoundingClientRect();
                          const dragImage =
                            event.currentTarget.cloneNode(true) as HTMLElement;
                          dragImage.setAttribute("aria-hidden", "true");
                          dragImage.removeAttribute("draggable");
                          Object.assign(dragImage.style, {
                            position: "fixed",
                            left: "-10000px",
                            top: "0",
                            width: `${rect.width}px`,
                            borderRadius: "5px",
                            overflow: "hidden",
                            backgroundColor: "#FFFFFF",
                            boxShadow: "0 6px 18px rgba(15, 23, 42, 0.16)",
                            pointerEvents: "none",
                          });
                          document.body.appendChild(dragImage);
                          event.dataTransfer.setDragImage(
                            dragImage,
                            Math.min(
                              rect.width,
                              Math.max(0, event.clientX - rect.left),
                            ),
                            Math.min(
                              rect.height,
                              Math.max(0, event.clientY - rect.top),
                            ),
                          );
                          window.setTimeout(() => dragImage.remove(), 0);
                        }}
                        className="group/component flex min-w-0 w-full cursor-grab items-center gap-2 rounded-[5px] px-2 py-2 text-left transition hover:bg-white hover:ring-1 hover:ring-[#DCE7F2] active:cursor-grabbing"
                        title={item.description}
                      >
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[3px] border border-[#D5E2EE] bg-white text-[10px] font-bold text-[#2A6BB5]"
                          aria-hidden="true"
                        >
                          {paletteIcon(item.type)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[11px] font-semibold leading-[1.2] text-[#334155] group-hover/component:text-[#1B4F8A]">
                            {item.label}
                          </span>
                          <span className="mt-px line-clamp-2 block text-[9px] leading-[1.25] text-[#8A97A6]">
                            {item.description}
                          </span>
                        </span>
                        <span
                          aria-hidden="true"
                          className="text-[11px] font-bold text-[#8FA0B2] transition group-hover/component:text-[#2A6BB5]"
                        >
                          ＋
                        </span>
                      </div>
                    ))}
                  </div>
                </details>
              ))}
              {normalizedQuery &&
              matchingComponentCount === 0 ? (
                <div className="m-3 rounded-[5px] border border-dashed border-[#CBD5E1] px-3 py-6 text-center">
                  <p className="text-xs font-semibold text-[#475569]">
                    No matching components
                  </p>
                  <p className="mt-1 text-[10px] leading-relaxed text-[#8794A4]">
                    Try a component name, report task, or data type.
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="min-h-full">
            {selectedComponent ? (
              <FullCutFillComponentInspector
                component={selectedComponent}
                data={data}
                onChange={onChange}
                onDelete={() => {
                  setPendingDeleteComponentId(selectedComponent.id);
                }}
              />
            ) : (
              <div className="p-4">
                <p className="text-[10px] font-bold uppercase tracking-normal text-[#008542]">
                  Widget properties
                </p>
                <h3 className="mt-2 text-sm font-bold text-[#2B2B2B]">
                  Select a widget on the paper
                </h3>
                <p className="mt-2 text-xs leading-[1.35] text-[#6B7280]">
                  Edit its content, width, visibility, and position here.
                </p>
              </div>
            )}
          </div>
        )}
        </div>
      </aside>

        </div>
      </div>

      <div className="fcf-body-workspace min-h-0 min-w-0">
      {data.sections.some((section) => section.visible) ? (
        <section
          ref={canvasViewportRef}
          className="fcf-canvas-workspace relative flex min-h-0 flex-col overflow-hidden rounded-[5px] border border-[#334155] bg-[#334155] p-3 sm:p-4"
          onClick={() => {
            setSelectedComponentId(null);
            setSelectedComponentIds([]);
            setEditingComponentId(null);
            setSidebarMode("components");
          }}
        >
          <div className="mb-2 flex min-h-[26px] flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-white">Live A4 canvas</h2>
              <p className="mt-0.5 text-[11px] font-semibold text-[#CBD5E1]">
                {visiblePageCount} {visiblePageCount === 1 ? "page" : "pages"}
              </p>
            </div>
            <div
              className="flex items-center gap-1"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setShowAdvancedSettings(true)}
                className="fcf-canvas-toolbar-button flex h-[26px] items-center rounded-full bg-[#1E293B] px-3 font-bold leading-none text-white transition hover:bg-[#0F172A]"
              >
                Advanced settings
              </button>
              {canvasActions}
            </div>
          </div>
          <div
            ref={canvasScrollRef}
            className="fcf-hidden-scrollbar min-h-0 flex-1 overflow-auto overscroll-contain"
          >
            <div
              ref={canvasStageRef}
              className="fcf-canvas-stage flex flex-col items-center"
              style={{
                gap: `${28 * canvasZoom}px`,
                transform: `translateX(${canvasPanX}px)`,
              }}
            >
              {data.sections
                .filter((section) => section.visible)
                .map((section) => (
                  <EditableA4Section
                    key={section.id}
                    zoom={canvasZoom}
                    section={section}
                    data={data}
                    selectedComponentId={selectedComponentId}
                    selectedComponentIds={selectedComponentIds}
                    editingComponentId={editingComponentId}
                    duplicateModifierActive={duplicateModifierActive}
                    liveDraggingComponentId={liveDraggingComponentId}
                    onLiveDraggingChange={setLiveDraggingComponentId}
                    onEditingChange={(componentId, editing) =>
                      setEditingComponentId(editing ? componentId : null)
                    }
                    onPageCountChange={(count) =>
                      setSectionPageCounts((current) =>
                        current[section.id] === count
                          ? current
                          : { ...current, [section.id]: count },
                      )
                    }
                    onSelect={(componentId, event) => {
                      if (
                        componentId &&
                        (event?.metaKey || event?.ctrlKey || event?.shiftKey)
                      ) {
                        setSelectedComponentId(componentId);
                        setSelectedComponentIds((current) =>
                          current.includes(componentId)
                            ? current.filter((id) => id !== componentId)
                            : [...current, componentId],
                        );
                      } else {
                        setSelectedComponentId(componentId);
                        setSelectedComponentIds(componentId ? [componentId] : []);
                      }
                      if (componentId !== editingComponentId) {
                        setEditingComponentId(null);
                      }
                      setSidebarMode(
                        componentId === null ? "components" : "properties",
                      );
                    }}
                    onDropAt={dropOnCanvas}
                    onChange={onChange}
                  />
              ))}
              {data.sections.length === 0 ? (
                <EditableA4PageScaler zoom={canvasZoom}>
                  <article
                    data-fcf-canvas-page="true"
                    className="relative mx-auto box-border h-[297mm] overflow-hidden bg-white ring-1 ring-black/10"
                    style={{ width: "210mm" }}
                    aria-label="Blank A4 canvas"
                    onClick={() => {
                      setSelectedComponentId(null);
                      setSelectedComponentIds([]);
                      setEditingComponentId(null);
                      setSidebarMode("components");
                    }}
                  />
                </EditableA4PageScaler>
              ) : null}
            </div>
          </div>
          <div
            className="fcf-zoom-control absolute bottom-5 right-5 z-50 flex items-center gap-1"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => zoomCanvasBy(-0.1)}
              disabled={canvasZoom <= 0.1}
              className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-[#1E293B] text-xs font-medium leading-none text-white transition-colors hover:bg-[#334155] disabled:cursor-not-allowed disabled:opacity-35"
              aria-label="Zoom out canvas"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => zoomCanvasTo(1)}
              className="flex h-[26px] w-[76px] items-center justify-center rounded-full bg-[#1E293B] font-bold leading-none text-white transition-colors hover:bg-[#334155]"
              style={{ fontSize: "12px" }}
              aria-label="Reset canvas zoom to 100 percent"
              title="Reset canvas zoom to 100%"
            >
              {Math.round(canvasZoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => zoomCanvasBy(0.1)}
              disabled={canvasZoom >= 1.4}
              className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-[#1E293B] text-sm font-medium leading-none text-white transition-colors hover:bg-[#334155] disabled:cursor-not-allowed disabled:opacity-35"
              aria-label="Zoom in canvas"
            >
              +
            </button>
          </div>
        </section>
      ) : null}

      </div>

      {showAdvancedSettings ? (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-[#0F172A]/45 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowAdvancedSettings(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="advanced-settings-title"
            className="fcf-report-settings flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg bg-white"
          >
            <header className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
              <div>
                <p className="fcf-report-settings-eyebrow font-bold uppercase text-[#2A6BB5]">
                  Report settings
                </p>
                <h2
                  id="advanced-settings-title"
                  className="fcf-report-settings-title mt-1 font-bold text-[#172033]"
                >
                  Advanced section settings
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAdvancedSettings(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1F5F9] text-lg text-[#475569] hover:bg-[#E2E8F0]"
                aria-label="Close advanced section settings"
              >
                ×
              </button>
            </header>
            <div className="fcf-hidden-scrollbar space-y-4 overflow-y-auto bg-[#F8FAFC] p-4">
              <section className="rounded-lg border border-[#DCE4EC] bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="fcf-report-settings-heading font-bold text-[#172033]">
                      Report layout
                    </h3>
                    <p className="fcf-report-settings-help mt-1 text-[#64748B]">
                      Manage sections and page-level display options.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddForm((visible) => !visible)}
                    className="fcf-report-settings-button rounded-lg border border-[#0869D8] px-3 font-bold text-[#0869D8] hover:bg-[#EFF6FF]"
                  >
                    {showAddForm
                      ? "Close section form"
                      : `Add Section ${String(data.sections.length + 1).padStart(2, "0")}`}
                  </button>
                </div>

                {showAddForm ? (
                  <div className="mt-4">
                    <FullCutFillAddSectionForm
                      suggestedNumberLabel={String(
                        data.sections.length + 1,
                      ).padStart(2, "0")}
                      onCancel={() => setShowAddForm(false)}
                      onAdd={(input) => {
                        onChange((prev) =>
                          addFullCutFillSection(prev, input),
                        );
                        setShowAddForm(false);
                      }}
                    />
                  </div>
                ) : null}

                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3 border-t border-[#E5E7EB] pt-4">
                  {(
                    [
                      ["showHeader", "Show page header"],
                      ["showPageNumbers", "Show page numbers"],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center gap-2"
                    >
                      <input
                        type="checkbox"
                        checked={data.document[key]}
                        onChange={(event) =>
                          onChange((prev) => ({
                            ...prev,
                            document: {
                              ...prev.document,
                              [key]: event.target.checked,
                            },
                          }))
                        }
                        className="h-4 w-4 rounded border-[#D1D5DB] text-[#0869D8]"
                      />
                      <span className="fcf-report-settings-label font-medium text-[#2B2B2B]">
                        {label}
                      </span>
                    </label>
                  ))}
                </div>

                <div className="mt-4 grid gap-3 border-t border-[#E5E7EB] pt-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="fcf-report-settings-label mb-1 block font-medium text-[#2B2B2B]">
                      Header first line
                    </span>
                    <input
                      type="text"
                      value={data.document.headerPrimaryText}
                      onChange={(event) =>
                        onChange((prev) => ({
                          ...prev,
                          document: {
                            ...prev.document,
                            headerPrimaryText: event.target.value,
                          },
                        }))
                      }
                      className={inputClassName}
                      placeholder="Auto from Facts"
                    />
                  </label>
                  <label className="block">
                    <span className="fcf-report-settings-label mb-1 block font-medium text-[#2B2B2B]">
                      Header second line
                    </span>
                    <input
                      type="text"
                      value={data.document.headerSecondaryText}
                      onChange={(event) =>
                        onChange((prev) => ({
                          ...prev,
                          document: {
                            ...prev.document,
                            headerSecondaryText: event.target.value,
                          },
                        }))
                      }
                      className={inputClassName}
                      placeholder="Auto from Facts"
                    />
                  </label>
                </div>
              </section>

              {data.sections.map((section, index) => (
                <FullCutFillSectionCard
                  key={section.id}
                  section={section}
                  index={index}
                  totalCount={data.sections.length}
                  data={data}
                  onChange={onChange}
                  showComponents={false}
                  onSectionDrop={(event) => {
                    event.preventDefault();
                    const draggedId = event.dataTransfer.getData(
                      "application/x-nila-section-id",
                    );
                    if (!draggedId) return;
                    onChange((prev) =>
                      moveFullCutFillSection(prev, draggedId, index),
                    );
                  }}
                />
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {pendingDeleteComponent ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0F172A]/35 px-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setPendingDeleteComponentId(null);
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-component-title"
            aria-describedby="delete-component-description"
            className="fcf-warning-modal w-full max-w-sm border border-[#E2E8F0] bg-white p-5"
          >
            <div className="fcf-warning-modal-control flex h-9 w-9 items-center justify-center border border-[#FECACA] bg-[#FEF2F2] text-lg font-bold text-[#C2414B]">
              !
            </div>
            <h2
              id="delete-component-title"
              className="mt-4 text-base font-bold text-[#172033]"
            >
              Delete this component?
            </h2>
            <p
              id="delete-component-description"
              className="mt-2 text-sm leading-relaxed text-[#64748B]"
            >
              The selected {pendingDeleteComponent.type.replaceAll("_", " ")}{" "}
              component will be removed from this report.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDeleteComponentId(null)}
                className="fcf-warning-modal-control border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC]"
              >
                Cancel
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => {
                  const componentId = pendingDeleteComponent.id;
                  onChange((prev) =>
                    deleteFullCutFillComponent(prev, componentId),
                  );
                  setPendingDeleteComponentId(null);
                  setSelectedComponentId(null);
                  setSelectedComponentIds([]);
                  setEditingComponentId(null);
                  setSidebarMode("components");
                }}
                className="fcf-warning-modal-control border border-[#FCA5A5] bg-[#FEE2E2] px-4 py-2 text-sm font-bold text-[#B4232C] hover:bg-[#FECACA]"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Browser-owned text surface. React intentionally renders no text children:
 * contentEditable may remove its last text node while the user is typing, and
 * reconciling that browser-mutated node tree causes React DOM removeChild
 * failures. Values are synchronized imperatively only while the field is not
 * focused.
 */
function escapeEditableHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function markdownToEditableHtml(value: string): string {
  const renderInline = (line: string) =>
    escapeEditableHtml(line).replace(
      /\*\*([^*\n]+)\*\*/g,
      "<strong>$1</strong>",
    );
  const lines = normalizeRichTextMarkdown(value).split("\n");
  const output: string[] = [];
  let listOpen = false;

  lines.forEach((line, index) => {
    if (line.startsWith("- ") || line.startsWith("• ")) {
      if (!listOpen) {
        output.push("<ul>");
        listOpen = true;
      }
      output.push(`<li>${renderInline(line.slice(2))}</li>`);
      return;
    }
    if (listOpen) {
      output.push("</ul>");
      listOpen = false;
    }
    output.push(renderInline(line));
    if (index < lines.length - 1) output.push("<br>");
  });
  if (listOpen) output.push("</ul>");
  return output.join("");
}

function editableNodeToMarkdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
  if (!(node instanceof HTMLElement)) return "";
  if (node.tagName === "BR") return "\n";

  const content = Array.from(node.childNodes)
    .map(editableNodeToMarkdown)
    .join("");
  if (node.tagName === "STRONG" || node.tagName === "B") {
    const withoutNestedMarkers = content.replace(/\*\*/g, "");
    return withoutNestedMarkers
      .split("\n")
      .map((line) => (line ? `**${line}**` : ""))
      .join("\n");
  }
  if (node.tagName === "LI") {
    return `- ${content.replace(/\n+$/, "")}\n`;
  }
  if (node.tagName === "UL" || node.tagName === "OL") {
    return content;
  }
  if (node.tagName === "DIV" || node.tagName === "P") {
    return `${content}\n`;
  }
  return content;
}

function editableElementToMarkdown(element: HTMLElement): string {
  return normalizeRichTextMarkdown(
    Array.from(element.childNodes).map(editableNodeToMarkdown).join(""),
  ).replace(/\n+$/, "");
}

function editableCaretIsAtStart(element: HTMLElement): boolean {
  const selection = window.getSelection();
  if (!selection?.isCollapsed || !selection.anchorNode) return false;
  if (!element.contains(selection.anchorNode)) return false;
  const range = document.createRange();
  range.selectNodeContents(element);
  range.setEnd(selection.anchorNode, selection.anchorOffset);
  return range.toString().length === 0;
}

function CanvasEditableText({
  value,
  onValueChange,
  onEditingChange,
  className,
  ariaLabel,
  placeholder,
  spellCheck = true,
  richText = true,
  editRole,
  onCustomKeyDown,
}: {
  value: string;
  onValueChange: (value: string) => void;
  onEditingChange?: (editing: boolean) => void;
  className: string;
  ariaLabel: string;
  placeholder?: string;
  spellCheck?: boolean;
  richText?: boolean;
  editRole?: string;
  onCustomKeyDown?: (event: ReactKeyboardEvent<HTMLDivElement>) => void;
}) {
  const elementRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const element = elementRef.current;
    if (!element || document.activeElement === element) return;
    if (richText) {
      const html = markdownToEditableHtml(value);
      if (element.innerHTML !== html) element.innerHTML = html;
    } else if (element.innerText !== value) {
      element.innerText = value;
    }
  }, [richText, value]);

  const readValue = (element: HTMLElement) =>
    richText ? editableElementToMarkdown(element) : element.innerText;

  return (
    <div
      ref={elementRef}
      contentEditable
      suppressContentEditableWarning
      spellCheck={spellCheck}
      onFocus={() => onEditingChange?.(true)}
      onInput={(event) => onValueChange(readValue(event.currentTarget))}
      onKeyDown={(event) => {
        onCustomKeyDown?.(event);
        if (event.defaultPrevented) return;
        if (
          richText &&
          (event.key === "Backspace" || event.key === "Delete")
        ) {
          const selection = window.getSelection();
          const anchor =
            selection?.anchorNode instanceof HTMLElement
              ? selection.anchorNode
              : selection?.anchorNode?.parentElement;
          const listItem = anchor?.closest("li");
          if (
            selection?.isCollapsed &&
            listItem &&
            event.currentTarget.contains(listItem)
          ) {
            const beforeCaret = document.createRange();
            beforeCaret.selectNodeContents(listItem);
            beforeCaret.setEnd(
              selection.anchorNode ?? listItem,
              selection.anchorOffset,
            );
            const caretAtStart = beforeCaret.toString().length === 0;
            const emptyItem = (listItem.textContent ?? "").length === 0;
            if (
              (event.key === "Backspace" && caretAtStart) ||
              (event.key === "Delete" && emptyItem)
            ) {
              event.preventDefault();
              document.execCommand("insertUnorderedList", false);
              onValueChange(readValue(event.currentTarget));
              return;
            }
          }
        }
        if (
          richText &&
          event.key === " " &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.altKey
        ) {
          const selection = window.getSelection();
          const anchor = selection?.anchorNode;
          const offset = selection?.anchorOffset ?? 0;
          if (
            selection?.isCollapsed &&
            anchor?.nodeType === Node.TEXT_NODE &&
            event.currentTarget.contains(anchor)
          ) {
            const marker = (anchor.textContent ?? "").slice(0, offset);
            if (marker === "-" || marker === "•") {
              event.preventDefault();
              const markerRange = document.createRange();
              markerRange.setStart(anchor, 0);
              markerRange.setEnd(anchor, offset);
              markerRange.deleteContents();
              document.execCommand("insertUnorderedList", false);
              onValueChange(readValue(event.currentTarget));
              return;
            }
          }
        }
        if (
          richText &&
          (event.metaKey || event.ctrlKey) &&
          event.key.toLocaleLowerCase() === "b"
        ) {
          event.preventDefault();
          document.execCommand("bold", false);
          onValueChange(readValue(event.currentTarget));
        }
      }}
      onBlur={(event) => {
        const nextValue = readValue(event.currentTarget);
        if (!nextValue) event.currentTarget.replaceChildren();
        onValueChange(nextValue);
        const editSurface = event.currentTarget.closest(
          "[data-inline-edit-surface]",
        );
        window.setTimeout(() => {
          if (
            !editSurface ||
            !editSurface.contains(document.activeElement)
          ) {
            onEditingChange?.(false);
          }
        }, 0);
      }}
      onClick={(event) => event.stopPropagation()}
      data-placeholder={placeholder}
      data-edit-role={editRole}
      className={`cursor-text selection:bg-[#B9DCF8] [&_li]:m-0 [&_ul]:m-0 [&_ul]:list-disc [&_ul]:pl-5 empty:before:pointer-events-none empty:before:font-normal empty:before:italic empty:before:text-[#94A3B8] empty:before:content-[attr(data-placeholder)] focus:empty:before:content-[''] ${className}`}
      role="textbox"
      aria-label={ariaLabel}
    />
  );
}

function InlineEditableComponent({
  component,
  facts,
  onChange,
  onEditingChange,
  initialCaretPoint,
  calloutNumber,
}: {
  component: FullCutFillComponent;
  facts: FullCutFillFacts;
  onChange: FullCutFillDraftChange;
  onEditingChange: (editing: boolean) => void;
  initialCaretPoint: { x: number; y: number } | null;
  calloutNumber?: string;
}) {
  const editRootRef = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    if (!initialCaretPoint) return;
    const root = editRootRef.current;
    if (!root) return;

    const frame = requestAnimationFrame(() => {
      const position = document.caretPositionFromPoint?.(
        initialCaretPoint.x,
        initialCaretPoint.y,
      );
      const fallbackRange = (
        document as Document & {
          caretRangeFromPoint?: (x: number, y: number) => Range | null;
        }
      ).caretRangeFromPoint?.(initialCaretPoint.x, initialCaretPoint.y);
      const node = position?.offsetNode ?? fallbackRange?.startContainer ?? null;
      const offset = position?.offset ?? fallbackRange?.startOffset ?? 0;
      const element =
        node instanceof Element ? node : node?.parentElement ?? null;
      const editableFromCaret = element?.closest<HTMLElement>(
        "[contenteditable='true']",
      );
      const editableFromBounds = Array.from(
        root.querySelectorAll<HTMLElement>("[contenteditable='true']"),
      )
        .filter((candidate) => {
          const rect = candidate.getBoundingClientRect();
          return (
            initialCaretPoint.x >= rect.left &&
            initialCaretPoint.x <= rect.right &&
            initialCaretPoint.y >= rect.top &&
            initialCaretPoint.y <= rect.bottom
          );
        })
        .sort((left, right) => {
          const leftRect = left.getBoundingClientRect();
          const rightRect = right.getBoundingClientRect();
          return (
            leftRect.width * leftRect.height -
            rightRect.width * rightRect.height
          );
        })[0];
      const editable =
        editableFromCaret && root.contains(editableFromCaret)
          ? editableFromCaret
          : editableFromBounds;
      if (!editable || !root.contains(editable)) return;

      editable.focus();
      const selection = window.getSelection();
      const range = document.createRange();
      if (
        node?.nodeType === Node.TEXT_NODE &&
        editable.contains(node)
      ) {
        range.setStart(node, Math.min(offset, node.textContent?.length ?? 0));
      } else {
        range.selectNodeContents(editable);
        range.collapse(false);
      }
      range.collapse(true);
      selection?.removeAllRanges();
      selection?.addRange(range);
    });

    return () => cancelAnimationFrame(frame);
  }, [component.id, initialCaretPoint]);

  switch (component.type) {
    case "heading": {
      const sizeClass =
        component.content.level === 1
          ? "text-xl"
          : component.content.level === 2
            ? "text-base"
            : "text-sm";
      const weightClass =
        component.content.fontWeight === "normal"
          ? "font-normal"
          : component.content.fontWeight === "medium"
            ? "font-medium"
            : component.content.fontWeight === "semibold"
              ? "font-semibold"
              : "font-bold";
      return (
        <div
          ref={editRootRef as React.RefObject<HTMLDivElement | null>}
          className="rounded-lg border border-[color-mix(in_srgb,var(--fcf-accent,#0869D8)_24%,white)] bg-white p-4"
        >
          <CanvasEditableText
            value={component.content.text}
            onValueChange={(text) => {
              onChange((prev) =>
                updateFullCutFillComponent(prev, component.id, "heading", {
                  content: { text },
                }),
              );
            }}
            onEditingChange={onEditingChange}
            className={`min-h-[1em] break-words text-[#145C3A] outline-none ${sizeClass} ${weightClass}`}
            ariaLabel="Edit heading on canvas"
            placeholder="Heading"
          />
        </div>
      );
    }
    case "narrative":
      return (
        <div
          ref={editRootRef as React.RefObject<HTMLDivElement | null>}
          className="rounded-lg border border-[color-mix(in_srgb,var(--fcf-accent,#0869D8)_24%,white)] bg-white p-4"
        >
          <CanvasEditableText
            value={component.content.body}
            onValueChange={(body) => {
              onChange((prev) =>
                updateFullCutFillComponent(prev, component.id, "narrative", {
                  content: { body },
                }),
              );
            }}
            onEditingChange={onEditingChange}
            className="min-h-[1em] whitespace-pre-wrap break-words text-sm leading-relaxed text-[#2B2B2B] outline-none"
            ariaLabel="Edit free text on canvas"
            placeholder="Body"
          />
        </div>
      );
    case "note":
    case "finding":
    case "recommendation": {
      const type = component.type;
      const kindLabel =
        type === "note"
          ? "Note"
          : type === "finding"
            ? "Finding"
            : "Recommendation";
      const isNote = type === "note";
      const isFinding = type === "finding";

      return (
        <aside
          ref={editRootRef as React.RefObject<HTMLElement | null>}
          className={
            isNote
              ? "border-l-4 border-[var(--fcf-accent,#00813C)] bg-[#F6F6F6] px-4 py-3"
              : `border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_45%,white)] ${
                  isFinding
                    ? "bg-[color-mix(in_srgb,var(--fcf-accent,#00813C)_6%,white)] p-3"
                    : "bg-[color-mix(in_srgb,var(--fcf-accent,#00813C)_10%,white)]"
                }`
          }
          onFocusCapture={() => onEditingChange(true)}
        >
          <div
            className={
              isNote
                ? "block"
                : isFinding
                  ? "flex items-center gap-2"
                  : "flex items-center gap-2 bg-[color-mix(in_srgb,var(--fcf-accent,#00813C)_25%,white)] px-3 py-2"
            }
          >
            {!isNote ? (
              <span
                className={`flex shrink-0 items-center justify-center font-bold ${
                  isFinding
                    ? "h-5 w-5 rounded-[1px] bg-[var(--fcf-accent,#00813C)] text-[9px] text-white"
                    : "h-5 w-5 rounded-[1px] bg-[var(--fcf-accent,#00813C)] text-[9px] text-white"
                }`}
              >
                {calloutNumber || "1"}
              </span>
            ) : null}
            <CanvasEditableText
              value={component.content.title}
              onValueChange={(title) => {
                const hasLineBreak = /\n/.test(title);
                const nextTitle = isNote
                  ? title.replace(/\n+/g, " ").trimEnd()
                  : title;
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, type, {
                    content: isNote
                      ? {
                          title: nextTitle,
                          bodyStartsOnNewLine:
                            component.content.bodyStartsOnNewLine ||
                            hasLineBreak,
                        }
                      : { title: nextTitle },
                  }),
                );
              }}
              className={`min-h-[1em] break-words font-bold outline-none ${
                isNote
                  ? "block min-w-[4ch] text-sm text-[var(--fcf-accent,#145C3A)]"
                  : isFinding
                    ? "text-[13px] text-[#2E3431]"
                    : "text-[13px] text-[#2E3431]"
              }`}
              ariaLabel={`Edit ${kindLabel} title on canvas`}
              placeholder="Title"
              editRole={isNote ? "note-title" : undefined}
              onCustomKeyDown={
                isNote
                  ? (event) => {
                      if (event.key !== "Enter") return;
                      event.preventDefault();
                      onChange((prev) =>
                        updateFullCutFillComponent(prev, component.id, "note", {
                          content: { bodyStartsOnNewLine: true },
                        }),
                      );
                      window.setTimeout(() => {
                        const bodyElement = editRootRef.current?.querySelector(
                          '[data-edit-role="note-body"]',
                        );
                        if (bodyElement instanceof HTMLElement) {
                          bodyElement.focus();
                          const range = document.createRange();
                          range.selectNodeContents(bodyElement);
                          range.collapse(false);
                          const selection = window.getSelection();
                          selection?.removeAllRanges();
                          selection?.addRange(range);
                        }
                      }, 0);
                    }
                  : undefined
              }
            />
          </div>
          <CanvasEditableText
            value={
              isNote
                ? component.content.body.replace(/^\n+/g, "")
                : component.content.body
            }
            onValueChange={(body) => {
              if (isNote) {
                const hasLeadingLineBreak = /^\n+/.test(body);
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "note", {
                    content: {
                      body: body.replace(/^\n+/g, ""),
                      bodyStartsOnNewLine:
                        component.content.bodyStartsOnNewLine ||
                        hasLeadingLineBreak,
                    },
                  }),
                );
                return;
              }
              onChange((prev) =>
                updateFullCutFillComponent(prev, component.id, type, {
                  content: { body },
                }),
              );
            }}
              className={`min-h-[1em] whitespace-pre-wrap break-words text-[#2B2B2B] outline-none ${
              isNote
                ? "mt-1 block min-w-[4ch] text-sm leading-relaxed"
                : isFinding
                  ? "mt-2 text-[12px] leading-[1.4]"
                  : "px-3 py-2.5 text-[12px] leading-[1.4]"
            }`}
            ariaLabel={`Edit ${kindLabel} body on canvas`}
            placeholder="Body"
            editRole={isNote ? "note-body" : undefined}
            onCustomKeyDown={
              isNote
                ? (event) => {
                    if (
                      event.key === "Enter" &&
                      editableCaretIsAtStart(event.currentTarget)
                    ) {
                      event.preventDefault();
                      onChange((prev) =>
                        updateFullCutFillComponent(prev, component.id, "note", {
                          content: { bodyStartsOnNewLine: true },
                        }),
                      );
                      return;
                    }
                    if (
                      event.key === "Backspace" &&
                      editableCaretIsAtStart(event.currentTarget)
                    ) {
                      onChange((prev) =>
                        updateFullCutFillComponent(prev, component.id, "note", {
                          content: { bodyStartsOnNewLine: false },
                        }),
                      );
                    }
                  }
                : undefined
            }
          />
        </aside>
      );
    }
    case "interval_volume_chart": {
      const segment = facts.surveySegments.find(
        (item) => item.id === component.content.segmentId,
      );
      const title =
        component.content.title?.trim() ||
        `Interval Volume Chart — ${segment?.label.trim() || "Segment"}`;
      return (
        <div ref={editRootRef as React.RefObject<HTMLDivElement | null>}>
          <CanvasEditableText
            value={title}
            onValueChange={(nextTitle) => {
              onChange((prev) =>
                updateFullCutFillComponent(
                  prev,
                  component.id,
                  "interval_volume_chart",
                  {
                    content: { title: nextTitle },
                  },
                ),
              );
            }}
            onEditingChange={onEditingChange}
            className="min-h-[1em] break-words text-sm font-bold text-[#2B2B2B] outline-none"
            ariaLabel="Edit interval chart title on canvas"
            placeholder="Chart title"
            richText={false}
          />
          <div className="pointer-events-none [&>div]:!border-0 [&>div]:!p-0 [&_[data-interval-chart-title='true']]:hidden">
            <FullCutFillComponentView
              component={{ ...component, width: "full" }}
              facts={facts}
              layout="a4"
              calloutNumber={calloutNumber}
            />
          </div>
        </div>
      );
    }
    case "stat_card_group": {
      const updateCard = (
        cardIndex: number,
        key: "label" | "value" | "unit" | "tag",
        value: string,
      ) =>
        onChange((prev) =>
          updateFullCutFillComponent(prev, component.id, "stat_card_group", {
            content: {
              cards: component.content.cards.map((card, index) =>
                index === cardIndex ? { ...card, [key]: value } : card,
              ),
            },
          }),
        );
      const updateGroup = (content: Partial<typeof component.content>) =>
        onChange((prev) =>
          updateFullCutFillComponent(prev, component.id, "stat_card_group", {
            content,
          }),
        );
      const toneClasses = {
        neutral: "text-[#2B2B2B]",
        cut: "text-[#F05B45]",
        fill: "text-[#00813C]",
        accent: "text-[var(--fcf-accent,#374F8D)]",
      };
      return (
        <div
          ref={editRootRef as React.RefObject<HTMLDivElement | null>}
          className="border border-[color-mix(in_srgb,var(--fcf-accent,#845F2F)_35%,white)] bg-[color-mix(in_srgb,var(--fcf-accent,#845F2F)_10%,white)] p-4"
        >
          <CanvasEditableText
            value={component.content.heading ?? ""}
            onValueChange={(heading) => updateGroup({ heading })}
            className="block min-h-[1em] text-[11px] font-bold text-[var(--fcf-accent,#845F2F)] outline-none"
            ariaLabel="Edit KPI group heading on canvas"
            placeholder="Group heading"
          />
          <CanvasEditableText
            value={component.content.subheading ?? ""}
            onValueChange={(subheading) => updateGroup({ subheading })}
            className="mt-1 block min-h-[1em] text-[16px] font-bold leading-tight text-[var(--fcf-accent,#845F2F)] outline-none"
            ariaLabel="Edit KPI group subheading on canvas"
            placeholder="Group subheading"
          />
          <div className={`mt-4 grid gap-3 ${
            component.content.cards.length === 1
              ? "grid-cols-1"
              : component.content.cards.length === 2
                ? "grid-cols-2"
                : "grid-cols-3"
          }`}>
          {component.content.cards.map((card, index) => (
            <div key={card.id} className={`min-h-[68px] bg-white px-3 py-2 text-center ${toneClasses[card.tone]}`}>
              <CanvasEditableText
                value={card.label}
                onValueChange={(value) => updateCard(index, "label", value)}
                className="block min-h-[1em] text-[12px] font-semibold outline-none"
                ariaLabel="Edit KPI label on canvas"
              />
              <div className="mt-1 flex items-baseline justify-center gap-1">
                <CanvasEditableText
                  value={card.value}
                  onValueChange={(value) => updateCard(index, "value", value)}
                  className="min-w-[1em] text-[20px] font-bold leading-tight outline-none"
                  ariaLabel="Edit KPI value on canvas"
                />
                <CanvasEditableText
                  value={card.unit}
                  onValueChange={(value) => updateCard(index, "unit", value)}
                  className="min-w-[1em] text-[12px] font-medium outline-none"
                  ariaLabel="Edit KPI unit on canvas"
                />
              </div>
              {card.tag ? (
                <CanvasEditableText
                  value={card.tag}
                  onValueChange={(value) => updateCard(index, "tag", value)}
                  className="mt-2 inline-block bg-white/70 px-2 py-0.5 text-xs font-semibold outline-none"
                  ariaLabel="Edit KPI tag on canvas"
                />
              ) : null}
            </div>
          ))}
          </div>
        </div>
      );
    }
    case "data_table": {
      const updateTable = (
        patch: Partial<typeof component.content>,
      ) =>
        onChange((prev) =>
          updateFullCutFillComponent(prev, component.id, "data_table", {
            content: patch,
          }),
        );
      const tableContent = resolveDataTableContent(component, facts);
      const visualStyle = resolveDataTableVisualStyle(tableContent);
      const isHeaderlessStyle = !dataTableUsesVisualHeader(visualStyle);
      const isSegmentVolumeTable = visualStyle === "segment_volume";
      const isMethodComparisonTable = visualStyle === "method_comparison";
      const columns = editableTableColumns(
        tableContent.columns.length,
        tableContent.sizing?.columnWidthsPercent,
      );
      const headerColumns = columns;
      const headerHeight = editableTableSize(
        tableContent.sizing?.headerHeightPx,
        34,
        24,
        96,
      );
      const rowHeight = editableTableSize(
        tableContent.sizing?.rowHeightPx,
        28,
        22,
        72,
      );

      if (visualStyle === "accuracy_badge_summary") {
        const updateAccuracyRow = (
          labels: string[],
          fallbackLabel: string,
          value: string,
        ) => {
          const rows = tableContent.rows.map((item) => [...item]);
          const rowIndex = rows.findIndex((row) =>
            labels.includes(row[0]?.trim() ?? ""),
          );
          if (rowIndex >= 0) {
            rows[rowIndex][1] = value;
          } else {
            rows.push([fallbackLabel, value]);
          }
          updateTable({ rows });
        };

        const readAccuracyValue = (labels: string[], fallback = "—") => {
          const row = tableContent.rows.find((item) =>
            labels.includes(item[0]?.trim() ?? ""),
          );
          return row?.[1] ?? fallback;
        };

        const badgeLabel = readAccuracyValue(
          ["รายการตรวจสอบ", "ระดับความถูกต้อง"],
          "ASPRS",
        );
        const badgeSubtitle = readAccuracyValue(["ชั้นความถูกต้อง"], "—");
        const badgeRows: Array<{
          label: string;
          labels: string[];
          fallbackLabel: string;
        }> = [
          {
            label: "ค่า RMSEz ที่วัดได้:",
            labels: ["ค่า RMSEz ที่วัดได้", "RMSE Z"],
            fallbackLabel: "RMSE Z",
          },
          {
            label: "ชั้นความถูกต้อง:",
            labels: ["ชั้นความถูกต้อง", "ระดับความถูกต้อง"],
            fallbackLabel: "ชั้นความถูกต้อง",
          },
          {
            label: "มาตรฐานอ้างอิง:",
            labels: ["มาตรฐานอ้างอิง"],
            fallbackLabel: "มาตรฐานอ้างอิง",
          },
          {
            label: "สถานะ:",
            labels: ["สถานะ"],
            fallbackLabel: "สถานะ",
          },
        ];

        return (
          <div
            ref={editRootRef as React.RefObject<HTMLDivElement | null>}
            className="grid min-h-[166px] grid-cols-[38%_1fr] bg-white text-[#2B2B2B]"
          >
            <div className="flex items-center justify-center bg-[color-mix(in_srgb,var(--fcf-accent,#312672)_14%,white)] px-6 py-8 text-center text-[var(--fcf-accent,#312672)]">
              <div>
                <CanvasEditableText
                  value={badgeLabel}
                  onValueChange={(value) =>
                    updateAccuracyRow(
                      ["รายการตรวจสอบ", "ระดับความถูกต้อง"],
                      "รายการตรวจสอบ",
                      value,
                    )
                  }
                  className="block text-[24px] font-extrabold leading-tight outline-none"
                  ariaLabel="Edit accuracy badge label"
                  placeholder="ASPRS"
                />
                <CanvasEditableText
                  value={badgeSubtitle}
                  onValueChange={(value) =>
                    updateAccuracyRow(
                      ["ชั้นความถูกต้อง"],
                      "ชั้นความถูกต้อง",
                      value,
                    )
                  }
                  className="mt-2 block text-[18px] font-bold leading-tight outline-none"
                  ariaLabel="Edit accuracy badge class"
                  placeholder="Class 1"
                />
              </div>
            </div>
            <div className="px-7 py-4">
              <table className="w-full border-collapse text-[16px] leading-tight">
                <tbody>
                  {badgeRows.map((row) => (
                    <tr
                      key={row.fallbackLabel}
                      className="border-b border-[#D5D8D6] align-top"
                    >
                      <th className="w-[42%] px-0 py-2.5 text-left font-bold">
                        {row.label}
                      </th>
                      <td className="px-0 py-2.5">
                        <CanvasEditableText
                          value={readAccuracyValue(row.labels)}
                          onValueChange={(value) =>
                            updateAccuracyRow(row.labels, row.fallbackLabel, value)
                          }
                          className="block min-h-[1em] outline-none"
                          ariaLabel={`Edit ${row.label}`}
                          placeholder="—"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      }

      if (isHeaderlessStyle) {
        const keyValueColumns = editableTableColumns(
          2,
          tableContent.sizing?.columnWidthsPercent?.slice(0, 2),
        );
        return (
          <div ref={editRootRef as React.RefObject<HTMLDivElement | null>} className="bg-white">
            <table className="w-full border-collapse text-[12px]">
              <colgroup>
                {keyValueColumns.map((width, index) => (
                  <col key={index} style={{ width: `${width}%` }} />
                ))}
              </colgroup>
              <tbody>
                {tableContent.rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className="border-b border-[#D5D8D6]" style={{ height: rowHeight }}>
                    {[0, 1].map((columnIndex) => (
                      <td
                        key={columnIndex}
                        className={`px-3 py-2 text-[#2B2B2B] ${
                          columnIndex === 0 ? "w-[47%] font-bold" : ""
                        }`}
                      >
                        <CanvasEditableText
                          value={row[columnIndex] ?? ""}
                          onValueChange={(value) => {
                            const rows = tableContent.rows.map((item) => [...item]);
                            rows[rowIndex][columnIndex] = value;
                            updateTable({ rows });
                          }}
                          className="block min-h-[1em] outline-none"
                          ariaLabel={`Edit methodology row ${rowIndex + 1}, column ${columnIndex + 1}`}
                          placeholder={columnIndex === 0 ? "Label" : "Value"}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      return (
        <div ref={editRootRef as React.RefObject<HTMLDivElement | null>} className="bg-white">
          {tableContent.title ? (
            <CanvasEditableText
              value={tableContent.title}
              onValueChange={(title) => updateTable({ title })}
              className={`mb-3 ${isSegmentVolumeTable ? "text-center text-[13px]" : "text-sm"} font-extrabold text-[var(--fcf-accent,#145C3A)] outline-none`}
              ariaLabel="Edit table title on canvas"
            />
          ) : null}
          <div className={isSegmentVolumeTable ? "overflow-hidden rounded-[5px] border border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_30%,white)]" : undefined}>
            <table
              data-table-resize-target="true"
              className={`w-full border-collapse ${isSegmentVolumeTable ? "text-[11px]" : "text-sm"}`}
            >
              <colgroup>
                {columns.map((width, index) => (
                  <col key={index} style={{ width: `${width}%` }} />
                ))}
              </colgroup>
              <thead>
                <tr className={`border-b ${isMethodComparisonTable ? "border-[#D5D8D6] bg-white text-center" : `border-[var(--fcf-accent,#647789)] ${isSegmentVolumeTable ? "bg-[color-mix(in_srgb,var(--fcf-accent,#00813C)_16%,white)] text-center" : "bg-[color-mix(in_srgb,var(--fcf-accent,#647789)_22%,white)] text-left"}`}`}>
                  {tableContent.columns.map((column, columnIndex) => (
                    <th key={columnIndex} style={{ height: headerHeight, width: `${headerColumns[columnIndex]}%` }} className={`px-2 font-bold leading-tight text-[#2B2B2B] ${isMethodComparisonTable ? "border-r-0 py-2.5 text-[10px]" : `border-r border-[color-mix(in_srgb,var(--fcf-accent,#647789)_20%,white)] last:border-r-0 ${isSegmentVolumeTable ? "py-2.5 text-[10px] uppercase tracking-wide" : "py-2 text-[10px]"}`}`}>
                    <CanvasEditableText
                      value={column}
                      onValueChange={(value) => {
                        const columns = [...tableContent.columns];
                        columns[columnIndex] = value;
                        updateTable({ columns });
                      }}
                      className="block min-h-[1em] outline-none"
                      ariaLabel={`Edit table column ${columnIndex + 1}`}
                      placeholder={`Column ${columnIndex + 1}`}
                    />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableContent.rows.map((row, rowIndex) => (
                  <tr key={rowIndex} style={{ height: rowHeight }} className={`border-b ${isMethodComparisonTable ? "border-[#D5D8D6] bg-white" : `border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_20%,white)] ${isSegmentVolumeTable ? rowIndex % 2 === 0 ? "bg-white" : "bg-[color-mix(in_srgb,var(--fcf-accent,#00813C)_5%,white)]" : "bg-[color-mix(in_srgb,var(--fcf-accent,#00813C)_7%,white)]"}`}`}>
                    {tableContent.columns.map((_, columnIndex) => (
                      <td key={columnIndex} className={`${(isMethodComparisonTable || (isSegmentVolumeTable && columnIndex > 0)) ? "text-center" : ""} px-2 text-[11px] text-[#2B2B2B] ${isMethodComparisonTable ? "border-r-0 py-2" : `border-r border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_18%,white)] last:border-r-0 ${isSegmentVolumeTable ? "py-2.5 tabular-nums" : "py-2"}`}`}>
                      <CanvasEditableText
                        value={row[columnIndex] ?? ""}
                        onValueChange={(value) => {
                          const rows = tableContent.rows.map((item) => [...item]);
                          rows[rowIndex][columnIndex] = value;
                          updateTable({ rows });
                        }}
                        className="block min-h-[1em] outline-none"
                        ariaLabel={`Edit row ${rowIndex + 1}, column ${columnIndex + 1}`}
                        placeholder="Value"
                      />
                      </td>
                    ))}
                  </tr>
                ))}
                {tableContent.showTotals ? (
                  <tr className={`border-t-2 border-[var(--fcf-accent,#00813C)] bg-[color-mix(in_srgb,var(--fcf-accent,#00813C)_20%,white)] font-bold text-[#2B2B2B] ${isSegmentVolumeTable ? "text-[11px]" : ""}`}>
                    {tableContent.columns.map((_, columnIndex) => (
                      <td key={columnIndex} className={`${isSegmentVolumeTable ? "text-center tabular-nums" : ""} px-3 py-2`}>
                      <CanvasEditableText
                        value={tableContent.totalsRow[columnIndex] ?? ""}
                        onValueChange={(value) => {
                          const totalsRow = [...tableContent.totalsRow];
                          totalsRow[columnIndex] = value;
                          updateTable({ totalsRow });
                        }}
                        className="block min-h-[1em] outline-none"
                        ariaLabel={`Edit total column ${columnIndex + 1}`}
                        placeholder={columnIndex === 0 ? "Total" : "Value"}
                      />
                      </td>
                    ))}
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      );
    }
    case "text_panel": {
      const updatePanel = (content: Partial<typeof component.content>) =>
        onChange((prev) =>
          updateFullCutFillComponent(prev, component.id, "text_panel", {
            content,
          }),
        );
      return (
        <div
          ref={editRootRef as React.RefObject<HTMLDivElement | null>}
          className="border border-[color-mix(in_srgb,var(--fcf-accent,#845F2F)_35%,white)] bg-[color-mix(in_srgb,var(--fcf-accent,#845F2F)_8%,white)] text-[#2B2B2B]"
        >
          <div className="bg-[color-mix(in_srgb,var(--fcf-accent,#845F2F)_28%,white)] px-5 py-3">
            <CanvasEditableText
              value={component.content.title}
              onValueChange={(title) => updatePanel({ title })}
              className="block min-h-[1em] text-[16px] font-bold leading-tight outline-none"
              ariaLabel="Edit text panel title on canvas"
              placeholder="หัวข้อ"
            />
          </div>
          <CanvasEditableText
            value={component.content.body}
            onValueChange={(body) => updatePanel({ body })}
            className="block min-h-[4em] whitespace-pre-line px-5 py-4 text-[14px] leading-[1.45] outline-none"
            ariaLabel="Edit text panel body on canvas"
            placeholder="Add panel text."
          />
        </div>
      );
    }
    case "process_flow": {
      const updateNode = (
        nodeIndex: number,
        key: "label" | "description",
        value: string,
      ) =>
        onChange((prev) =>
          updateFullCutFillComponent(prev, component.id, "process_flow", {
            content: {
              nodes: component.content.nodes.map((node, index) =>
                index === nodeIndex ? { ...node, [key]: value } : node,
              ),
            },
          }),
        );
      return (
        <div ref={editRootRef as React.RefObject<HTMLDivElement | null>} className="border border-[color-mix(in_srgb,var(--fcf-accent,#7057A2)_35%,white)] bg-[color-mix(in_srgb,var(--fcf-accent,#7057A2)_8%,white)] p-4">
          {component.content.title ? (
            <CanvasEditableText
              value={component.content.title}
              onValueChange={(title) =>
                onChange((prev) =>
                  updateFullCutFillComponent(prev, component.id, "process_flow", {
                    content: { title },
                  }),
                )
              }
              className="text-sm font-bold text-[#2B2B2B] outline-none"
              ariaLabel="Edit process title on canvas"
            />
          ) : null}
          <div className="mt-4 flex items-stretch gap-2 overflow-x-auto">
            {component.content.nodes.map((node, index) => (
              <div key={node.id} className="flex min-w-0 flex-1 items-center gap-2">
                <div className="min-w-[120px] flex-1 border border-[color-mix(in_srgb,var(--fcf-accent,#7057A2)_42%,white)] bg-[color-mix(in_srgb,var(--fcf-accent,#7057A2)_12%,white)] p-3 text-center">
                  <span className="mx-auto flex h-6 w-6 items-center justify-center bg-[var(--fcf-accent,#7057A2)] text-xs font-bold text-white">{index + 1}</span>
                  <CanvasEditableText value={node.label} onValueChange={(value) => updateNode(index, "label", value)} className="mt-2 block min-h-[1em] text-sm font-bold text-[#2B2B2B] outline-none" ariaLabel={`Edit process step ${index + 1} label`} />
                  <CanvasEditableText value={node.description} onValueChange={(value) => updateNode(index, "description", value)} className="mt-1 block min-h-[1em] text-xs text-[#6B7280] outline-none" ariaLabel={`Edit process step ${index + 1} description`} />
                </div>
                {index < component.content.nodes.length - 1 ? <span className="text-xl text-[var(--fcf-accent,#7057A2)]">→</span> : null}
              </div>
            ))}
          </div>
        </div>
      );
    }
    case "deliverable_item":
      return (
        <div ref={editRootRef as React.RefObject<HTMLDivElement | null>} className="flex items-center justify-between gap-5 border border-[color-mix(in_srgb,var(--fcf-accent,#374F8D)_32%,white)] bg-[color-mix(in_srgb,var(--fcf-accent,#374F8D)_8%,white)] px-4 py-3">
          <div className="min-w-0 flex-1">
            {(["title", "description", "linkLabel"] as const).map((key, index) => (
              <CanvasEditableText
                key={key}
                value={component.content[key]}
                onValueChange={(value) =>
                  onChange((prev) =>
                    updateFullCutFillComponent(prev, component.id, "deliverable_item", {
                      content: { [key]: value },
                    }),
                  )
                }
                className={
                  index === 0
                    ? "block min-h-[1em] text-sm font-bold text-[var(--fcf-accent,#17324D)] outline-none"
                    : index === 1
                      ? "mt-1 block min-h-[1em] text-xs text-[#425466] outline-none"
                      : "mt-2 inline-block min-h-[1em] border-b border-[var(--fcf-accent,#0869D8)] text-sm font-semibold text-[var(--fcf-accent,#0869D8)] outline-none"
                }
                ariaLabel={`Edit deliverable ${key}`}
              />
            ))}
          </div>
        </div>
      );
    case "attachment_link_row":
      return (
        <div
          ref={editRootRef as React.RefObject<HTMLDivElement | null>}
          className="flex items-center justify-between gap-4 border border-[#C7DDF6] bg-[#EEF7FF] px-4 py-2.5 text-sm"
        >
          <CanvasEditableText
            value={component.content.label}
            onValueChange={(value) =>
              onChange((prev) =>
                updateFullCutFillComponent(prev, component.id, "attachment_link_row", {
                  content: { label: value },
                }),
              )
            }
            className="block min-h-[1em] min-w-0 flex-1 break-words font-semibold text-[#1F4E79] outline-none"
            ariaLabel="Edit attachment row text"
          />
          <CanvasEditableText
            value={component.content.linkLabel}
            onValueChange={(value) =>
              onChange((prev) =>
                updateFullCutFillComponent(prev, component.id, "attachment_link_row", {
                  content: { linkLabel: value },
                }),
              )
            }
            className="block min-h-[1em] shrink-0 border-b border-[#0869D8] font-semibold text-[#0869D8] outline-none"
            ariaLabel="Edit attachment link text"
          />
        </div>
      );
    default:
      return (
        <div className="pointer-events-none">
          <FullCutFillComponentView
            component={{ ...component, width: "full" }}
            facts={facts}
            layout="a4"
          />
        </div>
      );
  }
}

function EditableA4PageScaler({
  zoom,
  beforePage,
  children,
}: {
  zoom: number;
  beforePage?: ReactNode;
  children: ReactNode;
}) {
  const pageWidthPx = 794;
  const pageHeightPx = 1123;

  return (
    <div
      className="relative mx-auto"
      style={{
        width: `${pageWidthPx * zoom}px`,
        height: `${pageHeightPx * zoom}px`,
      }}
    >
      {beforePage ? (
        <div
          className="absolute left-0 z-20"
          style={{
            bottom: "calc(100% + 5px)",
            transform: `scale(${zoom})`,
            transformOrigin: "bottom left",
          }}
        >
          {beforePage}
        </div>
      ) : null}
      <div
        className="absolute left-0 top-0"
        style={{
          width: `${pageWidthPx}px`,
          transform: `scale(${zoom})`,
          transformOrigin: "top left",
        }}
      >
        {children}
      </div>
    </div>
  );
}

function editableTableColumns(count: number, widths?: number[]): number[] {
  if (count <= 0) return [];
  const fallback = Array.from({ length: count }, () => 100 / count);
  if (!widths || widths.length !== count) return fallback;
  const clamped = widths.map((width) => Math.max(6, width));
  const total = clamped.reduce((sum, width) => sum + width, 0);
  return total > 0 ? clamped.map((width) => (width / total) * 100) : fallback;
}

function editableTableSize(
  value: number | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;
}

type ResizableTableComponent = Extract<
  FullCutFillComponent,
  { type: "station_table" | "data_table" }
>;

function isResizableTableComponent(
  component: FullCutFillComponent,
): component is ResizableTableComponent {
  return component.type === "station_table" || component.type === "data_table";
}

function tableColumnCount(component: ResizableTableComponent): number {
  if (component.type === "station_table") return 6;
  return isHeaderlessKeyValueTable(component) ? 2 : component.content.columns.length;
}

function isHeaderlessKeyValueTable(component: ResizableTableComponent): boolean {
  return component.type === "data_table"
    ? !dataTableUsesVisualHeader(resolveDataTableVisualStyle(component.content))
    : false;
}

function tableAllowsColumnResize(component: ResizableTableComponent): boolean {
  return component.type !== "data_table"
    || resolveDataTableVisualStyle(component.content) !== "accuracy_badge_summary";
}

function estimateEditableComponentHeight(
  component: FullCutFillComponent,
  facts: FullCutFillFacts,
): number {
  switch (component.type) {
    case "heading":
      return 48;
    case "narrative":
      return Math.max(
        48,
        component.content.body.split("\n").length * 24 +
          Math.ceil(component.content.body.length / 85) * 18,
      );
    case "note":
    case "finding":
    case "recommendation":
      return (
        70 +
        Math.ceil(
          (component.content.title.length + component.content.body.length) / 80,
        ) *
          22
      );
    case "figure":
      return component.content.frameHeightMm !== null
        ? component.content.frameHeightMm * (96 / 25.4) + 64
        : 360;
    case "image_pair":
      return Math.max(180, component.content.frameHeightPx + 90);
    case "project_summary":
      return component.content.variant === "project_overview"
        ? 285
        : component.content.variant === "survey_scope"
          ? 385 + Math.min(2, facts.surveySegments.length) * 70
          : 365;
    case "volume_summary":
      return component.content.methods === "both"
        ? component.content.metric === "all"
          ? 410
          : component.content.metric === "cut_fill"
            ? 300
          : 190
        : 150;
    case "mass_balance_summary":
      return 190;
    case "earthwork_movement_flow":
      return 250;
    case "earthwork_balance_overview":
      return 260;
    case "boq_summary":
      return 260;
    case "station_table": {
      const segment = facts.surveySegments.find(
        (item) => item.id === component.content.segmentId,
      );
      return 96 + (segment?.stationSeries.length ?? 0) * 26;
    }
    case "interval_volume_chart":
      return 290;
    case "ranked_interval_list":
      return 270;
    case "haul_plan_table":
      return 190;
    case "truck_trip_table":
      return 260;
    case "stat_card_group":
      return 190;
    case "data_table":
      return 120 + Math.min(18, component.content.rows.length) * 30;
    case "segmented_timeline":
      return 190;
    case "interval_classification_table":
      return 270;
    case "process_flow":
      return 200;
    case "text_panel":
      return 240;
    case "signature_table":
      return 120 + Math.min(12, component.content.rows.length) * 34;
    case "deliverable_item":
      return 190;
    case "attachment_link_row":
      return 56;
    case "page_break":
      return 0;
    default:
      return 180;
  }
}

function paginateEditableComponents(
  components: FullCutFillComponent[],
  facts: FullCutFillFacts,
  measuredHeights: Readonly<Record<string, number>>,
): Array<{
  components: FullCutFillComponent[];
  endIndex: number;
  manualBreakComponentId: string | null;
}> {
  if (components.length === 0) {
    return [
      {
        components: [],
        endIndex: 0,
        manualBreakComponentId: null,
      },
    ];
  }

  const pages: Array<{
    components: FullCutFillComponent[];
    endIndex: number;
    manualBreakComponentId: string | null;
  }> = [];
  let current: FullCutFillComponent[] = [];
  let usedHeight = 0;
  let currentManualBreakComponentId: string | null = null;

  const pushCurrent = (endIndex: number) => {
    pages.push({
      components: current,
      endIndex,
      manualBreakComponentId: currentManualBreakComponentId,
    });
    current = [];
    usedHeight = 0;
  };

  const componentHeight = (component: FullCutFillComponent) => {
    const measuredHeight = measuredHeights[component.id];
    return (
      (measuredHeight && measuredHeight > 0
        ? Math.ceil(measuredHeight)
        : estimateEditableComponentHeight(component, facts)) + 12
    );
  };

  for (let componentIndex = 0; componentIndex < components.length; componentIndex += 1) {
    const component = components[componentIndex];
    if (component.type === "page_break") {
      // A manual break is structural even when it is the first, last, or one
      // of several consecutive components. Preserve the empty sheet so the
      // builder immediately shows the page the user intentionally created.
      pushCurrent(componentIndex);
      currentManualBreakComponentId = component.id;
      continue;
    }

    // Match the visible A4 body area after the footer was removed. The first
    // sheet reserves the section opening; continuation sheets only reserve
    // document chrome, grid spacing, and the paper inset.
    const capacity = pages.length === 0 ? 950 : 1015;
    const estimatedHeight = componentHeight(component);

    const nextComponent = components[componentIndex + 1];
    const keepWithNextHeight =
      component.type === "heading" &&
      nextComponent &&
      nextComponent.type !== "page_break"
        ? componentHeight(nextComponent)
        : 0;

    if (
      current.length > 0 &&
      keepWithNextHeight > 0 &&
      usedHeight + estimatedHeight + keepWithNextHeight > capacity &&
      estimatedHeight + keepWithNextHeight <= capacity
    ) {
      pushCurrent(componentIndex);
      currentManualBreakComponentId = null;
    }

    if (current.length > 0 && usedHeight + estimatedHeight > capacity) {
      pushCurrent(componentIndex);
      currentManualBreakComponentId = null;
    }

    current.push(component);
    usedHeight += estimatedHeight;
  }

  if (
    current.length > 0 ||
    pages.length === 0 ||
    components.at(-1)?.type === "page_break"
  ) {
    pushCurrent(components.length);
  }
  return pages;
}

function EditableA4Section({
  zoom,
  section,
  data,
  selectedComponentId,
  selectedComponentIds,
  editingComponentId,
  duplicateModifierActive,
  liveDraggingComponentId,
  onLiveDraggingChange,
  onEditingChange,
  onPageCountChange,
  onSelect,
  onDropAt,
  onChange,
}: {
  zoom: number;
  section: FullCutFillSection;
  data: FullCutFillReportData;
  selectedComponentId: string | null;
  selectedComponentIds: string[];
  editingComponentId: string | null;
  duplicateModifierActive: boolean;
  liveDraggingComponentId: string | null;
  onLiveDraggingChange: (componentId: string | null) => void;
  onEditingChange: (componentId: string, editing: boolean) => void;
  onPageCountChange: (count: number) => void;
  onSelect: (
    componentId: string | null,
    event?: Pick<ReactMouseEvent, "metaKey" | "ctrlKey" | "shiftKey">,
  ) => void;
  onDropAt: (
    event: DragEvent<HTMLElement>,
    sectionId: string,
    targetIndex: number,
  ) => void;
  onChange: FullCutFillDraftChange;
}) {
  const components = data.components.filter(
    (component) => component.sectionId === section.id,
  );
  const visibleComponents = components.filter((component) => component.visible);
  const number = section.numberLabel.trim();
  const measurementRef = useRef<HTMLDivElement | null>(null);
  const selectionGestureRef = useRef(false);
  const dataRef = useRef(data);
  const onChangeRef = useRef(onChange);
  const livePointerDragRef = useRef<{
    componentId: string;
    pointerId: number;
    startX: number;
    startY: number;
    grabOffsetX: number;
    grabOffsetY: number;
    active: boolean;
    overlay: HTMLDivElement | null;
    lastTargetKey: string | null;
    cleanup: (() => void) | null;
  } | null>(null);
  const [initialCaretPoint, setInitialCaretPoint] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [measuredHeights, setMeasuredHeights] = useState<
    Record<string, number>
  >({});
  const [tableHeaderHandleOffsets, setTableHeaderHandleOffsets] = useState<
    Record<string, number>
  >({});
  const selectedResizableTable =
    selectedComponentId !== null
      ? components.find(
          (component): component is ResizableTableComponent =>
            component.id === selectedComponentId &&
            isResizableTableComponent(component),
        ) ?? null
      : null;

  useLayoutEffect(() => {
    dataRef.current = data;
    onChangeRef.current = onChange;
  }, [data, onChange]);

  useLayoutEffect(() => {
    const root = measurementRef.current;
    if (!root) return;

    const elements = Array.from(
      root.querySelectorAll<HTMLElement>("[data-builder-measure-component]"),
    );

    const measure = () => {
      const next: Record<string, number> = {};
      for (const element of elements) {
        const componentId = element.dataset.builderMeasureComponent;
        if (!componentId) continue;
        next[componentId] = element.getBoundingClientRect().height;
      }
      setMeasuredHeights((current) => {
        const currentKeys = Object.keys(current);
        const nextKeys = Object.keys(next);
        const unchanged =
          currentKeys.length === nextKeys.length &&
          nextKeys.every(
            (key) => Math.abs((current[key] ?? 0) - next[key]) < 0.5,
          );
        return unchanged ? current : next;
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [components, data.facts]);

  useLayoutEffect(() => {
    if (
      !selectedResizableTable ||
      isHeaderlessKeyValueTable(selectedResizableTable)
    ) {
      return;
    }

    const componentElement = document.querySelector<HTMLElement>(
      `[data-fcf-component-id="${CSS.escape(selectedResizableTable.id)}"]`,
    );
    const table =
      componentElement?.querySelector<HTMLTableElement>(
        "[data-table-resize-target='true']",
      ) ?? componentElement?.querySelector<HTMLTableElement>("table");
    const tableHeader = table?.querySelector<HTMLTableSectionElement>("thead");
    if (!componentElement || !tableHeader) return;

    const measure = () => {
      const componentRect = componentElement.getBoundingClientRect();
      const headerRect = tableHeader.getBoundingClientRect();
      const renderedScale =
        componentElement.offsetWidth > 0
          ? componentRect.width / componentElement.offsetWidth
          : zoom;
      const scale = renderedScale > 0 ? renderedScale : 1;
      const nextOffset = (headerRect.bottom - componentRect.top) / scale;
      if (!Number.isFinite(nextOffset)) return;

      const roundedOffset = Number(nextOffset.toFixed(1));
      setTableHeaderHandleOffsets((current) =>
        current[selectedResizableTable.id] === roundedOffset
          ? current
          : {
              ...current,
              [selectedResizableTable.id]: roundedOffset,
            },
      );
    };

    measure();
    const animationFrame = window.requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(componentElement);
    observer.observe(tableHeader);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      observer.disconnect();
    };
  }, [editingComponentId, selectedResizableTable, zoom]);

  const pages = paginateEditableComponents(
    visibleComponents,
    data.facts,
    measuredHeights,
  );

  useEffect(() => {
    onPageCountChange(pages.length);
  }, [onPageCountChange, pages.length]);
  const calloutNumbers = resolveCalloutNumbers(visibleComponents);

  useEffect(() => {
    const finishSelectionGesture = () => {
      window.setTimeout(() => {
        selectionGestureRef.current = false;
      }, 0);
    };
    window.addEventListener("pointerup", finishSelectionGesture, true);
    window.addEventListener("pointercancel", finishSelectionGesture, true);
    return () => {
      window.removeEventListener("pointerup", finishSelectionGesture, true);
      window.removeEventListener(
        "pointercancel",
        finishSelectionGesture,
        true,
      );
    };
  }, []);

  useEffect(
    () => () => {
      livePointerDragRef.current?.cleanup?.();
      livePointerDragRef.current?.overlay?.remove();
      livePointerDragRef.current = null;
      onLiveDraggingChange(null);
    },
    [onLiveDraggingChange],
  );

  function move(component: FullCutFillComponent, delta: -1 | 1) {
    const currentIndex = components.findIndex(
      (item) => item.id === component.id,
    );
    if (currentIndex === -1) return;
    onChange((prev) =>
      moveFullCutFillComponent(
        prev,
        component.id,
        component.sectionId,
        currentIndex + delta,
      ),
    );
  }

  function startComponentDrag(
    event: DragEvent<HTMLElement>,
    componentId: string,
  ) {
    const duplicate =
      duplicateModifierActive || event.altKey || event.ctrlKey;
    event.dataTransfer.effectAllowed = duplicate ? "copy" : "move";
    event.dataTransfer.setData(
      "application/x-nila-component-id",
      componentId,
    );
    event.dataTransfer.setData(
      "application/x-nila-duplicate",
      duplicate ? "true" : "false",
    );
    event.dataTransfer.setData(
      "text/plain",
      JSON.stringify({ componentId, duplicate }),
    );

    const source = event.currentTarget.closest<HTMLElement>(
      `[data-fcf-component-id="${CSS.escape(componentId)}"]`,
    );
    if (source) {
      const rect = source.getBoundingClientRect();
      const sourceStyle = getComputedStyle(source);
      const preview = document.createElement("div");
      const clone = source.cloneNode(true) as HTMLElement;
      const intrinsicWidth = rect.width / zoom;
      const intrinsicHeight = rect.height / zoom;

      preview.setAttribute("aria-hidden", "true");
      Object.assign(preview.style, {
        position: "fixed",
        left: "-10000px",
        top: "0",
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        borderRadius: sourceStyle.borderRadius,
        overflow: "hidden",
        pointerEvents: "none",
        zIndex: "-1",
      });
      preview.style.setProperty(
        "--fcf-accent",
        sourceStyle.getPropertyValue("--fcf-accent"),
      );

      clone.removeAttribute("draggable");
      clone.querySelector("[data-fcf-component-controls='true']")?.remove();
      Object.assign(clone.style, {
        boxSizing: "border-box",
        width: `${intrinsicWidth}px`,
        minHeight: `${intrinsicHeight}px`,
        borderRadius: sourceStyle.borderRadius,
        overflow: "hidden",
        transform: `scale(${zoom})`,
        transformOrigin: "top left",
        outline: "none",
      });
      preview.appendChild(clone);
      document.body.appendChild(preview);

      event.dataTransfer.setDragImage(
        preview,
        Math.min(rect.width, Math.max(0, event.clientX - rect.left)),
        Math.min(rect.height, Math.max(0, event.clientY - rect.top)),
      );
      window.setTimeout(() => preview.remove(), 0);
    }
  }

  function liveInsertionTarget(
    clientX: number,
    clientY: number,
    componentId: string,
  ): {
    sectionId: string;
    targetIndex: number;
    key: string;
  } | null {
    const elements = document.elementsFromPoint(clientX, clientY);
    const componentElements = Array.from(
      new Set(
        elements
          .map((element) =>
            element.closest<HTMLElement>("[data-fcf-component-id]"),
          )
          .filter(
            (element): element is HTMLElement =>
              element !== null && element.dataset.fcfComponentId !== undefined,
          ),
      ),
    );
    const hoveredSource = componentElements.some(
      (element) => element.dataset.fcfComponentId === componentId,
    );
    const directTarget = componentElements.find(
      (element) => element.dataset.fcfComponentId !== componentId,
    );
    const page =
      directTarget?.closest<HTMLElement>("[data-fcf-canvas-page='true']") ??
      elements
        .map((element) =>
          element.closest<HTMLElement>("[data-fcf-canvas-page='true']"),
        )
        .find((element): element is HTMLElement => element !== null);
    if (!page || (!directTarget && hoveredSource)) return null;

    const sectionId = page.dataset.fcfSectionId;
    if (!sectionId) return null;
    const currentData = dataRef.current;
    const sectionComponents = currentData.components.filter(
      (component) => component.sectionId === sectionId,
    );
    const moving = currentData.components.find(
      (component) => component.id === componentId,
    );
    if (!moving) return null;

    let rawInsertionIndex: number;
    let anchorKey: string;
    if (directTarget) {
      const targetId = directTarget.dataset.fcfComponentId;
      if (!targetId) return null;
      const targetPosition = sectionComponents.findIndex(
        (component) => component.id === targetId,
      );
      if (targetPosition === -1) return null;
      const rect = directTarget.getBoundingClientRect();
      const placeAfter = clientY >= rect.top + rect.height / 2;
      rawInsertionIndex = targetPosition + (placeAfter ? 1 : 0);
      anchorKey = `${targetId}:${placeAfter ? "after" : "before"}`;
    } else {
      const pageComponents = Array.from(
        page.querySelectorAll<HTMLElement>("[data-fcf-component-id]"),
      ).filter(
        (element) => element.dataset.fcfComponentId !== componentId,
      );
      const following = pageComponents.find((element) => {
        const rect = element.getBoundingClientRect();
        return clientY < rect.top + rect.height / 2;
      });
      const followingId = following?.dataset.fcfComponentId;
      if (followingId) {
        const followingPosition = sectionComponents.findIndex(
          (component) => component.id === followingId,
        );
        rawInsertionIndex =
          followingPosition === -1
            ? Number(page.dataset.fcfPageEndIndex ?? 0)
            : followingPosition;
        anchorKey = `${followingId}:before`;
      } else {
        rawInsertionIndex = Number(page.dataset.fcfPageEndIndex ?? 0);
        anchorKey = `page-end:${page.dataset.fcfPageEndIndex ?? "0"}`;
      }
    }

    const sourcePosition =
      moving.sectionId === sectionId
        ? sectionComponents.findIndex(
            (component) => component.id === componentId,
          )
        : -1;
    const targetIndex =
      sourcePosition >= 0 && sourcePosition < rawInsertionIndex
        ? rawInsertionIndex - 1
        : rawInsertionIndex;

    return {
      sectionId,
      targetIndex,
      key: `${sectionId}:${anchorKey}`,
    };
  }

  function beginLiveComponentDrag(
    event: ReactPointerEvent<HTMLElement>,
    componentId: string,
  ) {
    if (
      event.button !== 0 ||
      editingComponentId !== null ||
      duplicateModifierActive ||
      event.altKey ||
      event.ctrlKey
    ) {
      return;
    }
    const eventTarget = event.target;
    if (
      eventTarget instanceof Element &&
      eventTarget.closest(
        "button, input, textarea, select, [contenteditable='true'], [data-figure-resize-handle='true'], [data-table-resize-handle='true']",
      )
    ) {
      return;
    }
    const source = event.currentTarget.closest<HTMLElement>(
      `[data-fcf-component-id="${CSS.escape(componentId)}"]`,
    );
    if (!source) return;

    livePointerDragRef.current?.cleanup?.();
    livePointerDragRef.current?.overlay?.remove();

    const rect = source.getBoundingClientRect();
    const previousBodyCursor = document.body.style.cursor;
    const previousBodyUserSelect = document.body.style.userSelect;
    const drag = {
      componentId,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      grabOffsetX: event.clientX - rect.left,
      grabOffsetY: event.clientY - rect.top,
      active: false,
      overlay: null as HTMLDivElement | null,
      lastTargetKey: null as string | null,
      cleanup: null as (() => void) | null,
    };
    livePointerDragRef.current = drag;

    const activate = () => {
      if (drag.active) return;
      drag.active = true;
      selectionGestureRef.current = true;

      const preview = document.createElement("div");
      const clone = source.cloneNode(true) as HTMLElement;
      const sourceStyle = getComputedStyle(source);
      const intrinsicWidth = rect.width / zoom;
      const intrinsicHeight = rect.height / zoom;
      clone.querySelector("[data-fcf-component-controls='true']")?.remove();
      clone.removeAttribute("draggable");
      Object.assign(preview.style, {
        position: "fixed",
        left: `${drag.startX - drag.grabOffsetX}px`,
        top: `${drag.startY - drag.grabOffsetY}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        borderRadius: sourceStyle.borderRadius,
        overflow: "hidden",
        pointerEvents: "none",
        zIndex: "100",
      });
      preview.style.setProperty(
        "--fcf-accent",
        sourceStyle.getPropertyValue("--fcf-accent"),
      );
      Object.assign(clone.style, {
        boxSizing: "border-box",
        width: `${intrinsicWidth}px`,
        minHeight: `${intrinsicHeight}px`,
        borderRadius: sourceStyle.borderRadius,
        overflow: "hidden",
        transform: `scale(${zoom})`,
        transformOrigin: "top left",
        outline: "2px solid #37A1ED",
        outlineOffset: "2px",
        cursor: "grabbing",
      });
      preview.appendChild(clone);
      document.body.appendChild(preview);
      drag.overlay = preview;
      document.body.style.cursor = "grabbing";
      document.body.style.userSelect = "none";
      onLiveDraggingChange(componentId);
    };

    const movePointer = (pointerEvent: PointerEvent) => {
      if (
        pointerEvent.pointerId !== drag.pointerId ||
        livePointerDragRef.current !== drag
      ) {
        return;
      }
      const distance = Math.hypot(
        pointerEvent.clientX - drag.startX,
        pointerEvent.clientY - drag.startY,
      );
      if (!drag.active && distance < 5) return;
      activate();
      pointerEvent.preventDefault();
      if (drag.overlay) {
        drag.overlay.style.left = `${pointerEvent.clientX - drag.grabOffsetX}px`;
        drag.overlay.style.top = `${pointerEvent.clientY - drag.grabOffsetY}px`;
      }
      const scrollEdge = 72;
      const topBoundary = 130;
      if (pointerEvent.clientY < topBoundary + scrollEdge) {
        window.scrollBy({
          top: -Math.min(
            22,
            Math.max(4, (topBoundary + scrollEdge - pointerEvent.clientY) / 4),
          ),
          behavior: "instant",
        });
      } else if (pointerEvent.clientY > window.innerHeight - scrollEdge) {
        window.scrollBy({
          top: Math.min(
            22,
            Math.max(
              4,
              (pointerEvent.clientY - (window.innerHeight - scrollEdge)) / 4,
            ),
          ),
          behavior: "instant",
        });
      }

      const target = liveInsertionTarget(
        pointerEvent.clientX,
        pointerEvent.clientY,
        componentId,
      );
      if (!target || target.key === drag.lastTargetKey) return;
      drag.lastTargetKey = target.key;
      onChangeRef.current((prev) =>
        selectedComponentIds.length > 1 &&
        selectedComponentIds.includes(componentId)
          ? selectedComponentIds.reduce(
              (next, id, offset) =>
                moveFullCutFillComponent(
                  next,
                  id,
                  target.sectionId,
                  target.targetIndex + offset,
                ),
              prev,
            )
          : moveFullCutFillComponent(
              prev,
              componentId,
              target.sectionId,
              target.targetIndex,
            ),
      );
    };

    const finishPointer = (pointerEvent: PointerEvent) => {
      if (pointerEvent.pointerId !== drag.pointerId) return;
      drag.cleanup?.();
      drag.overlay?.remove();
      drag.overlay = null;
      if (livePointerDragRef.current === drag) {
        livePointerDragRef.current = null;
      }
      if (drag.active) {
        pointerEvent.preventDefault();
        onLiveDraggingChange(null);
      }
    };

    const cleanup = () => {
      window.removeEventListener("pointermove", movePointer);
      window.removeEventListener("pointerup", finishPointer);
      window.removeEventListener("pointercancel", finishPointer);
      document.body.style.cursor = previousBodyCursor;
      document.body.style.userSelect = previousBodyUserSelect;
    };
    drag.cleanup = cleanup;
    window.addEventListener("pointermove", movePointer, { passive: false });
    window.addEventListener("pointerup", finishPointer);
    window.addEventListener("pointercancel", finishPointer);
  }

  function startFigureResize(
    event: ReactPointerEvent<HTMLButtonElement>,
    component: Extract<FullCutFillComponent, { type: "figure" }>,
  ) {
    event.preventDefault();
    event.stopPropagation();
    const componentElement = event.currentTarget.closest<HTMLElement>(
      `[data-fcf-component-id="${CSS.escape(component.id)}"]`,
    );
    const frame =
      componentElement?.querySelector<HTMLElement>("[data-figure-frame]");
    if (!frame) return;

    const startY = event.clientY;
    const startHeightPx = frame.getBoundingClientRect().height / zoom;
    const pointerId = event.pointerId;
    event.currentTarget.setPointerCapture(pointerId);

    const resize = (pointerEvent: PointerEvent) => {
      const nextHeightPx = Math.max(
        24 * (96 / 25.4),
        startHeightPx + (pointerEvent.clientY - startY) / zoom,
      );
      const nextHeightMm = Math.min(
        220,
        Math.max(24, nextHeightPx * (25.4 / 96)),
      );
      onChange((prev) =>
        updateFullCutFillComponent(prev, component.id, "figure", {
          content: {
            frameHeightMm: Number(nextHeightMm.toFixed(1)),
          },
        }),
      );
    };
    const finish = () => {
      window.removeEventListener("pointermove", resize);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };

    window.addEventListener("pointermove", resize);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
  }

  function startProjectSummaryFigureResize(
    event: ReactPointerEvent<HTMLButtonElement>,
    component: Extract<FullCutFillComponent, { type: "project_summary" }>,
    figureId: string,
  ) {
    event.preventDefault();
    event.stopPropagation();
    const figureElement = event.currentTarget.closest<HTMLElement>(
      `[data-project-summary-figure-id="${CSS.escape(figureId)}"]`,
    );
    const frame = figureElement?.querySelector<HTMLElement>(
      "[data-figure-frame]",
    );
    if (!frame) return;

    const existing = component.content.figures.find(
      (item) => item.id === figureId,
    );
    const segmentId = existing?.segmentId ?? figureId.replace(/^empty-/, "");
    const actualFigureId =
      existing?.id ?? createFullCutFillId("summary-figure");
    const segmentIndex = data.facts.surveySegments.findIndex(
      (segment) => segment.id === segmentId,
    );
    const baseFigures = existing
      ? component.content.figures
      : [
          ...component.content.figures,
          {
            id: actualFigureId,
            segmentId,
            figure: {
              assetId: "",
              storagePath: "",
              url: "",
              alt: "",
              caption: "",
              figureLabel:
                data.facts.surveySegments[segmentIndex]?.label ||
                `ช่วงที่ ${Math.max(0, segmentIndex) + 1}`,
              credit: "",
              displayMode: "contain" as const,
              captionPlacement: "bottom" as const,
              frameHeightMm: 58,
            },
          },
        ];
    const startY = event.clientY;
    const startHeightPx = frame.getBoundingClientRect().height / zoom;
    event.currentTarget.setPointerCapture(event.pointerId);

    const resize = (pointerEvent: PointerEvent) => {
      const nextHeightPx = Math.max(
        24 * (96 / 25.4),
        startHeightPx + (pointerEvent.clientY - startY) / zoom,
      );
      const nextHeightMm = Math.min(
        220,
        Math.max(24, nextHeightPx * (25.4 / 96)),
      );
      onChange((prev) =>
        updateFullCutFillComponent(prev, component.id, "project_summary", {
          content: {
            figures: baseFigures.map((item) =>
              item.id === actualFigureId
                ? {
                    ...item,
                    figure: {
                      ...item.figure,
                      frameHeightMm: Number(nextHeightMm.toFixed(1)),
                    },
                  }
                : item,
            ),
          },
        }),
      );
    };
    const finish = () => {
      window.removeEventListener("pointermove", resize);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };

    window.addEventListener("pointermove", resize);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
  }

  function startImagePairWidthResize(
    event: ReactPointerEvent<HTMLButtonElement>,
    component: Extract<FullCutFillComponent, { type: "image_pair" }>,
    boundaryIndex: number,
  ) {
    event.preventDefault();
    event.stopPropagation();
    const imageCount = component.content.images.length;
    if (imageCount < 2 || boundaryIndex < 0 || boundaryIndex >= imageCount - 1) {
      return;
    }

    const componentElement = event.currentTarget.closest<HTMLElement>(
      `[data-fcf-component-id="${CSS.escape(component.id)}"]`,
    );
    const galleryElement = componentElement?.querySelector<HTMLElement>(
      "[data-image-pair-gallery='true']",
    );
    if (!galleryElement) return;

    const startX = event.clientX;
    const galleryWidth = galleryElement.getBoundingClientRect().width / zoom;
    const fallbackWidth = 100 / imageCount;
    const startWidths = component.content.images.map(
      (_, index) => component.content.widths[index] ?? fallbackWidth,
    );
    event.currentTarget.setPointerCapture(event.pointerId);

    const resize = (pointerEvent: PointerEvent) => {
      const deltaPct = ((pointerEvent.clientX - startX) / zoom / galleryWidth) * 100;
      const leftStart = startWidths[boundaryIndex] ?? fallbackWidth;
      const rightStart = startWidths[boundaryIndex + 1] ?? fallbackWidth;
      const pairTotal = leftStart + rightStart;
      const minWidth = Math.min(20, Math.max(5, pairTotal / 4));
      const nextLeft = Math.min(
        pairTotal - minWidth,
        Math.max(minWidth, leftStart + deltaPct),
      );
      const nextWidths = [...startWidths];
      nextWidths[boundaryIndex] = Number(nextLeft.toFixed(1));
      nextWidths[boundaryIndex + 1] = Number((pairTotal - nextLeft).toFixed(1));

      onChange((prev) =>
        updateFullCutFillComponent(prev, component.id, "image_pair", {
          content: { widths: nextWidths },
        }),
      );
    };
    const finish = () => {
      window.removeEventListener("pointermove", resize);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };

    window.addEventListener("pointermove", resize);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
  }

  function startImagePairHeightResize(
    event: ReactPointerEvent<HTMLButtonElement>,
    component: Extract<FullCutFillComponent, { type: "image_pair" }>,
  ) {
    event.preventDefault();
    event.stopPropagation();
    const startY = event.clientY;
    const startHeight = Math.max(80, component.content.frameHeightPx || 192);
    event.currentTarget.setPointerCapture(event.pointerId);

    const resize = (pointerEvent: PointerEvent) => {
      const nextHeight = Math.min(
        700,
        Math.max(80, startHeight + (pointerEvent.clientY - startY) / zoom),
      );
      onChange((prev) =>
        updateFullCutFillComponent(prev, component.id, "image_pair", {
          content: { frameHeightPx: Number(nextHeight.toFixed(1)) },
        }),
      );
    };
    const finish = () => {
      window.removeEventListener("pointermove", resize);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };

    window.addEventListener("pointermove", resize);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
  }

  function startTableRowResize(
    event: ReactPointerEvent<HTMLButtonElement>,
    component: ResizableTableComponent,
  ) {
    event.preventDefault();
    event.stopPropagation();
    const startY = event.clientY;
    const startRowHeight = editableTableSize(
      component.content.sizing?.rowHeightPx,
      component.type === "station_table" ? 30 : 28,
      22,
      72,
    );
    event.currentTarget.setPointerCapture(event.pointerId);

    const resize = (pointerEvent: PointerEvent) => {
      const rowHeightDeltaPx = ((pointerEvent.clientY - startY) / zoom) * 0.45;
      const nextRowHeight = editableTableSize(
        startRowHeight + rowHeightDeltaPx,
        startRowHeight,
        22,
        72,
      );
      const nextSizing = {
        ...component.content.sizing,
        rowHeightPx: Number(nextRowHeight.toFixed(1)),
      };
      onChange((prev) =>
        updateFullCutFillComponent(prev, component.id, component.type, {
          content: { sizing: nextSizing },
        }),
      );
    };
    const finish = () => {
      window.removeEventListener("pointermove", resize);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };

    window.addEventListener("pointermove", resize);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
  }

  function startTableHeaderResize(
    event: ReactPointerEvent<HTMLButtonElement>,
    component: ResizableTableComponent,
  ) {
    event.preventDefault();
    event.stopPropagation();
    const startY = event.clientY;
    const startHeaderHeight = editableTableSize(
      component.content.sizing?.headerHeightPx,
      component.type === "station_table" ? 42 : 34,
      24,
      96,
    );
    event.currentTarget.setPointerCapture(event.pointerId);

    const resize = (pointerEvent: PointerEvent) => {
      const headerHeightDeltaPx = ((pointerEvent.clientY - startY) / zoom) * 0.45;
      const nextHeaderHeight = editableTableSize(
        startHeaderHeight + headerHeightDeltaPx,
        startHeaderHeight,
        24,
        96,
      );
      const nextSizing = {
        ...component.content.sizing,
        headerHeightPx: Number(nextHeaderHeight.toFixed(1)),
      };
      onChange((prev) =>
        updateFullCutFillComponent(prev, component.id, component.type, {
          content: { sizing: nextSizing },
        }),
      );
    };
    const finish = () => {
      window.removeEventListener("pointermove", resize);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };

    window.addEventListener("pointermove", resize);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
  }

  function startTableColumnResize(
    event: ReactPointerEvent<HTMLButtonElement>,
    component: ResizableTableComponent,
    boundaryIndex: number,
  ) {
    event.preventDefault();
    event.stopPropagation();
    if (!tableAllowsColumnResize(component)) return;
    const componentElement = event.currentTarget.closest<HTMLElement>(
      `[data-fcf-component-id="${CSS.escape(component.id)}"]`,
    );
    const table = componentElement?.querySelector<HTMLTableElement>("table");
    if (!table) return;

    const columnCount = tableColumnCount(component);
    const startWidths = editableTableColumns(
      columnCount,
      component.content.sizing?.columnWidthsPercent,
    );
    const tableWidth = table.getBoundingClientRect().width / zoom;
    const startX = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);

    const resize = (pointerEvent: PointerEvent) => {
      const pairTotal =
        startWidths[boundaryIndex] + startWidths[boundaryIndex + 1];
      const deltaPercent =
        tableWidth > 0
          ? ((pointerEvent.clientX - startX) / zoom / tableWidth) * 100
          : 0;
      const nextLeft = Math.min(
        pairTotal - 6,
        Math.max(6, startWidths[boundaryIndex] + deltaPercent),
      );
      const nextWidths = [...startWidths];
      nextWidths[boundaryIndex] = Number(nextLeft.toFixed(2));
      nextWidths[boundaryIndex + 1] = Number((pairTotal - nextLeft).toFixed(2));
      const nextSizing = {
        ...component.content.sizing,
        columnWidthsPercent: nextWidths,
        headerColumnWidthsPercent: nextWidths,
      };
      onChange((prev) =>
        updateFullCutFillComponent(prev, component.id, component.type, {
          content: { sizing: nextSizing },
        }),
      );
    };
    const finish = () => {
      window.removeEventListener("pointermove", resize);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };

    window.addEventListener("pointermove", resize);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
  }

  function renderTableResizeOverlay(component: ResizableTableComponent) {
    const columnCount = tableColumnCount(component);
    const allowColumnResize = tableAllowsColumnResize(component);
    const widths = editableTableColumns(
      columnCount,
      component.content.sizing?.columnWidthsPercent,
    );
    const headerHeight = editableTableSize(
      component.content.sizing?.headerHeightPx,
      component.type === "station_table" ? 42 : 34,
      24,
      96,
    );
    const headerHandleTop =
      tableHeaderHandleOffsets[component.id] ?? headerHeight;
    let cumulative = 0;
    const boundaries = widths.slice(0, -1).map((width) => {
      cumulative += width;
      return cumulative;
    });

    return (
      <div className="pointer-events-none absolute inset-0 z-20">
        {!isHeaderlessKeyValueTable(component) ? (
          <button
            type="button"
            draggable={false}
            data-table-resize-handle="true"
            onPointerDown={(event) => startTableHeaderResize(event, component)}
            onDragStart={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
            className="pointer-events-auto absolute left-1/2 flex h-4 w-16 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize items-center justify-center bg-[#37A1ED]"
            style={{ top: headerHandleTop }}
            aria-label="Resize table header height"
            title="Drag up or down to resize the table header"
          >
            <span className="h-px w-9 bg-white" />
          </button>
        ) : null}
        {allowColumnResize
          ? boundaries.map((left, index) => (
              <button
                key={`${component.id}-column-${index}`}
                type="button"
                draggable={false}
                data-table-resize-handle="true"
                onPointerDown={(event) =>
                  startTableColumnResize(event, component, index)
                }
                onDragStart={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                }}
                className="pointer-events-auto absolute bottom-1 top-1 w-3 -translate-x-1/2 cursor-col-resize rounded-sm outline-none hover:bg-[#37A1ED]/20 focus:bg-[#37A1ED]/20"
                style={{ left: `${left}%` }}
                aria-label={`Resize table column ${index + 1}`}
                title="Drag left or right to resize this column"
              >
                <span className="mx-auto block h-full w-px bg-[#37A1ED]/70" />
              </button>
            ))
          : null}
        <button
          type="button"
          draggable={false}
          data-table-resize-handle="true"
          onPointerDown={(event) => startTableRowResize(event, component)}
          onDragStart={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
          className="pointer-events-auto absolute -bottom-2 left-1/2 flex h-4 w-16 -translate-x-1/2 cursor-ns-resize items-center justify-center bg-[#37A1ED]"
          aria-label="Resize table row height"
          title="Drag up or down to resize body rows equally"
        >
          <span className="h-px w-9 bg-white" />
        </button>
      </div>
    );
  }

  function allowComponentDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    const isPaletteDrag = event.dataTransfer.types.includes(
      "application/x-nila-component-type",
    );
    event.dataTransfer.dropEffect =
      isPaletteDrag || duplicateModifierActive ? "copy" : "move";
  }

  return (
    <div
      className="relative flex flex-col"
      style={{ gap: `${28 * zoom}px` }}
    >
      <div
        ref={measurementRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-[-10000px] top-0 grid grid-cols-6 items-start gap-3 opacity-0"
        style={{ width: "calc(210mm - 60px)" }}
      >
        {components
          .filter(
            (component) =>
              component.visible && component.type !== "page_break",
          )
          .map((component) => (
            <div
              key={`measure-${component.id}`}
              data-builder-measure-component={component.id}
              className={`${widgetSpanClass(component.width)} fcf-component-surface ${
                component.type === "heading" ||
                component.type === "project_summary"
                  ? "fcf-font-size-fixed"
                  : ""
              }`}
            >
              <FullCutFillComponentView
                component={{ ...component, width: "full" }}
                facts={data.facts}
                layout="a4"
                calloutNumber={calloutNumbers.get(component.id)}
              />
            </div>
          ))}
      </div>
      {pages.map((page, pageIndex) => {
        const pageComponents = page.components;
        const pageNumber = section.order + 2 + pageIndex;
        const endIndex = page.endIndex;

        return (
          <EditableA4PageScaler
            key={`${section.id}-page-${pageIndex}`}
            zoom={zoom}
            beforePage={
              page.manualBreakComponentId ? (
                <button
                  type="button"
                  className="whitespace-nowrap bg-[#EEF6FC] px-1.5 py-0.5 text-[7px] font-extrabold uppercase leading-none tracking-[0.06em] text-[#2A6BB5] hover:bg-[#DCEEFF]"
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelect(page.manualBreakComponentId);
                  }}
                  aria-label="Select manual page break"
                  title="Select this page break to move or delete it"
                >
                  Manual page break
                </button>
              ) : undefined
            }
          >
            <article
              data-fcf-canvas-page="true"
              data-fcf-section-id={section.id}
              data-fcf-page-end-index={endIndex}
              className="relative mx-auto box-border h-[297mm] overflow-hidden bg-white p-[30px] ring-1 ring-black/10"
              style={{ width: "210mm", ...sectionThemeStyle(section) }}
              aria-label={`A4 canvas for ${sectionDisplayName(section)}, page ${pageIndex + 1}`}
              onClick={(event) => {
                if (selectionGestureRef.current) {
                  event.stopPropagation();
                  return;
                }
                onSelect(null);
              }}
              onDragOver={allowComponentDrop}
              onDrop={(event) => onDropAt(event, section.id, endIndex)}
            >
              {data.document.showHeader ? (
                <FullCutFillPageHeader
                  facts={data.facts}
                  document={data.document}
                  pageLabel={String(pageNumber)}
                  showPageNumber={data.document.showPageNumbers}
                />
              ) : null}

              {pageIndex === 0 ? (
                <header
                  className={`border-b-[2px] border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_30%,transparent)] pb-3 ${
                    data.document.showHeader ? "mt-6" : ""
                  }`}
                >
                  {number ? (
                    <p className="text-[35px] font-bold leading-[30px] tracking-[-0.04em] text-[var(--fcf-accent,#00813C)]">
                      {number}
                    </p>
                  ) : null}
                  <h2
                    className="mt-1 min-h-[30pt] w-full break-words text-[25pt] font-bold leading-[30pt] text-[var(--fcf-accent,#00813C)]"
                    style={{
                      fontSize: "25pt",
                      fontWeight: 700,
                      lineHeight: "30pt",
                    }}
                  >
                    {section.title.trim() || "Untitled section"}
                  </h2>
                  {section.subtitle.trim() ? (
                    <input
                      type="text"
                      value={section.subtitle}
                      onChange={(event) =>
                        onChange((prev) =>
                          updateFullCutFillSection(prev, section.id, {
                            subtitle: event.target.value,
                          }),
                        )
                      }
                      className="mt-1 w-full border-0 bg-transparent p-0 text-[11px] font-medium text-[#647067] outline-none focus:ring-0"
                      aria-label="Edit section subtitle on canvas"
                    />
                  ) : null}
                  {section.intro ? (
                    <p className="mt-3 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-[#3F4842]">
                      {section.intro}
                    </p>
                  ) : null}
                </header>
              ) : null}

              <div className="mt-5 grid grid-cols-6 items-start gap-3">
                {pageComponents.map((component) => {
                  const index = components.findIndex(
                    (item) => item.id === component.id,
                  );
                  const selected =
                    component.id === selectedComponentId ||
                    selectedComponentIds.includes(component.id);
                  const editing = component.id === editingComponentId;

                  return (
                    <div
                      key={component.id}
                      data-fcf-component-id={component.id}
                      draggable={
                        editingComponentId === null &&
                        duplicateModifierActive
                      }
                      onDragStart={(event) => {
                        if (
                          editingComponentId !== null ||
                          !duplicateModifierActive
                        ) {
                          event.preventDefault();
                          return;
                        }
                        startComponentDrag(event, component.id);
                      }}
                      onDragOver={allowComponentDrop}
                      onDrop={(event) =>
                        onDropAt(event, section.id, Math.max(0, index))
                      }
                      onClick={(event) => {
                        event.stopPropagation();
                        onSelect(component.id, event);
                      }}
                      onPointerDownCapture={(event) => {
                        selectionGestureRef.current = true;
                        beginLiveComponentDrag(event, component.id);
                      }}
                      onDoubleClick={(event) => {
                        event.stopPropagation();
                        onSelect(component.id, event);
                        if (
                          component.type === "heading" ||
                          component.type === "narrative" ||
                          component.type === "note" ||
                          component.type === "finding" ||
                          component.type === "recommendation"
                          || component.type === "interval_volume_chart"
                          || component.type === "stat_card_group"
                          || component.type === "data_table"
                          || component.type === "text_panel"
                          || component.type === "process_flow"
                          || component.type === "deliverable_item"
                          || component.type === "attachment_link_row"
                        ) {
                          setInitialCaretPoint({
                            x: event.clientX,
                            y: event.clientY,
                          });
                          onEditingChange(component.id, true);
                        }
                      }}
                      className={`${widgetSpanClass(component.width)} fcf-component-surface ${
                        component.type === "heading" ||
                        component.type === "project_summary"
                          ? "fcf-font-size-fixed"
                          : ""
                      } group relative p-0 transition outline-2 outline-offset-2 ${
                        editing
                          ? "cursor-text"
                          : duplicateModifierActive
                            ? "cursor-copy"
                            : "cursor-pointer"
                      } ${
                        editing
                          ? "outline outline-[#37A1ED]"
                          : selected
                            ? "outline outline-[#37A1ED]"
                            : "outline outline-transparent hover:outline-[#9ACFF5]"
                      } ${
                        component.id === liveDraggingComponentId
                          ? "opacity-0"
                          : component.visible
                            ? ""
                            : "opacity-55"
                      }`}
                      aria-label={`Select ${component.type} widget`}
                    >
                      {editing ? (
                        <div
                          data-inline-edit-surface="true"
                          className="[&_[contenteditable='true']]:!text-[#2d2d2d]"
                        >
                          <InlineEditableComponent
                            component={component}
                            facts={data.facts}
                            onChange={onChange}
                            onEditingChange={(isEditing) =>
                              onEditingChange(component.id, isEditing)
                            }
                            initialCaretPoint={initialCaretPoint}
                            calloutNumber={calloutNumbers.get(component.id)}
                          />
                        </div>
                      ) : (
                        <div className="pointer-events-none">
                          <FullCutFillComponentView
                            component={{ ...component, width: "full" }}
                            facts={data.facts}
                            layout="a4"
                            calloutNumber={calloutNumbers.get(component.id)}
                            renderProjectSummaryFigureHandle={
                              selected && component.type === "project_summary"
                                ? (figureId) => (
                                    <button
                                      type="button"
                                      draggable={false}
                                      data-figure-resize-handle="true"
                                      onPointerDown={(event) =>
                                        startProjectSummaryFigureResize(
                                          event,
                                          component,
                                          figureId,
                                        )
                                      }
                                      onDragStart={(event) => {
                                        event.preventDefault();
                                        event.stopPropagation();
                                      }}
                                      className="pointer-events-auto absolute -bottom-2 left-1/2 z-20 flex h-4 w-14 -translate-x-1/2 cursor-ns-resize items-center justify-center bg-[#37A1ED]"
                                      aria-label="Resize project summary image height"
                                      title="Drag up or down to resize this image"
                                    >
                                      <span className="h-px w-7 bg-white" />
                                    </button>
                                  )
                                : undefined
                            }
                            renderImagePairWidthHandle={
                              selected && component.type === "image_pair"
                                ? (boundaryIndex) => (
                                    <button
                                      type="button"
                                      draggable={false}
                                      onPointerDown={(event) =>
                                        startImagePairWidthResize(
                                          event,
                                          component,
                                          boundaryIndex,
                                        )
                                      }
                                      onDragStart={(event) => {
                                        event.preventDefault();
                                        event.stopPropagation();
                                      }}
                                      className="pointer-events-auto absolute -right-[9px] top-0 z-20 flex h-full w-[18px] cursor-ew-resize items-center justify-center"
                                      aria-label={`Resize image ${boundaryIndex + 1} width`}
                                      title="Drag left or right to resize image width"
                                    >
                                      <span className="h-full w-[3px] rounded-full bg-[#37A1ED] shadow-[0_0_0_2px_white]" />
                                    </button>
                                  )
                                : undefined
                            }
                            renderImagePairHeightHandle={
                              selected && component.type === "image_pair"
                                ? () => (
                                    <button
                                      type="button"
                                      draggable={false}
                                      onPointerDown={(event) =>
                                        startImagePairHeightResize(event, component)
                                      }
                                      onDragStart={(event) => {
                                        event.preventDefault();
                                        event.stopPropagation();
                                      }}
                                      className="pointer-events-auto mt-2 flex h-[18px] w-full cursor-ns-resize items-center justify-center"
                                      aria-label="Resize image gallery height"
                                      title="Drag up or down to resize image height"
                                    >
                                      <span className="h-[3px] w-16 rounded-full bg-[#37A1ED] shadow-[0_0_0_2px_white]" />
                                    </button>
                                  )
                                : undefined
                            }
                          />
                        </div>
                      )}
                      <div
                        data-fcf-component-controls="true"
                        className={`absolute -right-1 -top-3 z-10 items-center gap-1 border border-[#B7CDBD] bg-white p-1 ${
                          selected ? "flex" : "hidden group-hover:flex"
                        }`}
                      >
                        <span
                          draggable={
                            editingComponentId === null &&
                            duplicateModifierActive
                          }
                          onDragStart={(event) => {
                            if (editing || !duplicateModifierActive) {
                              event.preventDefault();
                              return;
                            }
                            event.stopPropagation();
                            startComponentDrag(event, component.id);
                          }}
                          className={`px-1 text-xs font-bold text-[#647067] ${
                            editing
                              ? "cursor-not-allowed opacity-30"
                              : duplicateModifierActive
                                ? "cursor-copy"
                                : "cursor-grab active:cursor-grabbing"
                          }`}
                          title={
                            editing
                              ? "Finish editing before moving this component"
                              : duplicateModifierActive
                                ? "Drag to duplicate"
                                : "Drag to reorder"
                          }
                          aria-label="Drag widget to reorder"
                        >
                          ⋮⋮
                        </span>
                        <button
                          type="button"
                          disabled={editing || index <= 0}
                          onClick={(event) => {
                            event.stopPropagation();
                            move(component, -1);
                          }}
                          className="h-6 w-6 rounded-full text-xs font-bold text-[#2B2B2B] hover:bg-[#EDF6F0] disabled:opacity-25"
                          aria-label="Move widget up"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={
                            editing ||
                            index === -1 ||
                            index >= components.length - 1
                          }
                          onClick={(event) => {
                            event.stopPropagation();
                            move(component, 1);
                          }}
                          className="h-6 w-6 rounded-full text-xs font-bold text-[#2B2B2B] hover:bg-[#EDF6F0] disabled:opacity-25"
                          aria-label="Move widget down"
                        >
                          ↓
                        </button>
                      </div>
                      {selected && component.type === "figure" ? (
                        <button
                          type="button"
                          draggable={false}
                          data-figure-resize-handle="true"
                          onPointerDown={(event) =>
                            startFigureResize(event, component)
                          }
                          onDragStart={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                          }}
                          className="absolute -bottom-2 left-1/2 z-20 flex h-4 w-14 -translate-x-1/2 cursor-ns-resize items-center justify-center bg-[#37A1ED]"
                          aria-label="Resize figure height"
                          title="Drag up or down to resize the figure"
                        >
                          <span className="h-px w-7 bg-white" />
                        </button>
                      ) : null}
                      {selected && isResizableTableComponent(component)
                        ? renderTableResizeOverlay(component)
                        : null}
                    </div>
                  );
                })}

              </div>
            </article>
          </EditableA4PageScaler>
        );
      })}
    </div>
  );
}

function FullCutFillAddSectionForm({
  suggestedNumberLabel,
  onCancel,
  onAdd,
}: {
  suggestedNumberLabel: string;
  onCancel: () => void;
  onAdd: (input: {
    title: string;
    key?: string;
    numberLabel?: string;
    subtitle?: string;
    intro?: string;
    visible?: boolean;
  }) => void;
}) {
  const formId = useId();
  const titleErrorId = `${formId}-title-error`;
  const submittingRef = useRef(false);
  const [numberLabel, setNumberLabel] = useState(suggestedNumberLabel);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [intro, setIntro] = useState("");
  const [key, setKey] = useState("");
  const [titleError, setTitleError] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submittingRef.current) return;

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setTitleError("Section title is required.");
      return;
    }

    submittingRef.current = true;
    setTitleError("");
    try {
      onAdd({
        title: trimmedTitle,
        numberLabel: numberLabel.trim(),
        subtitle: subtitle.trim(),
        intro: intro.trim(),
        key: key.trim(),
      });
      // Leave guard locked until successful unmount by parent.
    } catch {
      submittingRef.current = false;
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4"
      aria-label="Add section"
    >
      <h3 className="text-sm font-bold text-[#2B2B2B]">
        New section {suggestedNumberLabel}
      </h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className={labelClassName}>Number label</span>
          <input
            type="text"
            value={numberLabel}
            onChange={(e) => setNumberLabel(e.target.value)}
            className={inputClassName}
            placeholder={suggestedNumberLabel}
          />
        </label>
        <label className="block">
          <span className={labelClassName}>Section title</span>
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (titleError) setTitleError("");
            }}
            aria-invalid={titleError ? true : undefined}
            aria-describedby={titleError ? titleErrorId : undefined}
            className={inputClassName}
            required
          />
          {titleError && (
            <p id={titleErrorId} className="mt-1 text-xs font-medium text-[#EF4B4D]">
              {titleError}
            </p>
          )}
        </label>
        <label className="block sm:col-span-2">
          <span className={labelClassName}>Subtitle</span>
          <input
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className={inputClassName}
          />
        </label>
        <label className="block sm:col-span-2">
          <span className={labelClassName}>Introductory text</span>
          <textarea
            value={intro}
            onChange={(e) => setIntro(e.target.value)}
            rows={3}
            className={inputClassName}
          />
        </label>
        <label className="block sm:col-span-2">
          <span className={labelClassName}>
            Section key{" "}
            <span className="font-normal text-[#6B7280]">(advanced)</span>
          </span>
          <input
            type="text"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            className={inputClassName}
            placeholder="Optional stable identifier"
          />
        </label>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="submit"
          className="fcf-report-settings-button rounded-lg bg-[#0869D8] px-4 font-bold text-white hover:bg-[#0557B8]"
        >
          Add section
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="fcf-report-settings-button rounded-lg border border-[#E5E7EB] bg-white px-4 font-bold text-[#2B2B2B] hover:bg-[#F3F4F6]"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function FullCutFillSectionCard({
  section,
  index,
  totalCount,
  data,
  onChange,
  onSectionDrop,
  showComponents = true,
}: {
  section: FullCutFillSection;
  index: number;
  totalCount: number;
  data: FullCutFillReportData;
  onChange: FullCutFillDraftChange;
  onSectionDrop: (event: DragEvent<HTMLElement>) => void;
  showComponents?: boolean;
}) {
  const name = sectionDisplayName(section);
  const isFirst = index === 0;
  const isLast = index === totalCount - 1;
  const componentCount = countComponentsForSection(data, section.id);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  function patchField(
    field:
      | "key"
      | "numberLabel"
      | "title"
      | "subtitle"
      | "intro"
      | "accentColor",
    value: string,
  ) {
    onChange((prev) =>
      updateFullCutFillSection(prev, section.id, { [field]: value }),
    );
  }

  function handleDelete() {
    setDeleteDialogOpen(true);
  }

  function moveSection(delta: -1 | 1) {
    onChange((prev) => {
      const currentIndex = prev.sections.findIndex(
        (item) => item.id === section.id,
      );
      if (currentIndex === -1) return prev;
      return moveFullCutFillSection(prev, section.id, currentIndex + delta);
    });
  }
  const resolvedAccent = resolveSectionAccent(section);
  const authoredAccent = normalizeSectionAccentColor(section.accentColor);

  return (
    <article
      onDragOver={(event) => event.preventDefault()}
      onDrop={onSectionDrop}
      className={
        section.visible
          ? "rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
          : "rounded-xl border border-dashed border-[#D1D5DB] bg-[#F9FAFB] p-5 opacity-90"
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="break-words text-base font-bold text-[#2B2B2B]">
              {section.numberLabel.trim() ? (
                <>
                  <span className="text-[#0557B8]">
                    {section.numberLabel.trim()}
                  </span>{" "}
                  {section.title.trim() || "Untitled section"}
                </>
              ) : (
                section.title.trim() || "Untitled section"
              )}
            </h3>
            <span
              className={
                section.visible
                  ? "rounded-md bg-[#ECFDF5] px-2 py-0.5 text-xs font-semibold text-[#008542]"
                  : "rounded-md bg-[#F3F4F6] px-2 py-0.5 text-xs font-semibold text-[#6B7280]"
              }
            >
              {section.visible ? "Visible" : "Hidden"}
            </span>
          </div>
          <p className="mt-1 text-sm text-[#6B7280]">
            {formatComponentCount(componentCount)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => moveSection(-1)}
            aria-label={`Move ${name} up`}
            className="fcf-report-settings-action rounded-[5px] border border-[#E5E7EB] bg-white text-[#2B2B2B] hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Move up
          </button>
          <button
            type="button"
            disabled={isLast}
            onClick={() => moveSection(1)}
            aria-label={`Move ${name} down`}
            className="fcf-report-settings-action rounded-[5px] border border-[#E5E7EB] bg-white text-[#2B2B2B] hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Move down
          </button>
          <button
            type="button"
            onClick={handleDelete}
            aria-label={`Delete ${name}`}
            className="fcf-report-settings-action rounded-[5px] border border-[#FECACA] bg-white text-[#EF4B4D] hover:bg-[#FEF2F2]"
          >
            Delete
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className={labelClassName}>Number label</span>
          <input
            type="text"
            value={section.numberLabel}
            onChange={(e) => patchField("numberLabel", e.target.value)}
            className={inputClassName}
          />
        </label>
        <label className="block">
          <span className={labelClassName}>Section title</span>
          <input
            type="text"
            value={section.title}
            onChange={(e) => patchField("title", e.target.value)}
            className={inputClassName}
          />
        </label>
        <label className="block">
          <span className={labelClassName}>Section color (hex)</span>
          <div className="flex items-center gap-2">
            <span
              className="h-8 w-8 shrink-0 rounded-md border border-[#DCE4EC]"
              style={{ backgroundColor: authoredAccent ?? resolvedAccent }}
              aria-hidden="true"
            />
            <input
              type="text"
              value={section.accentColor}
              onChange={(e) => patchField("accentColor", e.target.value)}
              className={inputClassName}
              placeholder={resolvedAccent}
            />
          </div>
        </label>
        <label className="block sm:col-span-2">
          <span className={labelClassName}>Subtitle</span>
          <input
            type="text"
            value={section.subtitle}
            onChange={(e) => patchField("subtitle", e.target.value)}
            className={inputClassName}
          />
        </label>
        <label className="block sm:col-span-2">
          <span className={labelClassName}>Introductory text</span>
          <textarea
            value={section.intro}
            onChange={(e) => patchField("intro", e.target.value)}
            rows={3}
            className={inputClassName}
          />
        </label>
        <label className="block sm:col-span-2">
          <span className={labelClassName}>
            Section key{" "}
            <span className="font-normal text-[#6B7280]">(advanced)</span>
          </span>
          <input
            type="text"
            value={section.key}
            onChange={(e) => patchField("key", e.target.value)}
            className={inputClassName}
          />
        </label>
      </div>

      {showComponents ? (
        <FullCutFillSectionComponents
          sectionId={section.id}
          sectionName={name}
          data={data}
          onChange={onChange}
        />
      ) : null}
      {deleteDialogOpen ? (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-[#0F172A]/55 px-4">
          <div className="w-full max-w-md rounded-[8px] bg-white p-5 text-[#26313D] shadow-xl">
            <h3 className="text-lg font-bold text-[#172033]">Delete section</h3>
            <p className="mt-2 text-sm leading-6 text-[#64748B]">
              Delete &quot;{name}&quot; and its {componentCount}{" "}
              {componentCount === 1 ? "component" : "components"} from this
              report draft?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteDialogOpen(false)}
                className="rounded-[5px] border border-[#D5DEE8] bg-white px-3 py-2 text-sm font-bold text-[#344150] hover:bg-[#F4F7FA]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleteDialogOpen(false);
                  onChange((prev) =>
                    deleteFullCutFillSection(prev, section.id),
                  );
                }}
                className="rounded-[5px] bg-[#EF4B4D] px-3 py-2 text-sm font-bold text-white hover:bg-[#D83B3D]"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </article>
  );
}
