/**
 * Pure structural page planner for Full Cut & Fill A4 composition (Checkpoint 2G).
 *
 * - No DOM access
 * - No mutation / normalize / persistence
 * - Forced page boundaries only from visible `page_break` components
 */

import type {
  FullCutFillComponent,
  FullCutFillDocumentSettings,
  FullCutFillReportData,
  FullCutFillSection,
} from "./types";

export type FullCutFillPlanStatus = "draft" | "final";

export type PageSectionMode = "opening" | "continuation";

export interface FullCutFillPageSectionHeader {
  sectionId: string;
  numberLabel: string;
  title: string;
  subtitle: string;
  mode: PageSectionMode;
}

export type FullCutFillPageBlock =
  | {
      kind: "section_intro";
      key: string;
      sectionId: string;
      numberLabel: string;
      title: string;
      subtitle: string;
      intro: string;
      mode: PageSectionMode;
      /** True when the section has no visible non-break body components. */
      emptyBody: boolean;
    }
  | {
      kind: "component";
      key: string;
      sectionId: string;
      componentId: string;
    };

export interface FullCutFillCoverPlan {
  key: "cover";
  status: FullCutFillPlanStatus;
}

export interface FullCutFillInteriorPagePlan {
  key: string;
  kind: "interior";
  /** 1-based interior page number (cover excluded). */
  pageNumber: number;
  showHeader: boolean;
  showFooter: boolean;
  showPageNumbers: boolean;
  /**
   * Section chrome for this page when content establishes or continues a section.
   * May be null for empty pages created solely by page breaks.
   */
  sectionHeader: FullCutFillPageSectionHeader | null;
  blocks: FullCutFillPageBlock[];
}

export interface FullCutFillPagePlan {
  cover: FullCutFillCoverPlan;
  interiors: FullCutFillInteriorPagePlan[];
  totalNumberedPages: number;
  document: FullCutFillDocumentSettings;
  /** True when there is no visible non-break body content. */
  isEmptyReport: boolean;
}

export interface BuildFullCutFillPagePlanOptions {
  status?: FullCutFillPlanStatus;
}

function visibleComponentsForSection(
  data: FullCutFillReportData,
  sectionId: string,
): FullCutFillComponent[] {
  return data.components.filter(
    (component) =>
      component.sectionId === sectionId && component.visible !== false,
  );
}

function sectionDisplayTitle(section: FullCutFillSection): string {
  return section.title.trim() || "Untitled section";
}

/**
 * Build a deterministic A4 page plan from report data.
 * Does not mutate `data`.
 */
export function buildFullCutFillPagePlan(
  data: FullCutFillReportData,
  options?: BuildFullCutFillPagePlanOptions,
): FullCutFillPagePlan {
  const status: FullCutFillPlanStatus =
    options?.status === "final" ? "final" : "draft";
  const document = data.document;
  const visibleSections = data.sections.filter(
    (section) => section.visible !== false,
  );

  type MutablePage = {
    blocks: FullCutFillPageBlock[];
    sectionHeader: FullCutFillPageSectionHeader | null;
    expectContinuationForSectionId: string | null;
  };

  const rawPages: MutablePage[] = [];
  let current: MutablePage = {
    blocks: [],
    sectionHeader: null,
    expectContinuationForSectionId: null,
  };

  function flushCurrent(): void {
    rawPages.push(current);
    current = {
      blocks: [],
      sectionHeader: null,
      expectContinuationForSectionId: null,
    };
  }

  const openedSections = new Set<string>();
  let hasNonBreakBody = false;

  for (const section of visibleSections) {
    if (current.blocks.length > 0) {
      flushCurrent();
    }

    const comps = visibleComponentsForSection(data, section.id);
    const nonBreakComps = comps.filter((c) => c.type !== "page_break");
    let placedIntroForSection = openedSections.has(section.id);

    if (comps.length === 0) {
      const introBlock: FullCutFillPageBlock = {
        kind: "section_intro",
        key: `section-intro-${section.id}`,
        sectionId: section.id,
        numberLabel: section.numberLabel,
        title: sectionDisplayTitle(section),
        subtitle: section.subtitle,
        intro: section.intro,
        mode: "opening",
        emptyBody: true,
      };
      if (!current.sectionHeader) {
        current.sectionHeader = {
          sectionId: section.id,
          numberLabel: section.numberLabel,
          title: sectionDisplayTitle(section),
          subtitle: section.subtitle,
          mode: "opening",
        };
      }
      current.blocks.push(introBlock);
      openedSections.add(section.id);
      continue;
    }

    for (const component of comps) {
      if (component.type === "page_break") {
        const continueId = openedSections.has(section.id) ? section.id : null;
        flushCurrent();
        if (continueId) {
          current.expectContinuationForSectionId = continueId;
        }
        continue;
      }

      hasNonBreakBody = true;

      if (!placedIntroForSection) {
        const introBlock: FullCutFillPageBlock = {
          kind: "section_intro",
          key: `section-intro-${section.id}`,
          sectionId: section.id,
          numberLabel: section.numberLabel,
          title: sectionDisplayTitle(section),
          subtitle: section.subtitle,
          intro: section.intro,
          mode: "opening",
          emptyBody: false,
        };
        current.blocks.push(introBlock);
        if (!current.sectionHeader) {
          current.sectionHeader = {
            sectionId: section.id,
            numberLabel: section.numberLabel,
            title: sectionDisplayTitle(section),
            subtitle: section.subtitle,
            mode: "opening",
          };
        }
        openedSections.add(section.id);
        placedIntroForSection = true;
        current.expectContinuationForSectionId = null;
      } else if (
        current.expectContinuationForSectionId === section.id ||
        (current.blocks.length === 0 &&
          openedSections.has(section.id) &&
          !current.sectionHeader)
      ) {
        if (!current.sectionHeader) {
          current.sectionHeader = {
            sectionId: section.id,
            numberLabel: section.numberLabel,
            title: sectionDisplayTitle(section),
            subtitle: section.subtitle,
            mode: "continuation",
          };
        }
        current.expectContinuationForSectionId = null;
      }

      current.blocks.push({
        kind: "component",
        key: `component-${component.id}`,
        sectionId: section.id,
        componentId: component.id,
      });
    }

    if (nonBreakComps.length === 0 && !openedSections.has(section.id)) {
      const introBlock: FullCutFillPageBlock = {
        kind: "section_intro",
        key: `section-intro-${section.id}`,
        sectionId: section.id,
        numberLabel: section.numberLabel,
        title: sectionDisplayTitle(section),
        subtitle: section.subtitle,
        intro: section.intro,
        mode: "opening",
        emptyBody: true,
      };
      if (!current.sectionHeader) {
        current.sectionHeader = {
          sectionId: section.id,
          numberLabel: section.numberLabel,
          title: sectionDisplayTitle(section),
          subtitle: section.subtitle,
          mode: "opening",
        };
      }
      current.blocks.push(introBlock);
      openedSections.add(section.id);
    }
  }

  flushCurrent();

  let finalPages = rawPages;
  if (visibleSections.length === 0) {
    finalPages = [
      {
        blocks: [],
        sectionHeader: null,
        expectContinuationForSectionId: null,
      },
    ];
  }

  const isEmptyReport =
    visibleSections.length === 0 ||
    (!hasNonBreakBody &&
      finalPages.every((page) =>
        page.blocks.every(
          (block) => block.kind !== "component",
        ),
      ));

  const interiors: FullCutFillInteriorPagePlan[] = finalPages.map(
    (page, index) => ({
      key: `interior-${index + 1}`,
      kind: "interior" as const,
      pageNumber: index + 1,
      showHeader: document.showHeader,
      showFooter: false,
      showPageNumbers: document.showPageNumbers,
      sectionHeader: page.sectionHeader,
      blocks: page.blocks,
    }),
  );

  return {
    cover: { key: "cover", status },
    interiors,
    totalNumberedPages: interiors.length,
    document,
    isEmptyReport,
  };
}

export function findComponentById(
  data: FullCutFillReportData,
  componentId: string,
): FullCutFillComponent | undefined {
  return data.components.find((component) => component.id === componentId);
}

export function findSectionById(
  data: FullCutFillReportData,
  sectionId: string,
): FullCutFillSection | undefined {
  return data.sections.find((section) => section.id === sectionId);
}
