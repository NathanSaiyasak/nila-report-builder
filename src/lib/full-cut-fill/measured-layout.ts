/**
 * Pure measured packer for Full Cut & Fill automatic pagination (Checkpoint 2H).
 *
 * Consumes structural regions (from `buildFullCutFillPagePlan`), expanded
 * fragments, and a height map produced by offscreen A4-width measurement.
 * Contains no DOM access, no React, and no viewport awareness.
 *
 * Region isolation: fragments never cross a structural (forced) boundary.
 * Every structural region emits at least one measured page.
 */

import type { FullCutFillLayoutFragment, FullCutFillRegionFragments } from "./layout-fragments";
import type {
  FullCutFillCoverPlan,
  FullCutFillPagePlan,
  PageSectionMode,
} from "./page-plan";

export interface FullCutFillMeasuredSectionHeader {
  sectionId: string;
  numberLabel: string;
  title: string;
  mode: PageSectionMode;
}

export interface FullCutFillMeasuredPage {
  key: string;
  structuralPageKey: string;
  /** 0-based page index inside its structural region. */
  indexInRegion: number;
  pageNumber: number;
  showHeader: boolean;
  showFooter: boolean;
  showPageNumbers: boolean;
  sectionHeader: FullCutFillMeasuredSectionHeader | null;
  fragments: FullCutFillLayoutFragment[];
  oversizedFragmentKeys: string[];
}

export interface FullCutFillMeasuredLayout {
  cover: FullCutFillCoverPlan;
  pages: FullCutFillMeasuredPage[];
  totalNumberedPages: number;
}

export interface PackFullCutFillLayoutOptions {
  /** Available `[data-a4-content]` height in CSS pixels. */
  capacity: number;
  /** Rendered vertical gap between adjacent fragments, in CSS pixels. */
  gap: number;
  /** Overflow tolerance in CSS pixels. Defaults to one pixel. */
  tolerance?: number;
}

export class FullCutFillMeasurementError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FullCutFillMeasurementError";
  }
}

type WorkingPage = {
  fragments: FullCutFillLayoutFragment[];
  height: number;
  oversizedFragmentKeys: string[];
};

function emptyWorkingPage(): WorkingPage {
  return { fragments: [], height: 0, oversizedFragmentKeys: [] };
}

function readHeight(
  heights: ReadonlyMap<string, number>,
  fragment: FullCutFillLayoutFragment,
): number {
  const value = heights.get(fragment.key);
  if (value === undefined || !Number.isFinite(value)) {
    throw new FullCutFillMeasurementError(
      `Missing measured height for fragment "${fragment.key}".`,
    );
  }
  return value;
}

/**
 * Pack one structural region into measured pages.
 *
 * Termination: each iteration either consumes one fragment or finalizes a
 * non-empty page, so the loop is bounded by fragment count. A hard work bound
 * additionally converts any unexpected state into a deterministic failure.
 */
function packRegion(
  fragments: FullCutFillLayoutFragment[],
  heights: ReadonlyMap<string, number>,
  capacity: number,
  gap: number,
  tolerance: number,
): WorkingPage[] {
  const pages: WorkingPage[] = [];
  let current = emptyWorkingPage();
  let index = 0;
  let work = 0;
  const maxWork = fragments.length * 4 + 8;

  while (index < fragments.length) {
    work += 1;
    if (work > maxWork) {
      throw new FullCutFillMeasurementError(
        "Pagination did not converge within its work bound.",
      );
    }

    const fragment = fragments[index];
    const height = readHeight(heights, fragment);

    if (height > capacity + tolerance) {
      // Oversized atomic fragment: finalize pending content, then place alone.
      if (current.fragments.length > 0) {
        pages.push(current);
        current = emptyWorkingPage();
        continue;
      }
      pages.push({
        fragments: [fragment],
        height,
        oversizedFragmentKeys: [fragment.key],
      });
      index += 1;
      continue;
    }

    const leadingGap = current.fragments.length > 0 ? gap : 0;
    const needed = current.height + leadingGap + height;

    if (needed > capacity + tolerance) {
      // Non-empty by construction, because `height <= capacity + tolerance`.
      pages.push(current);
      current = emptyWorkingPage();
      continue;
    }

    const follower = fragments[index + 1];
    if (fragment.keepWithNext && follower && current.fragments.length > 0) {
      const followerHeight = readHeight(heights, follower);
      const pairFitsHere = needed + gap + followerHeight <= capacity + tolerance;
      const pairFitsOnEmptyPage =
        height + gap + followerHeight <= capacity + tolerance;
      if (!pairFitsHere && pairFitsOnEmptyPage) {
        // Move the keeper and its follower to the next page together.
        pages.push(current);
        current = emptyWorkingPage();
        continue;
      }
    }

    current.fragments.push(fragment);
    current.height = needed;
    index += 1;
  }

  if (current.fragments.length > 0 || pages.length === 0) {
    pages.push(current);
  }

  return pages;
}

/**
 * Build the derived measured layout. Page numbers are assigned only after all
 * regions are packed. The cover is excluded from numbering.
 */
export function packFullCutFillMeasuredLayout(
  plan: FullCutFillPagePlan,
  regions: FullCutFillRegionFragments[],
  heights: ReadonlyMap<string, number>,
  options: PackFullCutFillLayoutOptions,
): FullCutFillMeasuredLayout {
  const tolerance = options.tolerance ?? 1;
  const { capacity, gap } = options;
  if (!Number.isFinite(capacity) || capacity <= 0) {
    throw new FullCutFillMeasurementError(
      `Invalid measured page capacity: ${String(capacity)}.`,
    );
  }

  const fragmentsByRegion = new Map<string, FullCutFillLayoutFragment[]>();
  for (const region of regions) {
    fragmentsByRegion.set(region.structuralPageKey, region.fragments);
  }

  const pages: FullCutFillMeasuredPage[] = [];
  const openedSections = new Set<string>();
  let pageNumber = 0;

  for (const region of plan.interiors) {
    const regionFragments = fragmentsByRegion.get(region.key) ?? [];
    const packed = packRegion(
      regionFragments,
      heights,
      capacity,
      gap,
      tolerance,
    );

    packed.forEach((workingPage, indexInRegion) => {
      pageNumber += 1;
      const first = workingPage.fragments[0];
      let sectionHeader: FullCutFillMeasuredSectionHeader | null = null;

      if (first) {
        const openingIntro =
          first.kind === "section_intro" && first.mode === "opening";
        const mode: PageSectionMode =
          openingIntro || !openedSections.has(first.sectionId)
            ? "opening"
            : "continuation";
        sectionHeader = {
          sectionId: first.sectionId,
          numberLabel: first.sectionNumberLabel,
          title: first.sectionTitle,
          mode,
        };
      }

      for (const fragment of workingPage.fragments) {
        openedSections.add(fragment.sectionId);
      }

      pages.push({
        key: `${region.key}::p${indexInRegion + 1}`,
        structuralPageKey: region.key,
        indexInRegion,
        pageNumber,
        showHeader: region.showHeader,
        showFooter: region.showFooter,
        showPageNumbers: region.showPageNumbers,
        sectionHeader,
        fragments: workingPage.fragments,
        oversizedFragmentKeys: workingPage.oversizedFragmentKeys,
      });
    });
  }

  return {
    cover: plan.cover,
    pages,
    totalNumberedPages: pages.length,
  };
}
