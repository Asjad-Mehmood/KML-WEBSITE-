"use client";

import React, { useId, useMemo, useState } from "react";
import { Card, Choice, CopyButton, Field, ResultRow, Tabs } from "@/components/tools/ui";
import { ShareButton, useShared } from "@/components/tools/share";
import { fmt, parseNumber } from "@/lib/geo/toolMath";
import {
  LENGTH_KEYS,
  SLOPE_KEYS,
  type SolveKey,
  type Solved,
  type Values,
  fmtChainage,
  forms,
  levelsAlong,
  nextGivens,
  parseChainage,
  solveSlope,
} from "@/lib/geo/slopeSolve";

type Mode = "solve" | "points" | "levels";
type Unit = "m" | "ft" | "cm" | "mm" | "in" | "";

/**
 * The slope calculator. Solve: type any two of rise, run, slope length, percent, degrees, 1 in N
 * and roof pitch, and the rest are worked out. Two points: the slope and line through (x, y)
 * points. Levels: the level at every chainage along a constant slope.
 */
export default function SlopeClient() {
  const get = useShared();
  const [mode, setMode] = useState<Mode>(() => {
    const m = get("m", "solve");
    return m === "points" ? "points" : m === "levels" ? "levels" : "solve";
  });
  return (
    <div className="space-y-5">
      <Tabs
        label="Work out"
        value={mode}
        onChange={setMode}
        options={[
          { value: "solve", label: "Solve a slope" },
          { value: "points", label: "Two points (x, y)" },
          { value: "levels", label: "Levels along a line" },
        ]}
      />
      {mode === "solve" ? <Solve /> : mode === "points" ? <Points /> : <Levels />}
    </div>
  );
}

/* ───────────────────────────── solve: any two ───────────────────────────── */

// short labels, so the boxes line up on a phone; the full meaning is in the title on hover and for screen readers
const LABEL: Record<SolveKey, string> = { rise: "Rise", run: "Run", len: "Slope length", pct: "Percent %", deg: "Angle °", oneIn: "1 in N", pitch: "Pitch /12" };
const TITLE: Record<SolveKey, string> = {
  rise: "Rise: the change in height (negative for a fall)",
  run: "Run: the horizontal distance",
  len: "Slope length: the distance along the slope",
  pct: "Percent grade",
  deg: "Angle in degrees",
  oneIn: "1 in N: the run for each unit of rise",
  pitch: "Roof pitch: rise in 12 units of run",
};
const DP: Record<SolveKey, number> = { rise: 3, run: 3, len: 3, pct: 4, deg: 4, oneIn: 3, pitch: 3 };

const PRESETS: { label: string; title: string; values: Partial<Record<SolveKey, string>>; order: SolveKey[] }[] = [
  { label: "Ramp 1 in 12", title: "Wheelchair ramp at 1 in 12, 0.5 m up", values: { oneIn: "12", rise: "0.5" }, order: ["oneIn", "rise"] },
  { label: "Drain 1%", title: "Drain falling at 1% over 30 m", values: { pct: "-1", run: "30" }, order: ["pct", "run"] },
  { label: "Crossfall 2.5%", title: "Road crossfall of 2.5% over a 3.65 m lane", values: { pct: "-2.5", run: "3.65" }, order: ["pct", "run"] },
  { label: "Roof 6/12", title: "Roof at 6 in 12 over a 4 m run", values: { pitch: "6", run: "4" }, order: ["pitch", "run"] },
  { label: "Bank 1 : 2", title: "Embankment at 1 : 2, 3 m high", values: { oneIn: "2", rise: "3" }, order: ["oneIn", "rise"] },
  { label: "45°", title: "A 45 degree slope, 10 m along the slope", values: { deg: "45", len: "10" }, order: ["deg", "len"] },
];

// Links from the earlier version of the calculator still open on the same numbers
function startingValues(get: ReturnType<typeof useShared>): { raw: Partial<Record<SolveKey, string>>; givens: SolveKey[] } {
  const m = get("m", "solve");
  if (m === "riseRun") return { raw: { rise: get("rise", "1.5"), run: get("run", "60") }, givens: ["rise", "run"] };
  if (m === "convert") {
    const p = get("p", ""), g = get("g", ""), n = get("n", "");
    return g ? { raw: { deg: g }, givens: ["deg"] } : n ? { raw: { oneIn: n }, givens: ["oneIn"] } : { raw: { pct: p || "2" }, givens: ["pct"] };
  }
  if (m === "find") {
    const u = get("u", "pct"), k = get("k", "run") === "rise" ? "rise" : "run";
    const sk: SolveKey = u === "deg" ? "deg" : u === "n" ? "oneIn" : "pct";
    return { raw: { [sk]: get("s", "2"), [k]: get("l", "30") }, givens: [sk, k] };
  }
  const raw: Partial<Record<SolveKey, string>> = {};
  const givens: SolveKey[] = [];
  for (const k of [...LENGTH_KEYS, ...SLOPE_KEYS]) {
    const v = get(k, "");
    if (v) { raw[k] = v; givens.push(k); }
  }
  return givens.length ? { raw, givens: givens.slice(-2) } : { raw: { rise: "1.5", run: "60" }, givens: ["rise", "run"] };
}

function Solve() {
  const get = useShared();
  const start = useMemo(() => startingValues(get), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [raw, setRaw] = useState(start.raw);
  const [givens, setGivens] = useState<SolveKey[]>(start.givens);
  const [unit, setUnit] = useState<Unit>(() => {
    const u = get("unit", "m");
    return (["m", "ft", "cm", "mm", "in", ""] as string[]).includes(u) ? (u as Unit) : "m";
  });

  const parsed: Values = {};
  const bad: Partial<Record<SolveKey, boolean>> = {};
  for (const k of givens) {
    const v = parseNumber(raw[k] ?? "");
    if (v === null) bad[k] = (raw[k] ?? "").trim() !== "";
    else parsed[k] = v;
  }
  const out = solveSlope(parsed);
  const s: Solved | null = out && typeof out === "object" ? out : null;
  const f = s ? forms(s.r) : null;
  const computed: Partial<Record<SolveKey, number>> = s && f ? { rise: s.rise, run: s.run, len: s.len, pct: f.pct, deg: f.deg, oneIn: f.oneIn, pitch: f.pitch } : {};

  const type = (k: SolveKey, v: string) => {
    setRaw((r) => ({ ...r, [k]: v }));
    setGivens((g) => (v.trim() === "" ? g.filter((x) => x !== k) : nextGivens(g, k)));
  };
  const preset = (p: (typeof PRESETS)[number]) => {
    setRaw(p.values);
    setGivens(p.order);
    setUnit("m");
  };
  const clear = () => { setRaw({}); setGivens([]); };

  const box = (k: SolveKey) => {
    const given = givens.includes(k);
    const c = computed[k];
    const value = given ? raw[k] ?? "" : c === undefined || !Number.isFinite(c) ? "" : fmt(c, DP[k]).replace(/,/g, "");
    return <SolveBox key={k} k={k} value={value} given={given} unit={(LENGTH_KEYS as SolveKey[]).includes(k) ? unit : ""} bad={!!bad[k]} onChange={(v) => type(k, v)} />;
  };

  const u = unit ? ` ${unit}` : "";
  const share: Record<string, string> = { m: "solve", ...(unit !== "m" ? { unit } : {}) };
  for (const k of givens) if (raw[k]) share[k] = raw[k]!.trim();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-5 items-start">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-[16px] font-bold text-slate-900">Type any two values</h2>
            <p className="mt-1 text-[13px] text-slate-600">White boxes are yours; the blue ones are worked out. A steepness alone fills in its other forms.</p>
          </div>
          <button type="button" onClick={clear} className="px-3 py-1.5 rounded-lg border border-slate-200 text-[13px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer">Clear</button>
        </div>

        {/* examples: one row that scrolls sideways on a phone */}
        <div className="mt-3 -mx-1 px-1 flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Examples">
          <span className="shrink-0 self-center text-[12px] font-semibold text-slate-500">Try:</span>
          {PRESETS.map((p) => (
            <button key={p.label} type="button" title={p.title} onClick={() => preset(p)} className="shrink-0 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-[12.5px] font-semibold text-[#0058b9] hover:bg-blue-100 cursor-pointer whitespace-nowrap">
              {p.label}
            </button>
          ))}
        </div>

        <fieldset className="mt-4">
          <div className="flex items-center justify-between gap-3">
            <legend className="text-[12px] font-bold uppercase tracking-wide text-slate-500">Lengths</legend>
            <label className="flex items-center gap-2 text-[12px] font-semibold text-slate-500">
              in
              <select value={unit} onChange={(e) => setUnit(e.target.value as Unit)} className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-800">
                {[["m", "metres"], ["ft", "feet"], ["cm", "cm"], ["mm", "mm"], ["in", "inches"], ["", "no unit"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:gap-3">{LENGTH_KEYS.map(box)}</div>
        </fieldset>
        <fieldset className="mt-4">
          <legend className="text-[12px] font-bold uppercase tracking-wide text-slate-500">Steepness (any one)</legend>
          <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2 sm:gap-3">{SLOPE_KEYS.map(box)}</div>
        </fieldset>
        <p className="mt-3 text-[12px] text-slate-500">Rise is negative for a fall. 1 in 12 is written 12; a 6/12 roof pitch is 6.</p>
        {typeof out === "string" && <p role="alert" className="mt-4 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[13px] text-amber-900">{out}</p>}
        {out === null && givens.length > 0 && <p className="mt-4 text-[13px] text-slate-500">One more value, please: a length, or a second length.</p>}
        {/* on a phone the answer is below the form: keep it in view while typing */}
        {s && f && (
          <a href="#slope-answer" className="lg:hidden sticky bottom-3 z-10 mt-4 flex items-center justify-between gap-3 rounded-xl bg-slate-900 px-4 py-3 text-white shadow-lg">
            <span className="text-[18px] font-bold tabular-nums">{fmt(f.pct, 3)}%</span>
            <span className="text-[13px] text-slate-300 tabular-nums">{fmt(f.deg, 2)}° · {Number.isFinite(f.oneIn) ? `1 in ${fmt(Math.abs(f.oneIn), 1)}` : "level"}</span>
            <span className="text-[12px] font-semibold text-blue-300">All results ↓</span>
          </a>
        )}
      </Card>

      <Card>
        {s && f ? (
          <div id="slope-answer" className="scroll-mt-28">
            <Headline r={s.r} />
            <Diagram r={s.r} rise={s.rise} run={s.run} unit={unit} />
            <Gauge pct={f.pct} />
            <div className="mt-3">
              <ResultRow label="Percent grade" value={`${fmt(f.pct, 3)} %`} />
              <ResultRow label="Angle" value={`${fmt(f.deg, 4)}°`} />
              <ResultRow label="1 in N" value={Number.isFinite(f.oneIn) ? `1 in ${fmt(Math.abs(f.oneIn), 2)}` : "level"} />
              <ResultRow label="Ratio (rise : run)" value={Number.isFinite(f.oneIn) ? `1 : ${fmt(Math.abs(f.oneIn), 2)}` : "level"} />
              <ResultRow label="Roof pitch" value={`${fmt(Math.abs(f.pitch), 2)} in 12`} />
              <ResultRow label="Slope as a decimal (m)" value={fmt(s.r, 5)} />
              {s.rise !== undefined && <ResultRow label="Rise" value={`${fmt(s.rise, 4)}${u}`} />}
              {s.run !== undefined && <ResultRow label="Run" value={`${fmt(s.run, 4)}${u}`} />}
              {s.len !== undefined && <ResultRow label="Slope length" value={`${fmt(s.len, 4)}${u}`} />}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <ShareButton title="Slope" params={share} />
              <CopyButton
                label="Copy all"
                text={[
                  `Slope ${fmt(f.pct, 3)}% (${fmt(f.deg, 4)}°, 1 in ${Number.isFinite(f.oneIn) ? fmt(Math.abs(f.oneIn), 2) : "∞"})`,
                  s.rise !== undefined ? `Rise ${fmt(s.rise, 4)}${u}` : "",
                  s.run !== undefined ? `Run ${fmt(s.run, 4)}${u}` : "",
                  s.len !== undefined ? `Slope length ${fmt(s.len, 4)}${u}` : "",
                ].filter(Boolean).join("\n")}
              />
            </div>
          </div>
        ) : (
          <EmptyResult />
        )}
      </Card>
    </div>
  );
}

function SolveBox({ k, value, given, unit, bad, onChange }: { k: SolveKey; value: string; given: boolean; unit: Unit; bad: boolean; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} title={TITLE[k]} className="block truncate text-[12px] font-bold text-slate-600 mb-1.5">
        {LABEL[k]}
        <span className="sr-only">, {TITLE[k]}</span>
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={bad || undefined}
          className={`w-full pl-2.5 sm:pl-3 ${unit ? "pr-8" : "pr-2"} py-2.5 rounded-xl border text-[16px] font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            bad ? "border-red-300 bg-white" : given ? "border-slate-400 bg-white text-slate-900" : "border-blue-100 bg-blue-50/60 text-[#0058b9]"
          }`}
        />
        {unit && <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[13px] text-slate-500">{unit}</span>}
      </div>
      <p className={`mt-1 text-[11.5px] ${bad ? "text-red-600" : given ? "font-semibold text-slate-700" : "text-slate-500"}`}>{bad ? "Not a number" : given ? "you typed" : value ? "worked out" : "\u00a0"}</p>
    </div>
  );
}

function EmptyResult() {
  return (
    <div className="py-10 text-center">
      <p className="text-[15px] font-semibold text-slate-800">Your slope will appear here</p>
      <p className="mt-1 text-[13px] text-slate-500">Type the values, or tap an example.</p>
    </div>
  );
}

/** The answer in one line, big */
function Headline({ r }: { r: number }) {
  const f = forms(r);
  const dir = r > 0 ? "rising" : r < 0 ? "falling" : "level";
  return (
    <div className="mb-3">
      <p className="text-[12px] font-bold uppercase tracking-wide text-slate-500">Slope</p>
      <p className="text-[36px] sm:text-[42px] font-extrabold tracking-tight tabular-nums leading-none text-slate-900">{fmt(f.pct, 3)}%</p>
      <p className="mt-1.5 text-[14px] text-slate-600">
        {fmt(f.deg, 2)}° · {Number.isFinite(f.oneIn) ? `1 in ${fmt(Math.abs(f.oneIn), 1)}` : "level"} · {dir}
      </p>
    </div>
  );
}

/** Where the slope sits among common ones, on a square-root scale so gentle slopes spread out */
function Gauge({ pct }: { pct: number }) {
  const at = (p: number) => Math.min(1, Math.sqrt(Math.abs(p) / 100)) * 100;
  const marks: [number, string][] = [[1, "drain 1%"], [2.5, "crossfall"], [8.33, "ramp max"], [33.3, "1 : 3 bank"], [100, "45°"]];
  return (
    <div className="mt-4" aria-label={`${fmt(Math.abs(pct), 2)} percent compared with common slopes`} role="img">
      <p className="text-[12px] font-bold text-slate-500">Compared with common slopes</p>
      <div className="relative mx-6 mt-6 mb-7 h-2 rounded-full bg-gradient-to-r from-emerald-200 via-amber-200 to-rose-300">
        {marks.map(([p, l], i) => (
          <span key={l} className="absolute top-0 h-2 w-px bg-slate-500" style={{ left: `${at(p)}%` }}>
            <span className={`absolute ${i % 2 ? "top-3" : "-top-5"} -translate-x-1/2 whitespace-nowrap text-[10.5px] text-slate-500`}>{l}</span>
          </span>
        ))}
        <span className="absolute -top-1.5 h-5 w-5 -translate-x-1/2 rounded-full border-[3px] border-white bg-[#0071e3] shadow" style={{ left: `${at(pct)}%` }} />
      </div>
      {Math.abs(pct) > 100 && <p className="text-[12px] text-slate-500">Steeper than 45°: off the end of the scale.</p>}
    </div>
  );
}

/** The right-angled triangle of the slope, to scale between 12° and 60° */
function Diagram({ r, rise, run, unit = "" }: { r: number; rise?: number; run?: number; unit?: Unit }) {
  const real = Math.abs((Math.atan(r) * 180) / Math.PI);
  const shown = Math.min(Math.max(real, 12), 60);
  const up = r >= 0;
  // room for the rise label on the side the vertical line is on
  const W = 320, H = 150, x0 = up ? 36 : 96, x1 = up ? 236 : 296, base = 122;
  const t = Math.tan((shown * Math.PI) / 180);
  const h = Math.min((x1 - x0) * t, base - 18);
  const w = h / t;
  const left = x0, right = x0 + Math.min(w, x1 - x0);
  const lowX = up ? left : right, highX = up ? right : left;
  const top = base - h;
  const arcR = 30, a = (shown * Math.PI) / 180;
  const arc = up
    ? `M ${lowX + arcR} ${base} A ${arcR} ${arcR} 0 0 0 ${lowX + arcR * Math.cos(a)} ${base - arcR * Math.sin(a)}`
    : `M ${lowX - arcR} ${base} A ${arcR} ${arcR} 0 0 1 ${lowX - arcR * Math.cos(a)} ${base - arcR * Math.sin(a)}`;
  const u = unit ? ` ${unit}` : "";
  return (
    <figure className="rounded-xl bg-slate-50 border border-slate-100">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full h-auto max-h-[170px] mx-auto" role="img" aria-label={`A ${fmt(r * 100, 2)} percent slope`}>
        <path d={`M ${lowX} ${base} L ${highX} ${base} L ${highX} ${top} Z`} fill="#dbeafe" />
        <line x1={lowX} y1={base} x2={highX} y2={base} stroke="#64748b" strokeWidth="2" />
        <line x1={highX} y1={base} x2={highX} y2={top} stroke="#64748b" strokeWidth="2" strokeDasharray="4 3" />
        <line x1={lowX} y1={base} x2={highX} y2={top} stroke="#0071e3" strokeWidth="3.5" strokeLinecap="round" />
        <path d={arc} fill="none" stroke="#0071e3" strokeWidth="1.5" />
        <text x={(lowX + highX) / 2 + (up ? 20 : -20)} y={base + 18} textAnchor="middle" fontSize="12" fill="#334155">run{run !== undefined ? ` ${fmt(Math.abs(run), 2)}${u}` : ""}</text>
        <text x={up ? highX + 6 : highX - 6} y={(base + top) / 2 + 4} textAnchor={up ? "start" : "end"} fontSize="12" fill="#334155">rise{rise !== undefined ? ` ${fmt(rise, 2)}${u}` : ""}</text>
        <text x={lowX} y={base + 18} textAnchor={up ? "start" : "end"} fontSize="12" fontWeight="600" fill="#0071e3">{fmt(real, 2)}°</text>
        <text x={(lowX + highX) / 2 + (up ? -10 : 10)} y={(base + top) / 2 - 8} textAnchor={up ? "end" : "start"} fontSize="13" fontWeight="700" fill="#0f172a">{fmt(r * 100, 2)}%</text>
      </svg>
      {shown !== real && <figcaption className="px-3 pb-2 text-[11.5px] text-slate-500">Drawn {real < 12 ? "steeper" : "flatter"} than it is, so it can be seen.</figcaption>}
    </figure>
  );
}

/* ───────────────────────────── two points ───────────────────────────── */

function Points() {
  const get = useShared();
  const here = { key: "m", value: "points" };
  const [x1, setX1] = useState(() => get("x1", "2", here));
  const [y1, setY1] = useState(() => get("y1", "3", here));
  const [x2, setX2] = useState(() => get("x2", "8", here));
  const [y2, setY2] = useState(() => get("y2", "6", here));
  const v = [x1, y1, x2, y2].map(parseNumber);
  const all = v.every((n) => n !== null);
  const [X1, Y1, X2, Y2] = v as number[];
  const dx = all ? X2 - X1 : NaN, dy = all ? Y2 - Y1 : NaN;
  const vertical = all && dx === 0;
  const m = dy / dx;
  const b = Y1 - m * X1;
  const ok = all && !vertical;
  const f = ok ? forms(m) : null;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
      <Card title="Two points (x, y)">
        <div className="grid grid-cols-2 gap-3">
          <Field label="x₁" value={x1} onChange={setX1} error={x1.trim() && v[0] === null ? "Not a number" : null} />
          <Field label="y₁" value={y1} onChange={setY1} error={y1.trim() && v[1] === null ? "Not a number" : null} />
          <Field label="x₂" value={x2} onChange={setX2} error={x2.trim() && v[2] === null ? "Not a number" : null} />
          <Field label="y₂" value={y2} onChange={setY2} error={y2.trim() && v[3] === null ? "Not a number" : null} />
        </div>
        <p className="mt-4 text-[13px] text-slate-600 leading-relaxed">Slope m = (y₂ − y₁) ÷ (x₂ − x₁): how much y changes for each unit of x. For a section, put the distance along as x and the level as y.</p>
        {vertical && <p role="alert" className="mt-2 text-[13px] text-amber-700">x₁ and x₂ are the same: the line is vertical and its slope is undefined.</p>}
      </Card>
      <Card>
        {ok && f ? (
          <div>
            <Headline r={m} />
            <Diagram r={m} rise={dy} run={dx} unit="" />
            <div className="mt-3">
              <ResultRow label="Slope m" value={fmt(m, 6)} />
              <ResultRow label="Equation of the line" value={`y = ${fmt(m, 5)}x ${b < 0 ? "−" : "+"} ${fmt(Math.abs(b), 5)}`} />
              <ResultRow label="Angle" value={`${fmt(f.deg, 4)}°`} />
              <ResultRow label="Percent grade" value={`${fmt(f.pct, 3)} %`} />
              <ResultRow label="Change in x and y" value={`Δx ${fmt(dx, 4)}, Δy ${fmt(dy, 4)}`} />
              <ResultRow label="Distance between the points" value={fmt(Math.hypot(dx, dy), 4)} />
              <ResultRow label="Midpoint" value={`(${fmt((X1 + X2) / 2, 4)}, ${fmt((Y1 + Y2) / 2, 4)})`} />
            </div>
            <div className="mt-4"><ShareButton title="Slope" params={{ m: "points", x1: x1.trim(), y1: y1.trim(), x2: x2.trim(), y2: y2.trim() }} /></div>
          </div>
        ) : (
          <EmptyResult />
        )}
      </Card>
    </div>
  );
}

/* ───────────────────────────── levels along a line ───────────────────────────── */

function Levels() {
  const get = useShared();
  const old = get("m", "") === "levels" && get("a", "") !== ""; // a link from the earlier "two levels" mode
  const [startCh, setStartCh] = useState(() => get("sc", "0+000"));
  const [startLv, setStartLv] = useState(() => (old ? get("a", "") : get("sl", "102.500")));
  const [by, setBy] = useState<"slope" | "end">(() => (old || get("by", "") === "end" ? "end" : "slope"));
  const [slope, setSlope] = useState(() => get("s", "-1.5"));
  const [endLv, setEndLv] = useState(() => (old ? get("b", "") : get("el", "98.750")));
  const [endCh, setEndCh] = useState(() => (old ? get("d", "30") : get("ec", "0+250")));
  const [step, setStep] = useState(() => get("i", old ? "5" : "20"));

  const S = parseChainage(startCh), E = parseChainage(endCh), L0 = parseNumber(startLv), I = parseNumber(step);
  const P = parseNumber(slope), L1 = parseNumber(endLv);
  const dist = S !== null && E !== null ? Math.abs(E - S) : NaN;
  const r = by === "slope" ? (P !== null ? P / 100 : NaN) : L0 !== null && L1 !== null && dist > 0 ? (L1 - L0) / dist : NaN;
  const ok = S !== null && E !== null && L0 !== null && I !== null && I > 0 && dist > 0 && Number.isFinite(r);
  const tooMany = ok && dist / I! > 1000;
  const rows = ok && !tooMany ? levelsAlong(S!, L0!, E!, I!, r) : [];
  const dp = I !== null && !Number.isInteger(I) ? 2 : 0;
  const f = Number.isFinite(r) ? forms(r) : null;

  const table = ["Chainage\tLevel", ...rows.map((x) => `${fmtChainage(x.ch, dp)}\t${x.level.toFixed(3)}`)].join("\n");
  const download = () => {
    const csv = ["Chainage,Level", ...rows.map((x) => `${fmtChainage(x.ch, dp)},${x.level.toFixed(3)}`)].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "slope-levels.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
      <Card title="A constant slope between two chainages">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start chainage" value={startCh} onChange={setStartCh} error={startCh.trim() && S === null ? "Like 0+000 or 1250" : null} />
          <Field label="Level at start" value={startLv} onChange={setStartLv} error={startLv.trim() && L0 === null ? "Not a number" : null} />
          <Field label="End chainage" value={endCh} onChange={setEndCh} error={endCh.trim() && E === null ? "Like 0+250 or 1500" : null} />
          <Field label="Interval" value={step} onChange={setStep} error={step.trim() && (I === null || I <= 0) ? "Above 0" : null} hint="Every 10, 20 or 25 m" />
          <Choice<"slope" | "end"> label="Set the slope by" value={by} onChange={setBy} options={[{ value: "slope", label: "Slope in %" }, { value: "end", label: "Level at the end" }]} />
          {by === "slope" ? (
            <Field label="Slope (%)" value={slope} onChange={setSlope} error={slope.trim() && P === null ? "Not a number" : null} hint="Negative falls" />
          ) : (
            <Field label="Level at end" value={endLv} onChange={setEndLv} error={endLv.trim() && L1 === null ? "Not a number" : null} />
          )}
        </div>
        {tooMany && <p role="alert" className="mt-3 text-[13px] text-amber-700">That would be over 1,000 rows: use a bigger interval.</p>}
        <p className="mt-4 text-[13px] text-slate-600 leading-relaxed">
          For a drain, road or pipe at one grade. For several grades, crossfall, a level book and a signed PDF report, use the free{" "}
          <a href="/slope-calculation" className="text-[#0071e3] underline underline-offset-2">Slope Calculator app</a>.
        </p>
      </Card>
      <Card>
        {ok && f && rows.length ? (
          <div>
            <Headline r={r} />
            <ResultRow label="Length" value={fmt(dist, 3)} />
            <ResultRow label={r >= 0 ? "Total rise" : "Total fall"} value={fmt(Math.abs(r * dist), 3)} />
            <ResultRow label="Level at the end" value={(L0! + r * dist).toFixed(3)} />
            <div className="mt-4 max-h-[360px] overflow-auto rounded-xl border border-slate-200">
              <table className="w-full text-[13px]">
                <thead className="sticky top-0 bg-slate-50 text-left text-slate-500">
                  <tr><th scope="col" className="px-3 py-2 font-semibold">Chainage</th><th scope="col" className="px-3 py-2 font-semibold text-right">Level</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-slate-800">
                  {rows.map((x) => (
                    <tr key={x.ch}><td className="px-3 py-1.5">{fmtChainage(x.ch, dp)}</td><td className="px-3 py-1.5 text-right">{x.level.toFixed(3)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <CopyButton label="Copy for Excel" text={table} />
              <button type="button" onClick={download} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[12px] font-semibold text-slate-500 hover:text-[#0071e3] hover:bg-slate-100 cursor-pointer">Download CSV</button>
              <ShareButton title="Levels" params={{ m: "levels", sc: startCh.trim(), sl: startLv.trim(), ec: endCh.trim(), i: step.trim(), by, ...(by === "slope" ? { s: slope.trim() } : { el: endLv.trim() }) }} />
            </div>
          </div>
        ) : (
          <EmptyResult />
        )}
      </Card>
    </div>
  );
}
