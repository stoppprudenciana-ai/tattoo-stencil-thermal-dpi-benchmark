/**
 * MIT Open-Source 203 DPI vs 300 DPI Thermal Tattoo Stencil Line-Gap & Wax-Density Calculator
 */
export function computeThermalPrintMetrics({ widthCm, dpi = 300 }) {
  const dotsPerMm = dpi / 25.4;
  const minSafeGapMm = dpi >= 300 ? 0.42 : 0.65;
  const maxSolidBlackCavityMm = 4.0;
  const widthPx = Math.round((widthCm * 10) * dotsPerMm);
  return { widthCm, dpi, dotsPerMm: Number(dotsPerMm.toFixed(2)), widthPx, minSafeGapMm, maxSolidBlackCavityMm };
}
