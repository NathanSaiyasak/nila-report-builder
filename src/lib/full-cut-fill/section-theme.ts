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

const HEX_COLOR_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export function normalizeSectionAccentColor(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed || !HEX_COLOR_PATTERN.test(trimmed)) return null;
  return trimmed;
}

export function resolveSectionAccent(
  section: Pick<FullCutFillSection, "numberLabel" | "order" | "accentColor">,
): string {
  const authored = normalizeSectionAccentColor(section.accentColor);
  if (authored) return authored;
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
  section: Pick<FullCutFillSection, "numberLabel" | "order" | "accentColor">,
): CSSProperties {
  return {
    "--fcf-accent": resolveSectionAccent(section),
  } as CSSProperties;
}
