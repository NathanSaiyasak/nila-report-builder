/**
 * Derives the top-N station-to-station intervals by cut or fill volume,
 * pooled across all survey segments. Each interval's volume is the
 * consecutive-station difference of cumCutM3 (or cumFillM3) within one
 * segment's stationSeries — verified against the reference report's §3.3
 * ranked lists, which match this exactly. Never crosses segment boundaries:
 * segments are surveyed as physically separate alignment ranges.
 */

import type {
  FullCutFillFacts,
  RankedIntervalMetric,
} from "./types";

export interface RankedInterval {
  segmentId: string;
  segmentLabel: string;
  fromStation: string;
  toStation: string;
  volumeM3: number;
}

export function computeRankedIntervals(
  facts: FullCutFillFacts,
  metric: RankedIntervalMetric,
  limit: number,
): RankedInterval[] {
  const intervals: RankedInterval[] = [];

  for (const segment of facts.surveySegments) {
    const points = segment.stationSeries;
    for (let i = 1; i < points.length; i += 1) {
      const prev = points[i - 1];
      const curr = points[i];
      const prevValue = metric === "cut" ? prev.cumCutM3 : prev.cumFillM3;
      const currValue = metric === "cut" ? curr.cumCutM3 : curr.cumFillM3;
      if (prevValue === null || currValue === null) continue;

      intervals.push({
        segmentId: segment.id,
        segmentLabel: segment.label,
        fromStation: prev.station,
        toStation: curr.station,
        volumeM3: currValue - prevValue,
      });
    }
  }

  return intervals
    .sort((a, b) => b.volumeM3 - a.volumeM3)
    .slice(0, Math.max(0, limit));
}
