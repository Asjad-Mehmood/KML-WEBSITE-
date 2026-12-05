"use client";

import React, { useState } from "react";
import { Card, Choice, Field, ResultRow, Tabs } from "@/components/tools/ui";
import { ShareButton, useShared } from "@/components/tools/share";
import { fmt, parseNumber, slopeFromDegrees, slopeFromOneIn, slopeFromPercent, slopeFromRiseRun, type Slope } from "@/lib/geo/toolMath";

type Mode = "riseRun" | "points" | "levels" | "find" | "convert";
const MODES: Mode[] = ["riseRun", "points", "levels", "find", "convert"];

/**
 * The slope calculator: from rise and run, two points, two levels, a slope and one length, or
 * one way of writing a slope. Every answer shows the slope as percent, degrees, 1 in N and a
 * ratio, with a diagram drawn to scale.
 */
export default function SlopeClient() {
  const get = useShared();
  const [mode, setMode] = useState<Mode>(() => {
    const m = get("m", "riseRun") as Mode;
    return MODES.includes(m) ? m : "riseRun";
  });
  return (
    <div className="space-y-5">
      <Tabs
        label="Work out"
        value={mode}
        onChange={setMode}
        options={[
          { value: "riseRun", label: "Rise and run" },
          { value: "points", label: "Two points" },
          { value: "levels", label: "Two levels" },
          { value: "find", label: "Find rise or run" },
          { value: "convert", label: "Convert a slope" },
        ]}
      />
      {mode === "riseRun" ? <RiseRun /> : mode === "points" ? <Points /> : mode === "levels" ? <Levels /> : mode === "find" ? <Find /> : <Convert />}
    </div>
  );
}

const ratio = (s: Slope) => (Number.isFinite(s.oneIn) ? `1 : ${fmt(s.oneIn, 2)}` : "level");

/** The slope written every way, the diagram, and a share link */
function SlopeResult({ s, rise, run, extra, share }: { s: Slope | null; rise?: number; run?: number; extra?: [string, string][]; share: Record<string, string> }) {
  if (!s) return <p className="text-[14px] text-slate-500">Type the values to see the slope.</p>;
  const dir = s.percent > 0 ? "rising" : s.percent < 0 ? "falling" : "level";
  return (
    <div>
      <Diagram s={s} rise={rise} run={run} />
      <ResultRow label="Slope (percent grade)" value={`${fmt(s.percent, 3)} %`} big />
      <ResultRow label="Angle" value={`${fmt(s.degrees, 4)}°`} />
      <ResultRow label="1 in N" value={Number.isFinite(s.oneIn) ? `1 in ${fmt(s.oneIn, 2)}` : "level (1 in ∞)"} />
      <ResultRow label="Ratio (rise : run)" value={ratio(s)} />
      <ResultRow label="Slope as a decimal (m)" value={fmt(s.percent / 100, 5)} />
      {extra?.map(([k, v]) => <ResultRow key={k} label={k} value={v} />)}
      {run !== undefined && rise !== undefined && <ResultRow label="Slope length" value={fmt(Math.hypot(run, rise), 3)} />}
      <p className="mt-3 text-[12.5px] text-slate-500">The slope is {dir}.</p>
      <div className="mt-3"><ShareButton title="Slope" params={share} /></div>
    </div>
  );
}

/** The right-angled triangle of the slope, to scale unless it is too flat or steep to see */
function Diagram({ s, rise, run }: { s: Slope; rise?: number; run?: number }) {
  const real = Math.abs(s.degrees);
  // gentle slopes are drawn at 12° at least, or the triangle would be a line
  const shown = Math.min(Math.max(real, 12), 60);
  const up = s.percent >= 0;
  // room for the rise label on the side the vertical line is on
  const W = 320, H = 150, x0 = up ? 36 : 96, x1 = up ? 236 : 296, base = 122;
  const h = Math.min((x1 - x0) * Math.tan((shown * Math.PI) / 180), base - 18);
  const w = h / Math.tan((shown * Math.PI) / 180);
  const left = x0, right = x0 + Math.min(w, x1 - x0);
  // rising: low on the left, high on the right; falling: mirrored
  const lowX = up ? left : right, highX = up ? right : left;
  const top = base - h;
  const arcR = 30;
  const a = (shown * Math.PI) / 180;
  const arc = up
    ? `M ${lowX + arcR} ${base} A ${arcR} ${arcR} 0 0 0 ${lowX + arcR * Math.cos(a)} ${base - arcR * Math.sin(a)}`
    : `M ${lowX - arcR} ${base} A ${arcR} ${arcR} 0 0 1 ${lowX - arcR * Math.cos(a)} ${base - arcR * Math.sin(a)}`;
  return (
    <figure className="mb-3 rounded-xl bg-slate-50 border border-slate-100">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full h-auto max-h-[170px] mx-auto" role="img" aria-label={`A ${fmt(s.percent, 2)} percent slope, ${fmt(s.degrees, 2)} degrees`}>
        <path d={`M ${lowX} ${base} L ${highX} ${base} L ${highX} ${top} Z`} fill="#dbeafe" stroke="none" />
        <line x1={lowX} y1={base} x2={highX} y2={base} stroke="#64748b" strokeWidth="2" />
        <line x1={highX} y1={base} x2={highX} y2={top} stroke="#64748b" strokeWidth="2" strokeDasharray="4 3" />
        <line x1={lowX} y1={base} x2={highX} y2={top} stroke="#0071e3" strokeWidth="3.5" strokeLinecap="round" />
        <path d={arc} fill="none" stroke="#0071e3" strokeWidth="1.5" />
        <text x={(lowX + highX) / 2 + (up ? 20 : -20)} y={base + 18} textAnchor="middle" fontSize="12" fill="#334155">run{run !== undefined ? ` ${fmt(Math.abs(run), 2)}` : ""}</text>
        <text x={up ? highX + 6 : highX - 6} y={(base + top) / 2 + 4} textAnchor={up ? "start" : "end"} fontSize="12" fill="#334155">rise{rise !== undefined ? ` ${fmt(rise, 2)}` : ""}</text>
        <text x={lowX} y={base + 18} textAnchor={up ? "start" : "end"} fontSize="12" fontWeight="600" fill="#0071e3">{fmt(Math.abs(s.degrees), 2)}°</text>
        <text x={(lowX + highX) / 2 + (up ? -10 : 10)} y={(base + top) / 2 - 8} textAnchor={up ? "end" : "start"} fontSize="13" fontWeight="700" fill="#0f172a">{fmt(s.percent, 2)}%</text>
      </svg>
      {shown !== real && <figcaption className="px-3 pb-2 text-[11.5px] text-slate-500">Drawn {real < 12 ? "steeper" : "flatter"} than it is, so it can be seen.</figcaption>}
    </figure>
  );
}

function RiseRun() {
  const get = useShared();
  const here = { key: "m", value: "riseRun", isDefault: true };
  const [rise, setRise] = useState(() => get("rise", "1.5", here));
  const [run, setRun] = useState(() => get("run", "60", here));
  const R = parseNumber(rise), N = parseNumber(run);
  const ok = R !== null && N !== null && N > 0;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <Card title="Rise and run">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Rise (height change)" value={rise} onChange={setRise} error={rise.trim() && R === null ? "Not a number" : null} hint="Negative for a fall" />
          <Field label="Run (horizontal distance)" value={run} onChange={setRun} error={run.trim() && (N === null || N <= 0) ? "A distance above 0" : null} hint="Same unit as the rise" />
        </div>
        <p className="mt-4 text-[13px] text-slate-600 leading-relaxed">Slope % = rise ÷ run × 100. Angle = arctan(rise ÷ run). Any unit works, as long as both are the same.</p>
      </Card>
      <Card title="Slope"><SlopeResult s={ok ? slopeFromRiseRun(R, N) : null} rise={ok ? R : undefined} run={ok ? N : undefined} share={{ m: "riseRun", rise: rise.trim(), run: run.trim() }} /></Card>
    </div>
  );
}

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
  const eq = !all || vertical ? "" : `y = ${fmt(m, 5)}x ${b < 0 ? "−" : "+"} ${fmt(Math.abs(b), 5)}`;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <Card title="Two points (x, y)">
        <div className="grid grid-cols-2 gap-3">
          <Field label="x₁" value={x1} onChange={setX1} error={x1.trim() && v[0] === null ? "Not a number" : null} />
          <Field label="y₁" value={y1} onChange={setY1} error={y1.trim() && v[1] === null ? "Not a number" : null} />
          <Field label="x₂" value={x2} onChange={setX2} error={x2.trim() && v[2] === null ? "Not a number" : null} />
          <Field label="y₂" value={y2} onChange={setY2} error={y2.trim() && v[3] === null ? "Not a number" : null} />
        </div>
        <p className="mt-4 text-[13px] text-slate-600 leading-relaxed">Slope m = (y₂ − y₁) ÷ (x₂ − x₁): the change in y for each unit of x.</p>
        {vertical && <p className="mt-2 text-[13px] text-amber-700">x₁ and x₂ are the same: the line is vertical and its slope is undefined.</p>}
      </Card>
      <Card title="Slope">
        <SlopeResult
          s={all && !vertical ? slopeFromRiseRun(dy, dx) : null}
          rise={all && !vertical ? dy : undefined}
          run={all && !vertical ? dx : undefined}
          extra={all && !vertical ? [["Equation of the line", eq], ["Change in x and y", `Δx ${fmt(dx, 4)}, Δy ${fmt(dy, 4)}`]] : undefined}
          share={{ m: "points", x1: x1.trim(), y1: y1.trim(), x2: x2.trim(), y2: y2.trim() }}
        />
      </Card>
    </div>
  );
}

function Levels() {
  const get = useShared();
  const here = { key: "m", value: "levels" };
  const [a, setA] = useState(() => get("a", "45.260", here));
  const [b, setB] = useState(() => get("b", "44.810", here));
  const [d, setD] = useState(() => get("d", "30", here));
  const A = parseNumber(a), B = parseNumber(b), D = parseNumber(d);
  const ok = A !== null && B !== null && D !== null && D > 0;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <Card title="Two levels">
        <div className="grid grid-cols-3 gap-3">
          <Field label="Level at start" value={a} onChange={setA} error={a.trim() && A === null ? "Not a number" : null} />
          <Field label="Level at end" value={b} onChange={setB} error={b.trim() && B === null ? "Not a number" : null} />
          <Field label="Distance between" value={d} onChange={setD} error={d.trim() && (D === null || D <= 0) ? "Above 0" : null} />
        </div>
        {ok && <p className="mt-3 text-[13px] text-slate-600">Change in level: <span className="font-mono font-semibold">{fmt(B - A, 3)}</span></p>}
        <p className="mt-3 text-[13px] text-slate-600 leading-relaxed">
          For a drain, road or pipe between two reduced levels. For the level at every chainage, use the{" "}
          <a href="/slope-calculation" className="text-[#0071e3] underline underline-offset-2">Slope Calculator app</a>.
        </p>
      </Card>
      <Card title="Slope"><SlopeResult s={ok ? slopeFromRiseRun(B - A, D) : null} rise={ok ? B - A : undefined} run={ok ? D : undefined} share={{ m: "levels", a: a.trim(), b: b.trim(), d: d.trim() }} /></Card>
    </div>
  );
}

type Unit = "pct" | "deg" | "n";
const slopeOf = (u: Unit, v: number) => (u === "pct" ? slopeFromPercent(v) : u === "deg" ? (Math.abs(v) < 90 ? slopeFromDegrees(v) : null) : v !== 0 ? slopeFromOneIn(v) : null);

function Find() {
  const get = useShared();
  const here = { key: "m", value: "find" };
  const [val, setVal] = useState(() => get("s", "2", here));
  const [unit, setUnit] = useState<Unit>(() => (["pct", "deg", "n"].includes(get("u", "pct", here)) ? (get("u", "pct", here) as Unit) : "pct"));
  const [known, setKnown] = useState<"run" | "rise">(() => (get("k", "run", here) === "rise" ? "rise" : "run"));
  const [len, setLen] = useState(() => get("l", "30", here));
  const V = parseNumber(val), L = parseNumber(len);
  const s = V !== null ? slopeOf(unit, V) : null;
  const r = s ? s.percent / 100 : NaN;
  const ok = s !== null && L !== null && L !== 0 && !(known === "rise" && r === 0);
  const run = ok ? (known === "run" ? L : L / r) : undefined;
  const rise = ok ? (known === "run" ? L * r : L) : undefined;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <Card title="A slope and one length">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Slope" value={val} onChange={setVal} error={val.trim() && (V === null || !s) ? "Not a usable slope" : null} />
          <Choice<Unit> label="Written as" value={unit} onChange={setUnit} options={[{ value: "pct", label: "Percent" }, { value: "deg", label: "Degrees" }, { value: "n", label: "1 in N" }]} />
          <Choice<"run" | "rise"> label="I know the" value={known} onChange={setKnown} options={[{ value: "run", label: "Run (distance)" }, { value: "rise", label: "Rise (height)" }]} />
          <Field label={known === "run" ? "Run" : "Rise"} value={len} onChange={setLen} error={len.trim() && (L === null || L === 0) ? "Not 0" : null} />
        </div>
        <p className="mt-4 text-[13px] text-slate-600 leading-relaxed">
          For example, the fall of a 30 m drain at 2% is 0.6, and a 0.5 m rise on a 1 in 12 ramp needs 6 m of run.
        </p>
      </Card>
      <Card title="Result">
        <SlopeResult
          s={ok ? s : null}
          rise={rise}
          run={run}
          extra={ok ? [[known === "run" ? "Rise (height change)" : "Run (horizontal distance)", fmt(known === "run" ? rise! : run!, 4)]] : undefined}
          share={{ m: "find", s: val.trim(), u: unit, k: known, l: len.trim() }}
        />
      </Card>
    </div>
  );
}

function Convert() {
  const get = useShared();
  const here = { key: "m", value: "convert" };
  const [pct, setPct] = useState(() => get("p", get("g", "") || get("n", "") ? "" : "2", here));
  const [dg, setDg] = useState(() => get("g", "", here));
  const [n, setN] = useState(() => get("n", "", here));
  const [last, setLast] = useState<"pct" | "deg" | "n">(() => (get("g", "", here) ? "deg" : get("n", "", here) ? "n" : "pct"));
  const P = parseNumber(pct), G = parseNumber(dg), O = parseNumber(n);
  const s =
    last === "pct" && P !== null ? slopeFromPercent(P)
    : last === "deg" && G !== null && Math.abs(G) < 90 ? slopeFromDegrees(G)
    : last === "n" && O !== null && O !== 0 ? slopeFromOneIn(O)
    : null;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <Card title="Type any one">
        <div className="space-y-3">
          <Field label="Percent" value={pct} onChange={(v) => { setPct(v); setLast("pct"); }} />
          <Field label="Degrees" value={dg} onChange={(v) => { setDg(v); setLast("deg"); }} error={last === "deg" && G !== null && Math.abs(G) >= 90 ? "Less than 90°" : null} />
          <Field label="1 in N" value={n} onChange={(v) => { setN(v); setLast("n"); }} hint="e.g. 12 for 1 in 12" />
        </div>
      </Card>
      <Card title="Slope"><SlopeResult s={s} share={{ m: "convert", ...(last === "pct" ? { p: pct.trim() } : last === "deg" ? { g: dg.trim() } : { n: n.trim() }) }} /></Card>
    </div>
  );
}
