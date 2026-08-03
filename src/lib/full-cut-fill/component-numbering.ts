import type { FullCutFillComponent } from "./types";

/**
 * Resolves display numbers without persisting generated labels into report
 * data. Heading components begin a new callout sequence; authored labels win.
 */
export function resolveCalloutNumbers(
  components: readonly FullCutFillComponent[],
): Map<string, string> {
  const numbers = new Map<string, string>();
  let sequence = 0;
  let sectionId: string | null = null;

  for (const component of components) {
    if (component.sectionId !== sectionId) {
      sectionId = component.sectionId;
      sequence = 0;
    }
    if (component.type === "heading") {
      sequence = 0;
      continue;
    }
    if (
      component.type !== "finding" &&
      component.type !== "recommendation"
    ) {
      continue;
    }
    sequence += 1;
    const authored = component.content.numberLabel?.trim();
    const label = authored || String(sequence);
    numbers.set(
      component.id,
      /^\d+$/.test(label) ? String(Number(label)) : label,
    );
  }

  return numbers;
}
