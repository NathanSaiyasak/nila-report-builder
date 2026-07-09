import type { ReportData } from "./report-data";
import { getMainEarthworkFromRows } from "./report-data";
import { safeNumber } from "./formatters";

export interface ReportCalculations {
  earthworkPercentOfTotal: number;
  mainEarthworkPercentOfEarthwork: number;
  mainEarthworkName: string;
  mainEarthworkValue: number;
  riskSavingValue: number;
  riskCostRatio: number;
  nilaTotalCost: number;
  competitor1TotalCost: number;
  competitor2TotalCost: number;
  competitor1Difference: number;
  competitor1DifferencePercent: number;
  competitor2Difference: number;
  competitor2DifferencePercent: number;
}

function safeDivide(numerator: number, denominator: number): number {
  const safeNum = safeNumber(numerator);
  const safeDen = safeNumber(denominator);
  if (safeDen === 0) return 0;
  const result = safeNum / safeDen;
  return Number.isFinite(result) ? result : 0;
}

export function calculateReportMetrics(data: ReportData): ReportCalculations {
  const totalProjectValue = safeNumber(data.totalProjectValue);
  const earthworkValue = safeNumber(data.earthworkValue);
  const mainEarthwork = getMainEarthworkFromRows(data.earthworkRows);
  const mainEarthworkValue = mainEarthwork.value;
  const mainEarthworkName = mainEarthwork.name;
  const totalDistanceKm = safeNumber(data.totalDistanceKm);
  const nilaPricePerKm = safeNumber(data.nilaPricePerKm);
  const competitor1PricePerKm = safeNumber(data.competitor1PricePerKm);
  const competitor2PricePerKm = safeNumber(data.competitor2PricePerKm);

  const earthworkPercentOfTotal =
    safeDivide(earthworkValue, totalProjectValue) * 100;

  const mainEarthworkPercentOfEarthwork =
    safeDivide(mainEarthworkValue, earthworkValue) * 100;

  const riskSavingValue = mainEarthworkValue * 0.1;

  const nilaTotalCost = nilaPricePerKm * totalDistanceKm;

  const riskCostRatio = safeDivide(riskSavingValue, nilaTotalCost);

  const competitor1Difference = competitor1PricePerKm - nilaPricePerKm;
  const competitor1DifferencePercent =
    safeDivide(competitor1Difference, nilaPricePerKm) * 100;

  const competitor2Difference = competitor2PricePerKm - nilaPricePerKm;
  const competitor2DifferencePercent =
    safeDivide(competitor2Difference, nilaPricePerKm) * 100;

  return {
    earthworkPercentOfTotal,
    mainEarthworkPercentOfEarthwork,
    mainEarthworkName,
    mainEarthworkValue,
    riskSavingValue,
    riskCostRatio,
    nilaTotalCost,
    competitor1TotalCost: competitor1PricePerKm * totalDistanceKm,
    competitor2TotalCost: competitor2PricePerKm * totalDistanceKm,
    competitor1Difference,
    competitor1DifferencePercent,
    competitor2Difference,
    competitor2DifferencePercent,
  };
}
