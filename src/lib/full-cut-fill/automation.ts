import { formatOptionalNumber } from "./format";
import {
  calculationMethodologyContent,
  detectCalculationMethodologyVariant,
} from "./calculation-methodology";
import { deriveStationSeriesCalculations } from "./station-calculations";
import { createFullCutFillTemplateData } from "./defaults";
import type {
  FullCutFillComponent,
  FullCutFillReportData,
  FullCutFillVolumeMethodResult,
  StatCardItem,
} from "./types";

export interface FullCutFillAutomationSummary {
  linkedComponents: number;
  populatedComponents: number;
  calculatedStationRows: number;
}

export function createBlankFullCutFillCanvas(
  data: FullCutFillReportData,
): FullCutFillReportData {
  const template = createFullCutFillTemplateData(data);
  const sourceSections = data.sections.length > 0 ? data.sections : template.sections;
  return {
    ...data,
    document: {
      ...data.document,
      canvasInitialized: true,
      showHeader: true,
      showPageNumbers: true,
    },
    components: [],
    sections: sourceSections.map((section, order) => ({
      ...section,
      order,
      visible: section.visible !== false,
    })),
  };
}

export function createGeneratedFullCutFillReport(
  data: FullCutFillReportData,
): {
  data: FullCutFillReportData;
  summary: FullCutFillAutomationSummary;
} {
  const template = createFullCutFillTemplateData(data);
  const sections = template.sections.map((templateSection, order) => {
    const existing = data.sections.find(
      (section) => section.key === templateSection.key,
    );
    return {
      ...templateSection,
      numberLabel: existing?.numberLabel || templateSection.numberLabel,
      title: existing?.title || templateSection.title,
      subtitle: existing?.subtitle ?? templateSection.subtitle,
      intro: existing?.intro ?? templateSection.intro,
      accentColor: existing?.accentColor ?? templateSection.accentColor,
      visible: existing?.visible ?? templateSection.visible,
      order,
    };
  });

  return automateFullCutFillReport({
    ...template,
    facts: data.facts,
    document: {
      ...template.document,
      canvasInitialized: true,
      headerPrimaryText: data.document.headerPrimaryText,
      headerSecondaryText: data.document.headerSecondaryText,
    },
    sections,
  });
}

function hasMethodValues(method: FullCutFillVolumeMethodResult): boolean {
  return method.cutM3 !== null || method.fillM3 !== null || method.netM3 !== null;
}

function preferredMethod(data: FullCutFillReportData): FullCutFillVolumeMethodResult {
  return hasMethodValues(data.facts.volumes.surfaceToSurface)
    ? data.facts.volumes.surfaceToSurface
    : data.facts.volumes.averageEndArea;
}

function numberText(value: number | null): string {
  return value === null
    ? ""
    : formatOptionalNumber(Math.abs(value), { maximumFractionDigits: 2 });
}

function volumeCards(
  method: FullCutFillVolumeMethodResult,
  existing: StatCardItem[],
): StatCardItem[] {
  const ids = existing.map((card) => card.id);
  return [
    {
      id: ids[0] || "auto-cut",
      label: "Total cut volume",
      value: numberText(method.cutM3),
      unit: "m³",
      tag: "Cut",
      tone: "cut",
    },
    {
      id: ids[1] || "auto-fill",
      label: "Total fill volume",
      value: numberText(method.fillM3),
      unit: "m³",
      tag: "Fill",
      tone: "fill",
    },
    {
      id: ids[2] || "auto-net",
      label: "Net volume",
      value: numberText(method.netM3),
      unit: "m³",
      tag:
        method.netClassification === "cut"
          ? "Cut"
          : method.netClassification === "fill"
            ? "Fill"
            : method.netClassification === "balanced"
              ? "Balanced"
              : "",
      tone: "accent",
    },
  ];
}

function varianceText(
  comparison: number | null,
  baseline: number | null,
): string {
  if (comparison === null || baseline === null || baseline === 0) return "";
  return `${formatOptionalNumber(((comparison - baseline) / Math.abs(baseline)) * 100, {
    maximumFractionDigits: 2,
  })}%`;
}

function differenceText(
  comparison: number | null,
  baseline: number | null,
): string {
  if (comparison === null || baseline === null) return "";
  return formatOptionalNumber(comparison - baseline, {
    maximumFractionDigits: 2,
  });
}

function methodComparisonRows(data: FullCutFillReportData): string[][] {
  const average = data.facts.volumes.averageEndArea;
  const surface = data.facts.volumes.surfaceToSurface;
  return [
    [
      "Cut",
      numberText(average.cutM3),
      numberText(surface.cutM3),
      differenceText(surface.cutM3, average.cutM3),
      varianceText(surface.cutM3, average.cutM3),
    ],
    [
      "Fill",
      numberText(average.fillM3),
      numberText(surface.fillM3),
      differenceText(surface.fillM3, average.fillM3),
      varianceText(surface.fillM3, average.fillM3),
    ],
    [
      "Net",
      `${numberText(average.netM3)}${average.netClassification !== "unspecified" ? ` ${average.netClassification}` : ""}`.trim(),
      `${numberText(surface.netM3)}${surface.netClassification !== "unspecified" ? ` ${surface.netClassification}` : ""}`.trim(),
      differenceText(surface.netM3, average.netM3),
      varianceText(surface.netM3, average.netM3),
    ],
  ];
}

function deriveStationCalculations(data: FullCutFillReportData): {
  data: FullCutFillReportData;
  calculatedRows: number;
} {
  let calculatedRows = 0;
  let projectCut = 0;
  let projectFill = 0;
  let hasProjectTotals = false;

  const surveySegments = data.facts.surveySegments.map((segment) => {
    const stationResult = deriveStationSeriesCalculations(segment.stationSeries);
    const stationSeries = stationResult.points;
    calculatedRows += stationResult.calculatedRows;

    const last = stationSeries.at(-1);
    if (last && last.cumCutM3 !== null && last.cumFillM3 !== null) {
      projectCut += last.cumCutM3;
      projectFill += last.cumFillM3;
      hasProjectTotals = true;
    }
    return { ...segment, stationSeries };
  });

  if (!hasProjectTotals) {
    return {
      data: {
        ...data,
        facts: { ...data.facts, surveySegments },
      },
      calculatedRows,
    };
  }

  const signedNet = projectCut - projectFill;
  const result: FullCutFillVolumeMethodResult = {
    cutM3: projectCut,
    fillM3: projectFill,
    netM3: Math.abs(signedNet),
    netClassification:
      signedNet > 0 ? "cut" : signedNet < 0 ? "fill" : "balanced",
  };
  const nextVolumes = { ...data.facts.volumes };
  if (
    data.facts.stationCalculationMethod === "average_end_area" ||
    data.facts.stationCalculationMethod === "both"
  ) {
    nextVolumes.averageEndArea = result;
  }
  if (
    data.facts.stationCalculationMethod === "surface_to_surface" ||
    data.facts.stationCalculationMethod === "both"
  ) {
    nextVolumes.surfaceToSurface = result;
  }

  return {
    data: {
      ...data,
      facts: {
        ...data.facts,
        surveySegments,
        volumes: nextVolumes,
      },
    },
    calculatedRows,
  };
}

function deriveBoqComparison(data: FullCutFillReportData): FullCutFillReportData {
  const method =
    data.facts.stationCalculationMethod === "surface_to_surface"
      ? data.facts.volumes.surfaceToSurface
      : data.facts.volumes.averageEndArea;
  const cutLidar = data.facts.boqComparison.cut.lidarCutM3 ?? method.cutM3;
  const fillLidar = data.facts.boqComparison.fill.lidarFillM3 ?? method.fillM3;
  const cutBoq = data.facts.boqComparison.cut.boqCutM3;
  const fillBoq = data.facts.boqComparison.fill.boqFillM3;

  return {
    ...data,
    facts: {
      ...data.facts,
      boqComparison: {
        cut: {
          ...data.facts.boqComparison.cut,
          lidarCutM3: cutLidar,
          differenceM3:
            cutLidar !== null && cutBoq !== null ? cutLidar - cutBoq : null,
        },
        fill: {
          ...data.facts.boqComparison.fill,
          lidarFillM3: fillLidar,
          differenceM3:
            fillLidar !== null && fillBoq !== null ? fillLidar - fillBoq : null,
        },
      },
    },
  };
}

function resolveSegmentPlaceholder(
  segmentId: string,
  data: FullCutFillReportData,
): string {
  const match = segmentId.match(/^__segment_(\d+)__$/);
  if (!match) return segmentId;
  const index = Number(match[1]);
  return data.facts.surveySegments[index]?.id ?? data.facts.surveySegments[0]?.id ?? "";
}

export function deriveFullCutFillComputedFacts(
  data: FullCutFillReportData,
): FullCutFillReportData {
  return deriveBoqComparison(deriveStationCalculations(data).data);
}

/**
 * Stage 1 → Stage 2 population that does not invent engineering values.
 * It links segment-driven components and copies supplied fact values into
 * editable KPI/table components. Engineering derivations remain separate.
 */
export function automateFullCutFillReport(
  data: FullCutFillReportData,
): {
  data: FullCutFillReportData;
  summary: FullCutFillAutomationSummary;
} {
  const stationResult = deriveStationCalculations(data);
  const calculatedData = deriveBoqComparison(stationResult.data);
  const method = preferredMethod(calculatedData);
  let linkedComponents = 0;
  let populatedComponents = 0;

  const components = calculatedData.components.map((component): FullCutFillComponent => {
    if (
      component.type === "station_table" ||
      component.type === "interval_volume_chart" ||
      component.type === "segmented_timeline" ||
      component.type === "interval_classification_table" ||
      component.type === "haul_plan_table" ||
      component.type === "mass_balance_summary"
    ) {
      const resolvedSegmentId = resolveSegmentPlaceholder(
        component.content.segmentId,
        calculatedData,
      );
      if (resolvedSegmentId !== component.content.segmentId) linkedComponents += 1;
      return {
        ...component,
        content: { ...component.content, segmentId: resolvedSegmentId },
      } as FullCutFillComponent;
    }

    if (
      component.type === "stat_card_group" &&
      (!component.factBinding || component.factBinding.presetId === "kpi.manual")
    ) {
      populatedComponents += 1;
      return {
        ...component,
        content: {
          ...component.content,
          cards: volumeCards(method, component.content.cards),
        },
      };
    }

    if (component.type === "data_table" && component.content.style === "method_comparison") {
      populatedComponents += 1;
      return {
        ...component,
        content: {
          title: component.content.title,
          columns: [
            "Earthwork",
            "Average End Area (m³)",
            "Surface to Surface (m³)",
          ],
          rows: methodComparisonRows(calculatedData),
          totalsRow: [],
          showTotals: false,
          sortable: true,
          style: component.content.style,
        },
      };
    }

    if (component.type === "data_table") {
      const methodologyVariant = detectCalculationMethodologyVariant(
        component.content,
      );
      if (methodologyVariant) {
        populatedComponents += 1;
        return {
          ...component,
          content: calculationMethodologyContent(
            calculatedData.facts,
            methodologyVariant,
            component.content,
          ),
        };
      }
    }

    return component;
  });

  return {
    data: { ...calculatedData, components },
    summary: {
      linkedComponents,
      populatedComponents,
      calculatedStationRows: stationResult.calculatedRows,
    },
  };
}
