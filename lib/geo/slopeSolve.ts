// The slope calculator's arithmetic, kept apart from the page so it can be tested.
//
// A slope can be written seven ways that all describe one triangle: three lengths (rise, run and
// the length along the slope) and four ways of writing its steepness (percent, degrees, 1 in N and
// roof pitch in 12). Give any two that fix the triangle and the rest follow; give only a
// steepness and every way of writing it follows, without the lengths.

export type LengthKey = "rise" | "run" | "len";
export type SlopeKey = "pct" | "deg" | "oneIn" | "pitch";
export type SolveKey = LengthKey | SlopeKey;

export const LENGTH_KEYS: LengthKey[] = ["rise", "run", "len"];
export const SLOPE_KEYS: SlopeKey[] = ["pct", "deg", "oneIn", "pitch"];
export const isSlopeKey = (k: SolveKey): k is SlopeKey => (SLOPE_KEYS as string[]).includes(k);

export interface Solved {
  /** rise ÷ run, signed: negative falls */
  r: number;
  rise?: number;
  run?: number;
  len?: number;
}

export type Values = Partial<Record<SolveKey, number>>;

/** The ratio rise ÷ run from one way of writing a steepness, or an error to show by the box */
export function ratioFrom(k: SlopeKey, v: number): number | string {
  switch (k) {
    case "pct":
      return v / 100;
    case "deg":
      return Math.abs(v) < 90 ? Math.tan((v * Math.PI) / 180) : "Less than 90°";
    case "oneIn":
      return v !== 0 ? 1 / v : "Not 0";
    case "pitch":
      return v / 12;
  }
}

/**
 * Solve from the given values (at most one steepness is used: the caller keeps the latest).
 * Returns null when what is given doesn't fix anything yet, or a message when it can't be.
 */
export function solveSlope(given: Values): Solved | string | null {
  const slopeKey = SLOPE_KEYS.find((k) => given[k] !== undefined);
  const lengths = LENGTH_KEYS.filter((k) => given[k] !== undefined);
  const { rise, run, len } = given;
  if (run !== undefined && run <= 0) return "The run must be more than 0";
  if (len !== undefined && len <= 0) return "The slope length must be more than 0";

  if (slopeKey) {
    const r = ratioFrom(slopeKey, given[slopeKey]!);
    if (typeof r === "string") return r;
    if (!lengths.length) return { r };
    const k = lengths[lengths.length - 1];
    if (k === "run") return { r, run, rise: r * run!, len: run! * Math.hypot(1, r) };
    if (k === "len") {
      const x = len! / Math.hypot(1, r);
      return { r, run: x, rise: r * x, len };
    }
    // the rise
    if (r === 0) return rise === 0 ? { r } : "A level slope has no rise";
    if (Math.sign(r) !== Math.sign(rise!) && rise !== 0) return "The rise and the slope must both rise or both fall";
    const x = rise! / r;
    return { r, rise, run: x, len: Math.hypot(x, rise!) };
  }

  if (lengths.length < 2) return null;
  if (rise !== undefined && run !== undefined) return { r: rise / run, rise, run, len: Math.hypot(rise, run) };
  if (rise !== undefined && len !== undefined) {
    if (Math.abs(rise) >= len) return "The slope length must be longer than the rise";
    const x = Math.sqrt(len * len - rise * rise);
    return { r: rise / x, rise, run: x, len };
  }
  // run and length: the slope rises; type a negative rise or percent for a fall
  if (len! <= run!) return "The slope length must be longer than the run";
  const y = Math.sqrt(len! * len! - run! * run!);
  return { r: y / run!, rise: y, run, len };
}

/** Every way of writing the steepness ratio r */
export function forms(r: number) {
  return {
    pct: r * 100,
    deg: (Math.atan(r) * 180) / Math.PI,
    oneIn: r === 0 ? Infinity : 1 / r,
    pitch: r * 12,
  };
}

/**
 * The givens after the person types in `k`: at most two, and at most one steepness (they all say
 * the same thing). The newest wins; the oldest drops back to being worked out.
 */
export function nextGivens(givens: SolveKey[], k: SolveKey): SolveKey[] {
  let g = givens.filter((x) => x !== k);
  if (isSlopeKey(k)) g = g.filter((x) => !isSlopeKey(x));
  g.push(k);
  return g.slice(-2);
}

/** A chainage in metres as 1+234.5 */
export function fmtChainage(m: number, dp: number): string {
  const sign = m < 0 ? "-" : "";
  const v = Math.abs(m);
  const km = Math.floor(v / 1000 + 1e-9);
  const rest = (v - km * 1000).toFixed(dp);
  const [whole, frac] = rest.split(".");
  return `${sign}${km}+${whole.padStart(3, "0")}${frac ? `.${frac}` : ""}`;
}

/** A chainage typed as 1+234.5, 1234.5 or 1 234.5, in metres */
export function parseChainage(s: string): number | null {
  const t = s.trim().replace(/\s+/g, "");
  const m = /^([+-]?)(\d+)\+(\d+(?:\.\d*)?)$/.exec(t);
  if (m) {
    const v = Number(m[2]) * 1000 + Number(m[3]);
    return m[1] === "-" ? -v : v;
  }
  return /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(t) ? Number(t) : null;
}

/** The levels from one chainage to another at a fixed interval, always ending on the end chainage */
export function levelsAlong(start: number, startLevel: number, end: number, interval: number, r: number, max = 1000) {
  const rows: { ch: number; level: number }[] = [];
  const dir = end >= start ? 1 : -1;
  const step = Math.abs(interval) * dir;
  for (let ch = start, i = 0; dir * (end - ch) > 1e-9 && i < max; ch = start + step * ++i) {
    rows.push({ ch, level: startLevel + r * (ch - start) * dir });
  }
  rows.push({ ch: end, level: startLevel + r * Math.abs(end - start) });
  return rows;
}
