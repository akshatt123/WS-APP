export type Gender = "male" | "female";
export type Fit = "fitted" | "normal" | "loose";
export type Build = "flat" | "medium" | "building";
export type Chest = "narrow" | "medium" | "wide";

export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export type Size = (typeof SIZES)[number];

export interface SizeInput {
  gender: Gender;
  height: number; // cm
  weight: number; // kg
  fit: Fit;
  abdomen?: Build;
  chest?: Chest;
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

// Heuristic size recommendation from body metrics + preferences.
export function predictSize(input: SizeInput): { size: Size; fitScore: number; alt?: Size } {
  const { height, weight, fit, abdomen, chest } = input;
  const h = height / 100;
  const bmi = weight / (h * h || 1);

  // Base size band from BMI.
  let idx = 2;
  if (bmi < 17) idx = 0;
  else if (bmi < 18.7) idx = 1;
  else if (bmi < 21.5) idx = 2;
  else if (bmi < 24.5) idx = 3;
  else if (bmi < 28) idx = 4;
  else idx = 5;

  // Adjustments.
  if (height >= 186) idx += 1;
  if (fit === "loose") idx += 1;
  else if (fit === "fitted") idx -= 1;
  if (abdomen === "building") idx += 1;
  if (chest === "wide") idx += 1;
  else if (chest === "narrow") idx -= 1;

  idx = clamp(Math.round(idx), 0, SIZES.length - 1);

  // Confidence: higher when inputs are decisive and BMI sits mid-band.
  let score = 88;
  if (abdomen) score += 3;
  if (chest) score += 3;
  const bmiFrac = Math.abs((bmi % 3) - 1.5) / 1.5; // 0 = centred, 1 = edge
  score -= Math.round(bmiFrac * 10);
  const fitScore = clamp(score, 70, 98);

  const alt = idx < SIZES.length - 1 ? SIZES[idx + 1] : SIZES[idx - 1];
  return { size: SIZES[idx], fitScore, alt };
}

// Size chart shown on every product. Values stored in inches; cm is derived
// (inches × 2.54) so the in/cm toggle stays consistent.
export interface SizeChartT {
  measures: string[];
  rows: { size: string; brand: string; in: number[] }[];
}

export const SIZE_CHART: SizeChartT = {
  measures: ["Shoulder", "Chest", "Length"],
  rows: [
    { size: "XS", brand: "XS", in: [16, 36, 27] },
    { size: "S", brand: "S", in: [17, 38, 28] },
    { size: "M", brand: "M", in: [18, 40, 28.5] },
    { size: "L", brand: "L", in: [19, 42, 29] },
    { size: "XL", brand: "XL", in: [20, 44, 30] },
    { size: "XXL", brand: "XXL", in: [21, 46, 30.5] },
  ],
};

export const toCm = (inches: number) => Math.round(inches * 2.54 * 100) / 100;

// category is accepted for future per-category charts; currently one chart.
export const getSizeChart = (_category?: string): SizeChartT => SIZE_CHART;
