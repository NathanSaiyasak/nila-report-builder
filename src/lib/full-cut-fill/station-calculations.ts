import type { FullCutFillStationPoint } from "./types";

export interface StationSeriesCalculationResult {
  points: FullCutFillStationPoint[];
  calculatedRows: number;
}

function roundVolume(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Fills derived station values without overwriting imported/manual cumulative
 * values. Interval values remain the source input; cumulative and net values
 * are generated when missing.
 */
export function deriveStationSeriesCalculations(
  points: FullCutFillStationPoint[],
): StationSeriesCalculationResult {
  let runningCut = 0;
  let runningFill = 0;
  let cutChainKnown = true;
  let fillChainKnown = true;
  let calculatedRows = 0;

  const nextPoints = points.map((point) => {
    let cumCutM3 = point.cumCutM3;
    let cumFillM3 = point.cumFillM3;
    let intervalVolumeM3 = point.intervalVolumeM3;
    let cumNetM3 = point.cumNetM3;

    if (point.intervalCutM3 !== null && cutChainKnown) {
      runningCut = roundVolume(runningCut + point.intervalCutM3);
      cumCutM3 = cumCutM3 ?? runningCut;
    } else if (cumCutM3 !== null) {
      runningCut = cumCutM3;
    } else {
      cutChainKnown = false;
    }

    if (point.intervalFillM3 !== null && fillChainKnown) {
      runningFill = roundVolume(runningFill + point.intervalFillM3);
      cumFillM3 = cumFillM3 ?? runningFill;
    } else if (cumFillM3 !== null) {
      runningFill = cumFillM3;
    } else {
      fillChainKnown = false;
    }

    if (point.intervalCutM3 !== null && point.intervalFillM3 !== null) {
      intervalVolumeM3 =
        intervalVolumeM3 ??
        roundVolume(point.intervalCutM3 - point.intervalFillM3);
    }

    if (cumCutM3 !== null && cumFillM3 !== null) {
      cumNetM3 = cumNetM3 ?? roundVolume(cumCutM3 - cumFillM3);
    }

    const nextPoint = {
      ...point,
      cumCutM3,
      cumFillM3,
      intervalVolumeM3,
      cumNetM3,
    };

    if (
      nextPoint.cumCutM3 !== point.cumCutM3 ||
      nextPoint.cumFillM3 !== point.cumFillM3 ||
      nextPoint.intervalVolumeM3 !== point.intervalVolumeM3 ||
      nextPoint.cumNetM3 !== point.cumNetM3
    ) {
      calculatedRows += 1;
    }

    return nextPoint;
  });

  return { points: nextPoints, calculatedRows };
}
