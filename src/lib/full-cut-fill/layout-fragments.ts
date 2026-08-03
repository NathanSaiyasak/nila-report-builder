/**
 * Pure fragment expansion for Full Cut & Fill measured pagination (Checkpoint 2H).
 *
 * Structural regions come from `buildFullCutFillPagePlan` and stay authoritative.
 * This layer only expands each region's blocks into measurable fragments:
 * - every non-narrative component stays atomic
 * - narrative bodies may split at blank-line paragraph boundaries
 * - a single oversized unit may fall back to non-empty single-newline lines
 *
 * No DOM access, no mutation, no persistence.
 */

import type {
  FullCutFillInteriorPagePlan,
  FullCutFillPageBlock,
  FullCutFillPagePlan,
  PageSectionMode,
} from "./page-plan";
import type { FullCutFillComponent, FullCutFillReportData } from "./types";

export type FullCutFillLayoutFragment =
  | {
      kind: "section_intro";
      key: string;
      sectionId: string;
      sectionNumberLabel: string;
      sectionTitle: string;
      keepWithNext: boolean;
      mode: PageSectionMode;
      emptyBody: boolean;
      subtitle: string;
      intro: string;
    }
  | {
      kind: "component";
      key: string;
      sectionId: string;
      sectionNumberLabel: string;
      sectionTitle: string;
      keepWithNext: boolean;
      componentId: string;
    }
  | {
      kind: "narrative_paragraph";
      key: string;
      sectionId: string;
      sectionNumberLabel: string;
      sectionTitle: string;
      keepWithNext: boolean;
      componentId: string;
      paragraphIndex: number;
      /** Non-null only for the single-newline fallback split. */
      lineIndex: number | null;
      text: string;
    };

export interface FullCutFillRegionFragments {
  structuralPageKey: string;
  fragments: FullCutFillLayoutFragment[];
}

/**
 * Paragraph boundary: one or more blank lines (optionally containing spaces/tabs).
 * Repeated blank lines collapse into a single boundary.
 */
const PARAGRAPH_BOUNDARY = /\n[ \t]*(?:\n[ \t]*)+/;

/** Trim edge newlines and trailing whitespace only; leading indentation is kept. */
function trimFragmentEdges(value: string): string {
  return value.replace(/^[\r\n]+/, "").replace(/\s+$/, "");
}

/**
 * Split a narrative body at blank-line paragraph boundaries.
 * Whitespace-only units are dropped. A body with no meaningful unit yields the
 * original body so rendering keeps the accepted 2F behaviour.
 */
export function splitNarrativeParagraphs(body: string): string[] {
  const units = body
    .split(PARAGRAPH_BOUNDARY)
    .map(trimFragmentEdges)
    .filter((unit) => unit.trim().length > 0);
  return units.length > 0 ? units : [body];
}

/** Fallback split: non-empty single-newline lines within one paragraph unit. */
export function splitParagraphLines(text: string): string[] {
  const lines = text
    .split("\n")
    .map((line) => line.replace(/\s+$/, ""))
    .filter((line) => line.trim().length > 0);
  return lines.length > 0 ? lines : [text];
}

function sectionMetaFromBlock(
  block: Extract<FullCutFillPageBlock, { kind: "section_intro" }>,
): { numberLabel: string; title: string } {
  return { numberLabel: block.numberLabel, title: block.title };
}

function findComponent(
  data: FullCutFillReportData,
  componentId: string,
): FullCutFillComponent | undefined {
  return data.components.find((component) => component.id === componentId);
}

function sectionMetaFromData(
  data: FullCutFillReportData,
  sectionId: string,
): { numberLabel: string; title: string } {
  const section = data.sections.find((entry) => entry.id === sectionId);
  return {
    numberLabel: section?.numberLabel ?? "",
    title: section?.title.trim() || "Untitled section",
  };
}

function expandBlock(
  data: FullCutFillReportData,
  block: FullCutFillPageBlock,
): FullCutFillLayoutFragment[] {
  if (block.kind === "section_intro") {
    const meta = sectionMetaFromBlock(block);
    return [
      {
        kind: "section_intro",
        key: block.key,
        sectionId: block.sectionId,
        sectionNumberLabel: meta.numberLabel,
        sectionTitle: meta.title,
        keepWithNext: block.mode === "opening" && !block.emptyBody,
        mode: block.mode,
        emptyBody: block.emptyBody,
        subtitle: block.subtitle,
        intro: block.intro,
      },
    ];
  }

  const component = findComponent(data, block.componentId);
  // Page breaks are structural boundaries and never become fragments.
  if (!component || component.type === "page_break") return [];

  const meta = sectionMetaFromData(data, block.sectionId);
  const shared = {
    sectionId: block.sectionId,
    sectionNumberLabel: meta.numberLabel,
    sectionTitle: meta.title,
  };

  if (component.type === "narrative") {
    const paragraphs = splitNarrativeParagraphs(component.content.body);
    if (paragraphs.length > 1) {
      return paragraphs.map((text, paragraphIndex) => ({
        kind: "narrative_paragraph" as const,
        key: `narrative-${component.id}-p${paragraphIndex}`,
        ...shared,
        keepWithNext: false,
        componentId: component.id,
        paragraphIndex,
        lineIndex: null,
        text,
      }));
    }
  }

  return [
    {
      kind: "component",
      key: block.key,
      ...shared,
      keepWithNext: component.type === "heading",
      componentId: component.id,
    },
  ];
}

export function expandFullCutFillRegionFragments(
  data: FullCutFillReportData,
  plan: FullCutFillPagePlan,
): FullCutFillRegionFragments[] {
  return plan.interiors.map((region: FullCutFillInteriorPagePlan) => ({
    structuralPageKey: region.key,
    fragments: region.blocks.flatMap((block) => expandBlock(data, block)),
  }));
}

function heightOf(
  heights: ReadonlyMap<string, number>,
  key: string,
): number | undefined {
  return heights.get(key);
}

/**
 * Second and final expansion pass: split an oversized narrative unit into
 * non-empty single-newline lines. Applied at most once per report; when no
 * refinement applies the input regions are returned unchanged.
 */
export function refineOversizedNarrativeFragments(
  data: FullCutFillReportData,
  regions: FullCutFillRegionFragments[],
  heights: ReadonlyMap<string, number>,
  capacity: number,
  tolerance = 1,
): { regions: FullCutFillRegionFragments[]; changed: boolean } {
  let changed = false;

  const refined = regions.map((region) => ({
    structuralPageKey: region.structuralPageKey,
    fragments: region.fragments.flatMap((
      fragment,
    ): FullCutFillLayoutFragment[] => {
      if (fragment.kind === "section_intro") return [fragment];

      const measured = heightOf(heights, fragment.key);
      if (measured === undefined || measured <= capacity + tolerance) {
        return [fragment];
      }

      const component = findComponent(data, fragment.componentId);
      if (!component || component.type !== "narrative") return [fragment];

      if (fragment.kind === "component") {
        // Single-unit narrative: paragraphs first, then lines.
        const paragraphs = splitNarrativeParagraphs(component.content.body);
        const units =
          paragraphs.length > 1
            ? paragraphs
            : splitParagraphLines(paragraphs[0] ?? component.content.body);
        if (units.length < 2) return [fragment];
        changed = true;
        return units.map((text, index) => ({
          kind: "narrative_paragraph" as const,
          key:
            paragraphs.length > 1
              ? `narrative-${component.id}-p${index}`
              : `narrative-${component.id}-p0-l${index}`,
          sectionId: fragment.sectionId,
          sectionNumberLabel: fragment.sectionNumberLabel,
          sectionTitle: fragment.sectionTitle,
          keepWithNext: false,
          componentId: component.id,
          paragraphIndex: paragraphs.length > 1 ? index : 0,
          lineIndex: paragraphs.length > 1 ? null : index,
          text,
        }));
      }

      const lines = splitParagraphLines(fragment.text);
      if (lines.length < 2) return [fragment];
      changed = true;
      return lines.map((text, lineIndex) => ({
        ...fragment,
        key: `${fragment.key}-l${lineIndex}`,
        lineIndex,
        text,
      }));
    }),
  }));

  return { regions: changed ? refined : regions, changed };
}

/** Flatten fragments for measurement, preserving canonical order. */
export function flattenRegionFragments(
  regions: FullCutFillRegionFragments[],
): FullCutFillLayoutFragment[] {
  return regions.flatMap((region) => region.fragments);
}
