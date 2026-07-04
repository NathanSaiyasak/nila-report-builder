import type { ReportData } from "./report-data";

export interface ReportCalculations {
  earthworkPercentOfTotal: number;
  mainEarthworkPercentOfEarthwork: number;
  riskSavingValue: number;
  riskCostRatio: number;
  nilaTotalCost: number;
  competitor1Difference: number;
  competitor1DifferencePercent: number;
  competitor2Difference: number;
  competitor2DifferencePercent: number;
}

function safeDivide(numerator: number, denominator: number): number {
  if (!denominator || !Number.isFinite(denominator)) return 0;
  return numerator / denominator;
}

export function calculateReportMetrics(data: ReportData): ReportCalculations {
  const earthworkPercentOfTotal =
    safeDivide(data.earthworkValue, data.totalProjectValue) * 100;

  const mainEarthworkPercentOfEarthwork =
    safeDivide(data.mainEarthworkValue, data.earthworkValue) * 100;

  const riskSavingValue = data.mainEarthworkValue * 0.1;

  const nilaTotalCost = data.nilaPricePerKm * data.totalDistanceKm;

  const riskCostRatio = safeDivide(riskSavingValue, nilaTotalCost);

  const competitor1Difference = data.competitor1PricePerKm - data.nilaPricePerKm;
  const competitor1DifferencePercent = safeDivide(
    competitor1Difference,
    data.nilaPricePerKm,
  ) * 100;

  const competitor2Difference = data.competitor2PricePerKm - data.nilaPricePerKm;
  const competitor2DifferencePercent = safeDivide(
    competitor2Difference,
    data.nilaPricePerKm,
  ) * 100;

  return {
    earthworkPercentOfTotal,
    mainEarthworkPercentOfEarthwork,
    riskSavingValue,
    riskCostRatio,
    nilaTotalCost,
    competitor1Difference,
    competitor1DifferencePercent,
    competitor2Difference,
    competitor2DifferencePercent,
  };
}
