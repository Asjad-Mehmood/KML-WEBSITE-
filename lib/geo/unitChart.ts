import { convertUnit, type Unit } from "@/lib/geo/toolMath";

// The conversion charts under the unit converters: worked out from the converter's own factors,
// so the chart and the converter always agree.

/** A unit's name without the part in brackets: "Marla (272.25 ft²)" → "Marla" */
export const unitName = (units: Unit[], id: string) => {
  const u = units.find((x) => x.id === id);
  if (!u) throw new Error(`No unit ${id}`);
  if (id === "marla225") return "Marla (225 ft²)";
  if (id === "kanal225") return "Kanal (4,500 ft²)";
  return u.name.replace(/ \(.*\)$/, "");
};

/** One of `from` in `to`, to about six significant figures */
export function chartValue(units: Unit[], from: string, to: string): string {
  const a = units.find((x) => x.id === from)!, b = units.find((x) => x.id === to)!;
  if (from === to) return "1";
  const v = convertUnit(1, a, b);
  const abs = Math.abs(v);
  if (abs !== 0 && (abs < 1e-4 || abs >= 1e9)) return v.toExponential(4);
  return v.toLocaleString("en-US", { maximumSignificantDigits: 6 });
}
