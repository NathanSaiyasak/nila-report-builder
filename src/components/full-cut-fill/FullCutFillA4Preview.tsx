"use client";

/**
 * A4 portrait composition preview for Full Cut & Fill (Checkpoints 2G–2J).
 *
 * Pipeline:
 *   report data
 *     → buildFullCutFillPagePlan            (pure forced-boundary authority, 2G)
 *     → expandFullCutFillRegionFragments    (pure)
 *     → offscreen A4-width measurement      (client only, scale 1)
 *     → packFullCutFillMeasuredLayout       (pure, region-local)
 *     → visible A4 pages
 *     → display-only responsive scaler
 *     → Print / Save PDF via window.print() (2J; no capture / jsPDF)
 */

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import Link from "next/link";
import {
  FullCutFillComponentView,
  FullCutFillNarrativeParagraphView,
  type FigureRenderState,
} from "@/components/full-cut-fill/FullCutFillComponentBlocks";
import { FullCutFillPageHeader } from "@/components/full-cut-fill/FullCutFillPageHeader";
import "./full-cut-fill-a4-print.css";
import { NilaLogo } from "@/components/report/NilaLogo";
import {
  FIGURE_SETTLE_TIMEOUT_MS,
  resolveFigureAsset,
  waitForFigureImageSettle,
  type FigureImageOutcome,
  type FigureSettleHandle,
  type ResolvedFigureAsset,
} from "@/lib/full-cut-fill/figure-assets";
import { formatOptionalNumberWithUnit } from "@/lib/full-cut-fill/format";
import {
  expandFullCutFillRegionFragments,
  refineOversizedNarrativeFragments,
  type FullCutFillLayoutFragment,
  type FullCutFillRegionFragments,
} from "@/lib/full-cut-fill/layout-fragments";
import {
  FullCutFillMeasurementError,
  packFullCutFillMeasuredLayout,
  type FullCutFillMeasuredLayout,
  type FullCutFillMeasuredPage,
  type FullCutFillMeasuredSectionHeader,
} from "@/lib/full-cut-fill/measured-layout";
import {
  buildFullCutFillPagePlan,
  findComponentById,
  type FullCutFillPagePlan,
} from "@/lib/full-cut-fill/page-plan";
import type {
  FullCutFillFacts,
  FullCutFillReportData,
} from "@/lib/full-cut-fill/types";
import { resolveCalloutNumbers } from "@/lib/full-cut-fill/component-numbering";
import { sectionThemeStyle } from "@/lib/full-cut-fill/section-theme";
import {
  updateReportStatus,
  type FullCutFillSavedReport,
} from "@/lib/report-service";
import { getFullCutFillEditPath } from "@/lib/report-routes";

/**
 * Explicit print-export readiness for the FCF A4 preview (Checkpoint 2J).
 * Owned by `A4PaginatedInterior`; the preview chrome owns the print control.
 */
export type FullCutFillExportReadiness =
  | { status: "pending" }
  | { status: "failed"; message: string }
  | {
      status: "ready";
      /** Cover + final interior sheets. */
      pageCount: number;
      generation: number;
    };
const A4_WIDTH = "210mm";
const A4_HEIGHT = "297mm";
const PAGE_PAD = "30px";
const HEADER_BAND = "14mm";
const FOOTER_BAND = "12mm";
const PAGE_GAP_PX = 28;

/**
 * Single source for the rendered vertical gap between A4 fragments. The same
 * value feeds the visible pages, the measurement surface, and the packer, so
 * capacity accounting never ignores inter-fragment spacing.
 */
const A4_CONTENT_GAP_PX = 12;

/** Overflow tolerance in CSS pixels, matching the accepted 2G diagnostic. */
const OVERFLOW_TOLERANCE_PX = 1;

type A4Chrome = {
  showHeader: boolean;
  showFooter: boolean;
  showPageNumbers: boolean;
};

function A4PageScaler({
  children,
  ariaLabel,
  zoom = 1,
}: {
  children: ReactNode;
  ariaLabel: string;
  zoom?: number;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(1);
  const [pageHeightPx, setPageHeightPx] = useState(0);
  const scale = fitScale * zoom;

  const updateFitScale = useCallback(() => {
    const wrapper = wrapperRef.current;
    const page = pageRef.current;
    if (!wrapper || !page) return;
    const naturalWidth = page.offsetWidth;
    const naturalHeight = page.offsetHeight;
    if (naturalWidth <= 0) return;
    setFitScale(Math.min(1, wrapper.clientWidth / naturalWidth));
    setPageHeightPx(naturalHeight);
  }, []);

  useLayoutEffect(() => {
    updateFitScale();
  }, [updateFitScale]);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const observer = new ResizeObserver(() => {
      updateFitScale();
    });
    observer.observe(wrapper);
    if (pageRef.current) observer.observe(pageRef.current);
    window.addEventListener("resize", updateFitScale);
    if (document.fonts?.ready) {
      void document.fonts.ready.then(updateFitScale);
    }
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateFitScale);
    };
  }, [updateFitScale]);

  return (
    <div
      ref={wrapperRef}
      className="fcf-a4-scaler mx-auto w-full max-w-[210mm]"
      data-fcf-a4-scaler="true"
    >
      <div
        className="fcf-a4-scaler-frame relative w-full"
        style={{
          height: pageHeightPx > 0 ? pageHeightPx * scale : undefined,
        }}
      >
        <div
          ref={pageRef}
          role="document"
          aria-label={ariaLabel}
          className="absolute top-0 box-border overflow-hidden bg-white"
          style={{
            left: "50%",
            width: A4_WIDTH,
            height: A4_HEIGHT,
            boxSizing: "border-box",
            transform: `translateX(-50%) scale(${scale})`,
            transformOrigin: "top center",
          }}
          data-a4-page="true"
          data-fcf-print-page="true"
          data-preview-scale={String(scale)}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

function CoverPage({
  facts,
}: {
  facts: FullCutFillFacts;
}) {
  const { project, surveySegments } = facts;
  const reportTitle = "รายงานคำนวนปริมาณ ดินตัด-ดินถม";
  const projectName =
    project.projectName.trim() || "โครงการก่อสร้างทางหลวงหมายเลข 2182";
  const routeLabel =
    project.routeName.trim() || project.province.trim() || "สาย อ.เดชอุดม - อ.บุญฑริก";
  const distance = formatOptionalNumberWithUnit(project.totalDistanceKm, "กิโลเมตร");
  const coverImage =
    project.coverImageUrl.trim() || "/design/nila-cut-fill-route-map.png";
  const stationRange = surveySegments.length
    ? surveySegments
        .map(
          (segment) =>
            `กม. ${segment.startStation.trim() || "—"} - กม. ${
              segment.endStation.trim() || "—"
            }`,
        )
        .join(" และ ")
    : "Not specified";
  const surveyDate =
    project.surveyDateRange.trim() || project.surveyDate.trim() || "Not specified";

  return (
    <div
      className="relative h-full overflow-hidden bg-[#008542]"
      data-page-kind="cover"
    >
      <div
        className="absolute inset-x-0 top-0 h-[75%] bg-cover bg-center grayscale"
        style={{
          backgroundImage: `url('${coverImage.replaceAll("'", "\\'")}')`,
        }}
      />
      <div className="absolute inset-x-0 top-0 h-[75%] bg-gradient-to-b from-white/5 via-transparent to-[#00813C]/40" />
      <div
        className="absolute inset-x-0 bottom-0 h-[40%]"
        style={{
          background:
            "linear-gradient(180deg, rgba(0, 129, 60, 0.75) -20.6%, #00813C 27.64%)",
        }}
      />

      <div className="absolute left-[13mm] top-[13mm]">
        <NilaLogo height={43} />
      </div>

      <div className="absolute inset-x-[13mm] bottom-[13mm] text-white">
        <p className="text-[26px] font-bold leading-tight text-white">
          {reportTitle}
        </p>
        <h1 className="mt-1 break-words text-[52px] font-bold leading-none text-white">
          Cut &amp; Fill Report
        </h1>
        <div className="mt-5 h-0.5 w-14 bg-white" />
        <div className="mt-6 flex flex-wrap gap-2 text-[15px] font-semibold">
          <span className="border border-white/80 px-3.5 py-2">
            {projectName}
          </span>
          <span className="border border-white/80 px-3.5 py-2">
            {routeLabel}
          </span>
        </div>
        <div className="mt-7 max-w-[175mm] space-y-2 text-[16px] font-medium leading-snug">
          <p>
            <span className="font-bold">ช่วงกิโลเมตร :</span>{" "}
            {stationRange}
          </p>
          <p>
            <span className="font-bold">ระยะทางรวม :</span> {distance}
          </p>
        </div>
        <div className="mt-7 inline-block border border-white/90 px-3.5 py-2 text-[15px] font-semibold">
          <span className="font-bold">วันที่สำรวจ:</span> {surveyDate}
        </div>
      </div>
    </div>
  );
}

/**
 * Shared A4 interior page frame. Used by visible measured pages, by the empty
 * capacity probe, and by the fragment measurement page, so measured capacity
 * and visible capacity are produced by the same markup.
 */
function A4InteriorFrame({
  facts,
  document,
  chrome,
  pageLabel,
  contentRef,
  children,
  overlay,
  pageNumber,
  structuralPageKey,
  oversized = false,
}: {
  facts: FullCutFillFacts;
  document: FullCutFillReportData["document"];
  chrome: A4Chrome;
  pageLabel: string;
  sectionHeader: FullCutFillMeasuredSectionHeader | null;
  contentRef?: RefObject<HTMLDivElement | null>;
  children: ReactNode;
  overlay?: ReactNode;
  pageNumber?: number;
  structuralPageKey?: string;
  oversized?: boolean;
}) {
  const { project } = facts;

  return (
    <div
      className="relative flex h-full flex-col"
      style={{ padding: PAGE_PAD, boxSizing: "border-box" }}
      data-page-kind="interior"
      data-page-number={pageNumber === undefined ? undefined : String(pageNumber)}
      data-structural-page-key={structuralPageKey}
      data-overflow={oversized ? "true" : "false"}
      data-oversized={oversized ? "true" : "false"}
    >
      {chrome.showHeader ? (
        <div
          className="shrink-0"
          style={{ minHeight: HEADER_BAND, marginBottom: "6mm" }}
        >
          <FullCutFillPageHeader
            facts={facts}
            document={document}
            pageLabel={pageLabel}
            showPageNumber={chrome.showPageNumbers}
          />
        </div>
      ) : null}

      <div
        ref={contentRef}
        className="min-h-0 flex-1 overflow-hidden"
        data-a4-content="true"
      >
        <div
          className="flex flex-col"
          style={{ gap: A4_CONTENT_GAP_PX }}
          data-a4-content-flow="true"
        >
          {children}
        </div>
      </div>

      {chrome.showFooter ? (
        <footer
          className="mt-2 flex shrink-0 items-center justify-between gap-2 border-t border-[#E5E7EB]"
          style={{ minHeight: FOOTER_BAND }}
        >
          <p className="truncate text-[10px] text-[#6B7280]">
            {project.projectName.trim() || "Full Cut & Fill"}
          </p>
        </footer>
      ) : null}

      {overlay}
    </div>
  );
}

function SectionIntroFragmentView({
  fragment,
}: {
  fragment: Extract<FullCutFillLayoutFragment, { kind: "section_intro" }>;
}) {
  return (
    <div className="min-w-0">
      {fragment.mode === "opening" ? (
        <>
          <div className="border-b-[2px] border-[color-mix(in_srgb,var(--fcf-accent,#00813C)_30%,transparent)] pb-3">
            {fragment.sectionNumberLabel.trim() ? (
              <p className="text-[35px] font-bold leading-[30px] tracking-[-0.04em] text-[var(--fcf-accent,#00813C)]">
                {fragment.sectionNumberLabel}
              </p>
            ) : null}
            <h2 className="mt-1 break-words text-[25pt] font-bold leading-[30pt] text-[var(--fcf-accent,#00813C)]">
              {fragment.sectionTitle}
            </h2>
          </div>
          {fragment.subtitle.trim() ? (
            <p className="mt-2 break-words text-xs font-medium text-[#647067]">
              {fragment.subtitle}
            </p>
          ) : null}
          {fragment.intro ? (
            <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-[#3F4842]">
              {fragment.intro}
            </p>
          ) : null}
        </>
      ) : null}
      {fragment.emptyBody ? (
        <p className="mt-2 rounded border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2 text-xs text-[#6B7280]">
          This section has no visible body components.
        </p>
      ) : null}
    </div>
  );
}

/**
 * Generation-scoped figure state shared by the hidden measurement tree and
 * visible measured pages. `outcomes` is null until the readiness gate settles
 * every measurement-tree image.
 */
interface A4FigureAssets {
  assets: ReadonlyMap<string, ResolvedFigureAsset>;
  outcomes: ReadonlyMap<string, FigureImageOutcome> | null;
}

/**
 * One measurable fragment slot. Rendered identically in the hidden measurement
 * tree and in visible A4 pages so measured heights match rendered heights.
 */
function A4FragmentSlot({
  fragment,
  data,
  figures,
}: {
  fragment: FullCutFillLayoutFragment;
  data: FullCutFillReportData;
  figures: A4FigureAssets;
}) {
  let body: ReactNode = null;
  let preserveFontSize = fragment.kind === "section_intro";
  const sectionId =
    fragment.kind === "section_intro"
      ? fragment.sectionId
      : findComponentById(data, fragment.componentId)?.sectionId;
  const themedSection = data.sections.find(
    (section) => section.id === sectionId,
  );

  if (fragment.kind === "section_intro") {
    body = <SectionIntroFragmentView fragment={fragment} />;
  } else {
    const component = findComponentById(data, fragment.componentId);
    if (component && component.type !== "page_break") {
      preserveFontSize =
        component.type === "heading" || component.type === "project_summary";
      let figureState: FigureRenderState | undefined;
      if (component.type === "figure") {
        figureState = {
          resolved:
            figures.assets.get(component.id) ??
            resolveFigureAsset(component.content),
          outcome: figures.outcomes?.get(component.id) ?? "pending",
        };
      }
      body =
        fragment.kind === "narrative_paragraph" ? (
          <FullCutFillNarrativeParagraphView
            text={fragment.text}
            width={component.width}
            layout="a4"
          />
        ) : (
          <FullCutFillComponentView
            component={component}
            facts={data.facts}
            layout="a4"
            figure={figureState}
            calloutNumber={resolveCalloutNumbers(data.components).get(
              component.id,
            )}
          />
        );
    }
  }

  return (
    <div
      className={`fcf-component-surface ${
        preserveFontSize ? "fcf-font-size-fixed" : ""
      }`}
      data-fragment-key={fragment.key}
      style={themedSection ? sectionThemeStyle(themedSection) : undefined}
    >
      {body}
    </div>
  );
}

function OversizedOverlay() {
  return (
    <p
      className="pointer-events-none absolute right-[4mm] top-[4mm] z-10 max-w-[80mm] rounded border border-[#FDE68A] bg-[#FFFBEB] px-2 py-1 text-[10px] font-medium text-[#92400E]"
      role="status"
      data-oversized-notice="true"
    >
      Oversized content: this block is taller than one A4 page and is clipped to
      the page content area.
    </p>
  );
}

function MeasuredInteriorPage({
  page,
  data,
  isEmptyReport,
  figures,
}: {
  page: FullCutFillMeasuredPage;
  data: FullCutFillReportData;
  isEmptyReport: boolean;
  figures: A4FigureAssets;
}) {
  const oversized = page.oversizedFragmentKeys.length > 0;

  return (
    <A4InteriorFrame
      facts={data.facts}
      document={data.document}
      chrome={page}
      pageLabel={String(page.pageNumber)}
      sectionHeader={page.sectionHeader}
      pageNumber={page.pageNumber}
      structuralPageKey={page.structuralPageKey}
      oversized={oversized}
      overlay={oversized ? <OversizedOverlay /> : null}
    >
      {page.fragments.map((fragment) => (
        <A4FragmentSlot
          key={fragment.key}
          fragment={fragment}
          data={data}
          figures={figures}
        />
      ))}

      {page.fragments.length === 0 ? (
        <p className="rounded border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-3 py-4 text-center text-xs text-[#6B7280]">
          {isEmptyReport
            ? "No visible report body content."
            : "Empty page (page break)."}
        </p>
      ) : null}
    </A4InteriorFrame>
  );
}

/**
 * Hidden, layout-active measurement surface at unscaled A4 geometry.
 * Uses `opacity: 0` with a zero-height clipping wrapper (never `display: none`)
 * so fragments remain measurable without affecting application layout.
 */
function A4MeasurementSurface({
  data,
  chrome,
  fragments,
  probeContentRef,
  treeRef,
  figures,
}: {
  data: FullCutFillReportData;
  chrome: A4Chrome;
  fragments: FullCutFillLayoutFragment[];
  probeContentRef: RefObject<HTMLDivElement | null>;
  treeRef: RefObject<HTMLDivElement | null>;
  figures: A4FigureAssets;
}) {
  return (
    <div
      aria-hidden="true"
      role="presentation"
      data-fcf-measure-root="true"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: A4_WIDTH,
        height: 0,
        overflow: "hidden",
        opacity: 0,
        pointerEvents: "none",
        zIndex: -1,
      }}
    >
      <div
        style={{
          width: A4_WIDTH,
          height: A4_HEIGHT,
          boxSizing: "border-box",
          overflow: "hidden",
          background: "#FFFFFF",
        }}
        data-a4-page="true"
        data-measure-role="capacity-probe"
      >
        <A4InteriorFrame
          facts={data.facts}
          document={data.document}
          chrome={chrome}
          pageLabel="Capacity probe"
          sectionHeader={null}
          contentRef={probeContentRef}
        >
          {null}
        </A4InteriorFrame>
      </div>

      <div
        ref={treeRef}
        style={{
          width: A4_WIDTH,
          height: A4_HEIGHT,
          boxSizing: "border-box",
          overflow: "hidden",
          background: "#FFFFFF",
        }}
        data-a4-page="true"
        data-measure-role="fragments"
      >
        <A4InteriorFrame
          facts={data.facts}
          document={data.document}
          chrome={chrome}
          pageLabel="Fragment measurement"
          sectionHeader={null}
        >
          {fragments.map((fragment) => (
            <A4FragmentSlot
              key={fragment.key}
              fragment={fragment}
              data={data}
              figures={figures}
            />
          ))}
        </A4InteriorFrame>
      </div>
    </div>
  );
}

function InteriorStatusPanel({
  tone,
  title,
  detail,
}: {
  tone: "pending" | "error";
  title: string;
  detail: string;
}) {
  return (
    <div
      className={
        tone === "error"
          ? "no-print mx-auto w-full max-w-[210mm] rounded-xl border border-[#FCA5A5] bg-white px-6 py-10 text-center"
          : "no-print mx-auto w-full max-w-[210mm] rounded-xl border border-[#E5E7EB] bg-white px-6 py-10 text-center"
      }
      role="status"
      aria-live="polite"
      data-fcf-no-print="true"
      data-pagination-state={tone === "error" ? "failed" : "paginating"}
    >
      <p
        className={
          tone === "error"
            ? "text-sm font-semibold text-[#B91C1C]"
            : "text-sm font-semibold text-[#2B2B2B]"
        }
      >
        {title}
      </p>
      <p className="mt-2 text-xs text-[#6B7280]">{detail}</p>
    </div>
  );
}

type PaginationPhase =
  | {
      status: "measuring";
      regions: FullCutFillRegionFragments[];
      pass: 0 | 1;
      /** True once every measurement-tree figure image has settled. */
      figuresSettled: boolean;
      figureOutcomes: ReadonlyMap<string, FigureImageOutcome> | null;
    }
  | {
      status: "ready";
      layout: FullCutFillMeasuredLayout;
      figureOutcomes: ReadonlyMap<string, FigureImageOutcome> | null;
    }
  | {
      status: "failed";
      message: string;
    };

/**
 * Measures fragments offscreen, packs measured pages, and renders them.
 * Mounted under a report-identity key so a newly loaded report restarts
 * measurement from a clean state instead of reusing stale results.
 */
function A4PaginatedInterior({
  report,
  plan,
  previewZoom,
  onExportReadinessChange,
}: {
  report: FullCutFillSavedReport;
  plan: FullCutFillPagePlan;
  previewZoom: number;
  onExportReadinessChange?: (readiness: FullCutFillExportReadiness) => void;
}) {
  const data = report.data;
  const initialRegions = useMemo(
    () => expandFullCutFillRegionFragments(data, plan),
    [data, plan],
  );
  const [phase, setPhase] = useState<PaginationPhase>(() => ({
    status: "measuring",
    regions: initialRegions,
    pass: 0,
    figuresSettled: false,
    figureOutcomes: null,
  }));

  const generationRef = useRef(0);
  const probeContentRef = useRef<HTMLDivElement>(null);
  const treeRef = useRef<HTMLDivElement>(null);
  const onReadinessRef = useRef(onExportReadinessChange);
  useEffect(() => {
    onReadinessRef.current = onExportReadinessChange;
  }, [onExportReadinessChange]);

  /** Resolved once per report generation; deterministic and fetch-free. */
  const figureAssets = useMemo(() => {
    const map = new Map<string, ResolvedFigureAsset>();
    for (const component of data.components) {
      if (component.type === "figure") {
        map.set(component.id, resolveFigureAsset(component.content));
      }
    }
    return map;
  }, [data]);

  const measuringRegions =
    phase.status === "measuring" ? phase.regions : null;
  const pass = phase.status === "measuring" ? phase.pass : 0;
  const figuresSettled =
    phase.status === "measuring" ? phase.figuresSettled : true;
  const figureOutcomes =
    phase.status !== "failed" ? phase.figureOutcomes : null;

  useEffect(() => {
    if (!measuringRegions) return;

    const regions: FullCutFillRegionFragments[] = measuringRegions;
    generationRef.current += 1;
    const generation = generationRef.current;
    let cancelled = false;
    const settleHandles: FigureSettleHandle[] = [];

    const isStale = () => cancelled || generation !== generationRef.current;

    async function run() {
      try {
        if (document.fonts?.ready) {
          await document.fonts.ready;
        }
        // One bounded settle frame; no polling loop.
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => resolve());
        });
        if (isStale()) return;

        const probe = probeContentRef.current;
        const tree = treeRef.current;
        if (!probe || !tree) {
          throw new FullCutFillMeasurementError(
            "A4 measurement surface was unavailable.",
          );
        }

        if (!figuresSettled) {
          // Readiness gate: every measurement-tree figure image settles
          // (decode/load success, failure, zero-size, or bounded timeout)
          // before any height is read. The aggregate always settles.
          const images = Array.from(
            tree.querySelectorAll<HTMLImageElement>("img[data-figure-img]"),
          );
          const outcomes = new Map<string, FigureImageOutcome>();
          await Promise.all(
            images.map(async (image) => {
              const componentId = image.dataset.figureComponentId;
              if (!componentId) return;
              const handle = waitForFigureImageSettle(
                image,
                FIGURE_SETTLE_TIMEOUT_MS,
              );
              settleHandles.push(handle);
              outcomes.set(componentId, await handle.promise);
            }),
          );
          if (isStale()) return;
          // Re-render the measurement tree in final figure states (failed
          // figures become measurable fallbacks), then measure on the next
          // effect run.
          setPhase({
            status: "measuring",
            regions,
            pass,
            figuresSettled: true,
            figureOutcomes: outcomes,
          });
          return;
        }

        const capacity = probe.clientHeight;
        const heights = new Map<string, number>();
        tree
          .querySelectorAll<HTMLElement>("[data-fragment-key]")
          .forEach((element) => {
            const key = element.dataset.fragmentKey;
            if (key) {
              heights.set(key, element.getBoundingClientRect().height);
            }
          });

        if (pass === 0) {
          const refined = refineOversizedNarrativeFragments(
            data,
            regions,
            heights,
            capacity,
            OVERFLOW_TOLERANCE_PX,
          );
          if (refined.changed) {
            if (isStale()) return;
            setPhase({
              status: "measuring",
              regions: refined.regions,
              pass: 1,
              figuresSettled: true,
              figureOutcomes,
            });
            return;
          }
        }

        const layout = packFullCutFillMeasuredLayout(
          plan,
          regions,
          heights,
          {
            capacity,
            gap: A4_CONTENT_GAP_PX,
            tolerance: OVERFLOW_TOLERANCE_PX,
          },
        );
        if (isStale()) return;
        setPhase({ status: "ready", layout, figureOutcomes });
      } catch (error) {
        if (isStale()) return;
        setPhase({
          status: "failed",
          message:
            error instanceof Error
              ? error.message
              : "A4 measurement failed for an unknown reason.",
        });
      }
    }

    void run();

    return () => {
      cancelled = true;
      // Cancel any in-flight image settle waits: removes their load/error
      // listeners and timeout handles so stale generations cannot leak.
      settleHandles.forEach((handle) => handle.cancel());
    };
  }, [measuringRegions, pass, figuresSettled, figureOutcomes, data, plan]);

  /**
   * Export readiness (2J): pending/failed immediately; ready only after the
   * final visible pages have committed and one settle frame has passed.
   * Does not re-decode figures or remount pages.
   */
  useEffect(() => {
    const notify = onReadinessRef.current;
    if (!notify) return;

    if (phase.status === "measuring") {
      notify({ status: "pending" });
      return;
    }

    if (phase.status === "failed") {
      notify({ status: "failed", message: phase.message });
      return;
    }

    const generation = generationRef.current;
    const pageCount = 1 + phase.layout.pages.length;
    let cancelled = false;
    let outerFrame = 0;
    let innerFrame = 0;

    // Two frames: first lets React commit the visible page tree; second is
    // the required settle frame before enabling print.
    outerFrame = requestAnimationFrame(() => {
      innerFrame = requestAnimationFrame(() => {
        if (cancelled) return;
        if (generation !== generationRef.current) return;
        notify({ status: "ready", pageCount, generation });
      });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(outerFrame);
      cancelAnimationFrame(innerFrame);
    };
  }, [phase]);

  useEffect(() => {
    return () => {
      // Remount / unmount invalidates any prior ready state immediately.
      onReadinessRef.current?.({ status: "pending" });
    };
  }, []);

  const measuredFragments = useMemo(
    () =>
      measuringRegions
        ? measuringRegions.flatMap((region) => region.fragments)
        : [],
    [measuringRegions],
  );

  const chrome: A4Chrome = {
    showHeader: plan.document.showHeader,
    showFooter: false,
    showPageNumbers: plan.document.showPageNumbers,
  };

  return (
    <>
      {phase.status === "ready" ? (
        phase.layout.pages.map((page) => (
          <A4PageScaler
            key={page.key}
            ariaLabel={`Page ${page.pageNumber} of ${phase.layout.totalNumberedPages}`}
            zoom={previewZoom}
          >
            <MeasuredInteriorPage
              page={page}
              data={data}
              isEmptyReport={plan.isEmptyReport}
              figures={{ assets: figureAssets, outcomes: phase.figureOutcomes }}
            />
          </A4PageScaler>
        ))
      ) : phase.status === "failed" ? (
        <InteriorStatusPanel
          tone="error"
          title="Pagination unavailable"
          detail={`Interior pages are not shown because A4 measurement did not complete. ${phase.message}`}
        />
      ) : (
        <InteriorStatusPanel
          tone="pending"
          title="Paginating report…"
          detail="Measuring A4 page capacity, figure images, and content heights."
        />
      )}

      {measuringRegions ? (
        <A4MeasurementSurface
          data={data}
          chrome={chrome}
          fragments={measuredFragments}
          probeContentRef={probeContentRef}
          treeRef={treeRef}
          figures={{ assets: figureAssets, outcomes: figureOutcomes }}
        />
      ) : null}
    </>
  );
}

/**
 * Default Full Cut & Fill A4 preview: cover + measured interior page stack,
 * with native Print / Save PDF once pagination is ready (Checkpoint 2J).
 *
 * Remounted on report identity so prior export readiness cannot leak.
 */
export function FullCutFillA4Preview({
  report,
}: {
  report: FullCutFillSavedReport;
}) {
  return (
    <FullCutFillA4PreviewSession
      key={`${report.id}:${report.updatedAt}`}
      report={report}
    />
  );
}

function FullCutFillA4PreviewSession({
  report,
}: {
  report: FullCutFillSavedReport;
}) {
  const plan = useMemo(
    () =>
      buildFullCutFillPagePlan(report.data, {
        status: report.status === "draft" ? "draft" : "final",
      }),
    [report.data, report.status],
  );
  const title =
    report.data.facts.project.reportTitle.trim() ||
    "Untitled Full Cut & Fill Report";

  const [readiness, setReadiness] = useState<FullCutFillExportReadiness>({
    status: "pending",
  });
  const [previewZoom, setPreviewZoom] = useState(1);
  const previewRootRef = useRef<HTMLDivElement>(null);
  const previewZoomAnchorRef = useRef<{
    element: HTMLElement;
    clientX: number;
    clientY: number;
    ratioX: number;
    ratioY: number;
  } | null>(null);
  const readinessRef = useRef(readiness);
  useEffect(() => {
    readinessRef.current = readiness;
  }, [readiness]);
  const printingRef = useRef(false);

  const handleExportReadinessChange = useCallback(
    (next: FullCutFillExportReadiness) => {
      setReadiness(next);
    },
    [],
  );

  const handlePrint = useCallback(() => {
    const current = readinessRef.current;
    if (current.status !== "ready" || printingRef.current) return;

    printingRef.current = true;
    const generation = current.generation;
    requestAnimationFrame(() => {
      const latest = readinessRef.current;
      if (latest.status !== "ready" || latest.generation !== generation) {
        printingRef.current = false;
        return;
      }
      window.print();
      void updateReportStatus(report.id, "exported");
      printingRef.current = false;
    });
  }, [report.id]);

  const printEnabled = readiness.status === "ready";
  const printLabel = printEnabled
    ? "Print / Save PDF"
    : "Print / Save PDF (paginating…)";
  const zoomPct = Math.round(previewZoom * 100);
  useLayoutEffect(() => {
    const anchor = previewZoomAnchorRef.current;
    previewZoomAnchorRef.current = null;
    if (!anchor || !anchor.element.isConnected) return;

    const nextRect = anchor.element.getBoundingClientRect();
    const nextY = nextRect.top + nextRect.height * anchor.ratioY;
    const deltaY = nextY - anchor.clientY;

    if (Math.abs(deltaY) > 0.01) {
      window.scrollBy({ left: 0, top: deltaY });
    }
  }, [previewZoom]);

  const setPreviewZoomAnchor = useCallback((clientX: number, clientY: number) => {
    const target = document.elementFromPoint(clientX, clientY);
    const element =
      target?.closest<HTMLElement>("[data-a4-page='true']") ??
      document.querySelector<HTMLElement>("[data-a4-page='true']");

    if (!element) return;

    const rect = element.getBoundingClientRect();
    previewZoomAnchorRef.current = {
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

  const setPreviewZoomFromViewportCenter = useCallback(() => {
    setPreviewZoomAnchor(window.innerWidth / 2, window.innerHeight / 2);
  }, [setPreviewZoomAnchor]);

  const zoomPreviewTo = useCallback((nextZoom: number) => {
    setPreviewZoomFromViewportCenter();
    setPreviewZoom(
      Math.min(1.4, Math.max(0.1, Number(nextZoom.toFixed(4)))),
    );
  }, [setPreviewZoomFromViewportCenter]);

  const zoomPreviewBy = useCallback((delta: number) => {
    setPreviewZoomFromViewportCenter();
    setPreviewZoom((current) =>
      Math.min(1.4, Math.max(0.1, Number((current + delta).toFixed(2)))),
    );
  }, [setPreviewZoomFromViewportCenter]);

  useEffect(() => {
    const root = previewRootRef.current;
    if (!root) return;

    const handlePreviewPinchZoom = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      if (event.cancelable) event.preventDefault();
      setPreviewZoomAnchor(event.clientX, event.clientY);

      const deltaPixels =
        event.deltaMode === 1
          ? event.deltaY * 16
          : event.deltaMode === 2
            ? event.deltaY * window.innerHeight
            : event.deltaY;
      const boundedDelta = Math.min(120, Math.max(-120, deltaPixels));

      setPreviewZoom((current) =>
        Math.min(
          1.4,
          Math.max(0.1, Number((current * Math.exp(-boundedDelta * 0.01)).toFixed(4))),
        ),
      );
    };

    root.addEventListener("wheel", handlePreviewPinchZoom, {
      passive: false,
    });
    return () => {
      root.removeEventListener("wheel", handlePreviewPinchZoom);
    };
  }, [setPreviewZoomAnchor]);

  function scrollToSection(sectionTitle: string) {
    const heading = Array.from(
      document.querySelectorAll<HTMLElement>("[data-a4-page] h2"),
    ).find((element) => element.textContent?.trim() === sectionTitle.trim());
    heading
      ?.closest<HTMLElement>("[data-a4-page]")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div
      className="min-h-screen bg-[#334155]"
      data-fcf-a4-preview="true"
    >
      <header className="no-print sticky top-0 z-30 border-b border-[#334155] bg-[#0F172A] px-4 py-2.5 text-white">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/dashboard"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[5px] bg-white/5 text-lg text-[#ABCDEB] ring-1 ring-white/10 transition hover:bg-white/10 hover:text-white"
            aria-label="Go to dashboard"
            title="Go to dashboard"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
            >
              <path
                d="M3.75 10.5 12 3.75l8.25 6.75v9a.75.75 0 0 1-.75.75h-5.25v-6h-4.5v6H4.5a.75.75 0 0 1-.75-.75v-9Z"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
          <Link
            href={getFullCutFillEditPath(report.id)}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:bg-white/5 hover:text-white"
          >
            ← Back to editor
          </Link>
          <div className="h-5 w-px bg-white/10" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white">{title}</p>
            <p className="text-[10px] text-[#94A3B8]">
              A4 ·{" "}
              {readiness.status === "ready"
                ? `${readiness.pageCount} pages ready`
                : readiness.status === "failed"
                  ? "pagination failed"
                  : "paginating report…"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              disabled={!printEnabled}
              className="rounded-md bg-[#1B4F8A] px-3 py-1.5 font-semibold text-white hover:bg-[#2A6BB5] disabled:cursor-not-allowed disabled:opacity-45"
              style={{ fontSize: 14, lineHeight: 1.15 }}
              data-fcf-print-control="true"
            >
              {printLabel}
            </button>
          </div>
        </div>
        {readiness.status === "failed" ? (
          <p className="mt-2 text-xs text-[#FCA5A5]">
            Print is unavailable because pagination failed.{" "}
            {readiness.message}
          </p>
        ) : null}
      </header>

      <div ref={previewRootRef} className="relative flex min-h-[calc(100vh-53px)]">
        <aside className="no-print sticky top-[53px] hidden h-[calc(100vh-53px)] w-64 shrink-0 overflow-y-auto border-r border-[#334155] bg-[#1E293B] lg:block">
          <p className="border-b border-[#334155] px-4 py-3 text-[10px] font-bold uppercase tracking-normal text-[#94A3B8]">
            Report sections
          </p>
          <button
            type="button"
            onClick={() =>
              document
                .querySelector<HTMLElement>('[aria-label="Cover page"]')
                ?.scrollIntoView({ behavior: "smooth", block: "start" })
            }
            className="flex w-full items-center gap-3 border-b border-[#334155]/70 px-4 py-3 text-left text-xs font-semibold text-[#E2E8F0] hover:bg-[#334155]"
          >
            <span className="flex h-7 w-6 items-center justify-center rounded bg-[#475569] font-mono text-[10px]">
              1
            </span>
            Cover
          </button>
          {report.data.sections
            .filter((section) => section.visible)
            .map((section) => (
              <button
                key={section.id}
                type="button"
                onClick={() =>
                  scrollToSection(section.title.trim() || "Untitled section")
                }
                className="flex w-full items-start gap-3 border-b border-[#334155]/70 px-4 py-3 text-left text-[#94A3B8] hover:bg-[#334155] hover:text-white"
              >
                <span className="flex h-7 min-w-7 items-center justify-center rounded bg-[#334155] font-mono text-[10px] text-[#CBD5E1]">
                  {section.numberLabel || "•"}
                </span>
                <span className="pt-1 text-xs leading-snug">
                  {section.title.trim() || "Untitled section"}
                </span>
              </button>
            ))}
        </aside>

        <div
          className="min-w-0 flex-1 overflow-hidden px-4 py-8 sm:px-6"
          data-fcf-print-root="true"
        >
          <div
            className="mx-auto flex max-w-4xl flex-col"
            style={{ gap: PAGE_GAP_PX * previewZoom }}
          >
            <A4PageScaler
              ariaLabel="Cover page"
              zoom={previewZoom}
            >
              <CoverPage facts={report.data.facts} />
            </A4PageScaler>

            <A4PaginatedInterior
              report={report}
              plan={plan}
              previewZoom={previewZoom}
              onExportReadinessChange={handleExportReadinessChange}
            />
          </div>
        </div>
        <div
          className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-1"
          data-fcf-no-print="true"
          aria-label="Preview zoom controls"
        >
          <button
            type="button"
            onClick={() => zoomPreviewBy(-0.1)}
            disabled={previewZoom <= 0.1}
            className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-[#1E293B] text-xs font-bold leading-none text-white shadow-lg hover:bg-[#334155] disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Zoom out preview"
          >
            −
          </button>
          <button
            type="button"
            onClick={() => zoomPreviewTo(1)}
            className="h-[24px] min-w-[56px] rounded-full bg-[#1E293B] px-3 font-semibold text-white shadow-lg hover:bg-[#334155]"
            style={{ fontSize: 12, lineHeight: 1 }}
            aria-label="Reset preview zoom to true size"
            title="Reset preview zoom to true size"
          >
            {zoomPct}%
          </button>
          <button
            type="button"
            onClick={() => zoomPreviewBy(0.1)}
            disabled={previewZoom >= 1.4}
            className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-[#1E293B] text-xs font-bold leading-none text-white shadow-lg hover:bg-[#334155] disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Zoom in preview"
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
}

export { buildFullCutFillPagePlan };
