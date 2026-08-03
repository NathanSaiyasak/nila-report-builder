import type { CSSProperties } from "react";
import type { FullCutFillSection } from "./types";

export const FULL_CUT_FILL_SECTION_ACCENTS = [
  "#00813C",
  "#374F8D",
  "#845F2F",
  "#197383",
  "#332378",
  "#3E8696",
  "#5B4DA8",
] as const;

export function resolveSectionAccent(
  section: Pick<FullCutFillSection, "numberLabel" | "order">,
): string {
  const parsedNumber = Number.parseInt(section.numberLabel.trim(), 10);
  const index = Number.isFinite(parsedNumber)
    ? Math.max(0, parsedNumber - 1)
    : Math.max(0, section.order);
  return (
    FULL_CUT_FILL_SECTION_ACCENTS[
      index % FULL_CUT_FILL_SECTION_ACCENTS.length
    ] ?? FULL_CUT_FILL_SECTION_ACCENTS[0]
  );
}

export function sectionThemeStyle(
  section: Pick<FullCutFillSection, "numberLabel" | "order">,
): CSSProperties {
  return {
    "--fcf-accent": resolveSectionAccent(section),
  } as CSSProperties;
}
