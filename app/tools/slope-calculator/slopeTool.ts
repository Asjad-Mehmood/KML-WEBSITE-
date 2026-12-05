import { fmt, parseNumber, slopeFromDegrees, slopeFromOneIn, slopeFromPercent, slopeFromRiseRun, type Slope } from "@/lib/geo/toolMath";

export type SlopeFormat = "p" | "g" | "n";

export type Measurement = { slope: Slope; rise: number; run: number; length: number };

export function parseSlopeNumber(input: string): number | null {
  return parseNumber(input.replaceAll("−", "-"));
}

export function measuredSlope(rise: number, run: number): Measurement | null {
  if (!Number.isFinite(rise) || !Number.isFinite(run) || run <= 0) return null;
  const slope = slopeFromRiseRun(rise, run);
  const length = Math.hypot(rise, run);
  if (!Number.isFinite(length) || !Number.isFinite(slope.percent) || (rise !== 0 && slope.percent === 0)) return null;
  return { slope, rise, run, length };
}

export function convertSlope(format: SlopeFormat, input: string): { slope: Slope | null; error?: string } {
  if (!input.trim()) return { slope: null };
  const value = parseSlopeNumber(input);
  if (value === null) return { slope: null, error: "Enter a number." };
  if (format === "g" && Math.abs(value) >= 90) return { slope: null, error: "Enter an angle between −90° and 90°, not including either endpoint." };
  if (format === "n" && value === 0) return { slope: null, error: "The run in a 1 in N ratio cannot be zero." };

  const slope = format === "g" ? slopeFromDegrees(value) : format === "n" ? slopeFromOneIn(value) : slopeFromPercent(value);
  if (!Number.isFinite(slope.percent) || (value !== 0 && slope.percent === 0)) {
    return { slope: null, error: "This value is outside the calculator’s numerical range." };
  }
  return { slope };
}

export function displaySlopeNumber(value: number, digits = 3): string {
  if (value === 0) return "0";
  const magnitude = Math.abs(value);
  return Number.isFinite(value) && (magnitude >= 1e9 || magnitude < 10 ** -digits)
    ? value.toExponential(2)
    : fmt(value, digits);
}
