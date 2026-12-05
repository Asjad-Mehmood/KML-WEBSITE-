"use client";

import { useId, useState } from "react";
import { ArrowDownRight, ArrowLeftRight, ArrowRight, ArrowUpRight, MoveDiagonal, Ruler, TestTubeDiagonal } from "lucide-react";
import { Choice, CopyButton, Field } from "@/components/tools/ui";
import { ShareButton, useShared } from "@/components/tools/share";
import type { Slope } from "@/lib/geo/toolMath";
import { convertSlope, displaySlopeNumber, measuredSlope, parseSlopeNumber, type Measurement, type SlopeFormat } from "./slopeTool";

const modes = [
  { value: "riseRun", label: "Rise & run", Icon: MoveDiagonal },
  { value: "levels", label: "Two levels", Icon: Ruler },
  { value: "convert", label: "Convert slope", Icon: ArrowLeftRight },
] as const;

type Mode = (typeof modes)[number]["value"];
type Unit = "" | "m" | "ft";

const riseExample = { rise: "1.5", run: "60" };
const levelsExample = { a: "45.260", b: "44.810", d: "30" };
const conversionExamples = { p: "2", g: "5", n: "-40" };
const formats = [
  { value: "p", label: "Percent grade (%)" },
  { value: "g", label: "Angle (degrees)" },
  { value: "n", label: "Ratio (1 in N)" },
] as const;
const conversionFields = {
  p: { label: "Grade (%)", hint: "Enter a negative grade for a fall, or 0 for level." },
  g: { label: "Angle from horizontal (°)", hint: "Negative angles represent a fall." },
  n: { label: "N in 1 in N", hint: "Enter 40 for a rise of 1 in 40, or −40 for a fall of 1 in 40." },
};
const instructions = {
  riseRun: { title: "Rise and horizontal run", description: "Measure the run along level ground, not along the slope.", formula: "Grade (%) = rise ÷ horizontal run × 100" },
  levels: { title: "Start and end levels", description: "Enter the elevations in the direction you’re measuring.", formula: "Grade (%) = (end level − start level) ÷ horizontal distance × 100" },
  convert: { title: "Convert a known slope", description: "Enter one value to see it as percent, degrees, and a ratio.", formula: "Grade (%) = tan(angle) × 100" },
};

const actionClass = "inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent";

function numberError(input: string, positive = false) {
  if (!input.trim()) return null;
  const value = parseSlopeNumber(input);
  if (value === null) return "Enter a number.";
  return positive && value <= 0 ? "Enter a horizontal distance greater than zero." : null;
}

export default function SlopeClient() {
  const get = useShared();
  const modeName = useId();
  const inputHeading = useId();
  const [mode, setMode] = useState<Mode>(() => {
    const shared = get("m", "riseRun");
    return shared === "levels" || shared === "convert" ? shared : "riseRun";
  });
  const [unit, setUnit] = useState<Unit>(() => {
    const shared = get("u", "");
    return shared === "m" || shared === "ft" ? shared : "";
  });
  const [riseRun, setRiseRun] = useState(() => ({
    rise: get("rise", riseExample.rise, { key: "m", value: "riseRun", isDefault: true }),
    run: get("run", riseExample.run, { key: "m", value: "riseRun", isDefault: true }),
  }));
  const [levels, setLevels] = useState(() => ({
    a: get("a", levelsExample.a, { key: "m", value: "levels" }),
    b: get("b", levelsExample.b, { key: "m", value: "levels" }),
    d: get("d", levelsExample.d, { key: "m", value: "levels" }),
  }));
  const [format, setFormat] = useState<SlopeFormat>(() => {
    const shared = { key: "m", value: "convert" };
    return get("g", "", shared) ? "g" : get("n", "", shared) ? "n" : "p";
  });
  const [conversions, setConversions] = useState(() => {
    const shared = { key: "m", value: "convert" };
    return { p: get("p", format === "p" ? conversionExamples.p : "", shared), g: get("g", "", shared), n: get("n", "", shared) };
  });

  function updateConversion(value: string) {
    setConversions((previous) => ({ ...previous, [format]: value }));
  }

  const current = instructions[mode];
  const direct = mode === "riseRun";
  const start = mode === "levels" ? parseSlopeNumber(levels.a) : null;
  const end = mode === "levels" ? parseSlopeNumber(levels.b) : null;
  const rise = direct ? parseSlopeNumber(riseRun.rise) : start !== null && end !== null ? end - start : null;
  const run = mode === "convert" ? null : parseSlopeNumber(direct ? riseRun.run : levels.d);
  const hasMeasurements = rise !== null && run !== null && run > 0;
  const measurement = hasMeasurements ? measuredSlope(rise, run) : null;
  const converted = mode === "convert" ? convertSlope(format, conversions[format]) : null;
  const slope = converted?.slope ?? measurement?.slope ?? null;
  const share: Record<string, string> = mode === "convert"
    ? { m: mode, [format]: conversions[format].trim() }
    : { m: mode, u: unit, ...(direct ? { rise: riseRun.rise.trim(), run: riseRun.run.trim() } : { a: levels.a.trim(), b: levels.b.trim(), d: levels.d.trim() }) };
  const hasValues = direct ? !!(riseRun.rise || riseRun.run) : mode === "levels" ? !!(levels.a || levels.b || levels.d) : !!conversions[format];

  function loadExample() {
    if (direct) setRiseRun(riseExample);
    else if (mode === "levels") setLevels(levelsExample);
    else updateConversion(conversionExamples[format]);
  }

  function clearInputs() {
    if (direct) setRiseRun({ rise: "", run: "" });
    else if (mode === "levels") setLevels({ a: "", b: "", d: "" });
    else updateConversion("");
  }

  return (
    <div className="space-y-4">
      <fieldset className="min-w-0">
        <legend className="mb-2.5 text-xs font-bold uppercase tracking-[0.14em] text-slate-600">Calculation mode</legend>
        <div className="grid grid-cols-3 gap-1 rounded-2xl border border-slate-200 bg-slate-100 p-1.5 sm:inline-grid sm:gap-1.5">
          {modes.map(({ value, label, Icon }) => (
            <label key={value} className="min-w-0 cursor-pointer">
              <input type="radio" name={modeName} checked={mode === value} onChange={() => setMode(value)} className="peer sr-only" />
              <span className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl border border-transparent px-1 py-1.5 text-center text-xs font-semibold leading-tight text-slate-600 hover:bg-white/70 peer-checked:border-teal-700 peer-checked:bg-white peer-checked:text-teal-900 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-teal-700 sm:flex-row sm:gap-2 sm:px-4 sm:text-sm">
                <Icon size={16} aria-hidden /> {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <section aria-labelledby={inputHeading} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <p className="font-mono text-xs font-semibold tracking-widest text-teal-800">01 / INPUTS</p>
          <h2 id={inputHeading} className="mt-2 text-xl font-bold tracking-tight text-slate-900">{current.title}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{current.description}</p>

          <div className="mt-5 grid gap-4">
            {direct ? (
              <>
                <Field label="Rise (height change)" value={riseRun.rise} onChange={(rise) => setRiseRun({ ...riseRun, rise })} error={numberError(riseRun.rise)} hint="Use a negative value for a fall." />
                <Field label="Run (horizontal distance)" value={riseRun.run} onChange={(run) => setRiseRun({ ...riseRun, run })} error={numberError(riseRun.run, true)} />
              </>
            ) : mode === "levels" ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Start level" value={levels.a} onChange={(a) => setLevels({ ...levels, a })} error={numberError(levels.a)} />
                  <Field label="End level" value={levels.b} onChange={(b) => setLevels({ ...levels, b })} error={numberError(levels.b)} />
                </div>
                <Field label="Horizontal distance" value={levels.d} onChange={(d) => setLevels({ ...levels, d })} error={numberError(levels.d, true)} />
              </>
            ) : (
              <>
                <Choice label="Known slope format" value={format} onChange={setFormat} options={[...formats]} />
                <Field {...conversionFields[format]} value={conversions[format]} onChange={updateConversion} error={converted?.error} />
              </>
            )}
            {mode !== "convert" && (
              <div className="grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-3">
                <Choice label="Distance unit" value={unit} onChange={setUnit} options={[{ value: "", label: "No unit label" }, { value: "m", label: "Metres (m)" }, { value: "ft", label: "Feet (ft)" }]} />
                <p className="text-xs leading-relaxed text-slate-600 sm:pb-1">Use the same unit for all inputs. This only changes the labels.</p>
              </div>
            )}
            {hasMeasurements && !measurement && <p role="status" className="text-sm text-red-700">These measurements are outside the calculator’s numerical range.</p>}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-1 border-t border-slate-100 pt-2">
            <button type="button" onClick={loadExample} className={actionClass}><TestTubeDiagonal size={15} aria-hidden /> Load example</button>
            {mode === "levels" && (
              <button type="button" onClick={() => setLevels({ ...levels, a: levels.b, b: levels.a })} disabled={levels.a === levels.b} className={actionClass}>
                <ArrowLeftRight size={15} aria-hidden /> Swap levels
              </button>
            )}
            <button type="button" onClick={clearInputs} disabled={!hasValues} className={actionClass}>Clear</button>
          </div>
          <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2.5 font-mono text-xs leading-relaxed text-slate-600">{current.formula}</p>
        </section>

        <SlopeResult slope={slope} measurement={measurement} unit={unit} share={share} />
      </div>
    </div>
  );
}

type Direction = "Rising" | "Falling" | "Level";

function SlopeResult({ slope, measurement, unit, share }: { slope: Slope | null; measurement: Measurement | null; unit: Unit; share: Record<string, string> }) {
  const heading = useId();
  const direction: Direction = !slope || slope.percent === 0 ? "Level" : slope.percent > 0 ? "Rising" : "Falling";
  const DirectionIcon = direction === "Rising" ? ArrowUpRight : direction === "Falling" ? ArrowDownRight : ArrowRight;
  const grade = slope ? `${displaySlopeNumber(slope.percent)}%` : "—";
  const distance = (value: number) => `${displaySlopeNumber(value)}${unit ? ` ${unit}` : ""}`;
  const metrics = slope ? [
    { label: "Angle", value: `${displaySlopeNumber(slope.degrees, 4)}°` },
    { label: "Ratio (1 in N)", value: direction === "Level" ? "Level (1 in ∞)" : Number.isFinite(slope.oneIn) ? `1 in ${displaySlopeNumber(slope.oneIn, 2)}` : "Beyond range" },
    ...(measurement ? [
      { label: "Height change", value: distance(measurement.rise) },
      { label: "Slope length", value: distance(measurement.length) },
    ] : []),
  ] : [];
  const copyText = [`Grade: ${grade} (${direction.toLowerCase()})`, ...metrics.map(({ label, value }) => `${label}: ${value}`)].join("\n");

  return (
    <section aria-labelledby={heading} className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="bg-[#102e32] p-4 text-white sm:px-6 sm:pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id={heading} className="font-mono text-xs font-semibold tracking-widest text-teal-200">02 / SLOPE PROFILE</h2>
          {slope && <span className="inline-flex items-center gap-1 rounded-full border border-teal-300/30 bg-teal-950 px-2.5 py-1 text-xs font-semibold text-teal-100"><DirectionIcon size={14} aria-hidden /> {direction}</span>}
        </div>
        <div className="mt-3" aria-live="polite" aria-atomic="true">
          <p className="text-sm text-teal-100">Percent grade</p>
          <p className="mt-0.5 font-mono text-[clamp(1.9rem,7vw,2.9rem)] leading-tight font-bold tracking-tight tabular-nums break-words">{grade}</p>
          {slope && <span className="sr-only">{direction} slope.</span>}
        </div>
        {slope ? <SlopeProfile direction={direction} angle={slope.degrees} run={measurement ? distance(measurement.run) : null} /> : (
          <p className="mt-4 grid min-h-28 place-items-center rounded-xl border border-dashed border-teal-200/40 px-4 text-center text-sm text-teal-50">Enter valid values to see the slope profile and results.</p>
        )}
      </div>

      {slope && (
        <div className="px-4 pt-3 pb-4 sm:px-6">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 pt-1 pb-3 sm:grid-cols-[repeat(auto-fit,minmax(min(100%,7rem),1fr))]">
            {metrics.map(({ label, value }) => (
              <div key={label}>
                <dt className="text-xs font-medium text-slate-600">{label}</dt>
                <dd className="mt-1 font-mono text-sm font-semibold break-words text-slate-900 tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-2 border-t border-slate-100 pt-3">
            <ShareButton title="Slope calculation" params={share} />
            <CopyButton label="Copy results" text={copyText} />
          </div>
        </div>
      )}
    </section>
  );
}

function SlopeProfile({ angle, direction, run }: { angle: number; direction: Direction; run: string | null }) {
  const grid = useId();
  const offset = direction === "Level" ? 0 : 36 + Math.abs(angle) / 90 * 72;
  const startY = 77 + (direction === "Rising" ? offset : -offset) / 2;
  const endY = 154 - startY;

  return (
    <figure className="mt-3">
      <svg viewBox="0 0 500 152" className="h-auto w-full rounded-xl border border-teal-200/20 bg-[#0b2428]" aria-hidden="true">
        <defs>
          <pattern id={grid} width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 H 0 V 24" fill="none" stroke="#8bd3c7" strokeOpacity="0.18" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="500" height="152" fill={`url(#${grid})`} />
        {direction !== "Level" && (
          <>
            <path d={`M 64 ${startY} H 436 V ${endY} Z`} fill="#45c9af" fillOpacity="0.11" />
            <path d={`M 64 ${startY} H 436 V ${endY}`} fill="none" stroke="#9ad6ca" strokeOpacity="0.85" strokeDasharray="5 5" />
          </>
        )}
        <path d={`M 64 ${startY} L 436 ${endY}`} fill="none" stroke="#69e5c4" strokeWidth="3" strokeLinecap="round" />
        <circle cx="64" cy={startY} r="5" fill="#d8fff4" stroke="#0b2428" strokeWidth="2" />
        <circle cx="436" cy={endY} r="5" fill="#d8fff4" stroke="#0b2428" strokeWidth="2" />
        <g fill="#d8fff4" className="font-mono" fontSize="14" letterSpacing="0.5">
          <text x="58" y={startY - 9} textAnchor="end">Start</text>
          <text x="442" y={endY - 9}>End</text>
        </g>
      </svg>
      <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-teal-100">
        <span>{run ? `Horizontal run: ${run}` : "Start → End"}</span>
        <span>Profile sketch · not to scale</span>
      </figcaption>
    </figure>
  );
}
