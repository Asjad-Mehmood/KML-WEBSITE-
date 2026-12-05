import { test } from "node:test";
import assert from "node:assert/strict";
import { fmtChainage, forms, levelsAlong, nextGivens, parseChainage, solveSlope } from "@/lib/geo/slopeSolve";

const near = (a: number | undefined, b: number, tol = 1e-9) => assert.ok(a !== undefined && Math.abs(a - b) < tol, `${a} ≈ ${b}`);
const ok = (v: ReturnType<typeof solveSlope>) => {
  assert.ok(v && typeof v === "object", `solved: ${v}`);
  return v;
};

test("rise and run", () => {
  const s = ok(solveSlope({ rise: 1.5, run: 60 }));
  near(s.r, 0.025);
  near(s.len, Math.hypot(1.5, 60));
  near(forms(s.r).pct, 2.5);
  near(forms(s.r).oneIn, 40);
});

test("a steepness and one length, each way round", () => {
  near(ok(solveSlope({ pct: 2, run: 30 })).rise, 0.6);
  near(ok(solveSlope({ oneIn: 12, rise: 0.5 })).run, 6);
  near(ok(solveSlope({ pitch: 6, run: 4 })).rise, 2);
  const d = ok(solveSlope({ deg: 45, len: Math.SQRT2 }));
  near(d.run, 1);
  near(d.rise, 1);
  near(ok(solveSlope({ pct: -1.5, run: 30 })).rise, -0.45);
});

test("two lengths without a steepness", () => {
  near(ok(solveSlope({ rise: 3, len: 5 })).run, 4);
  near(ok(solveSlope({ run: 4, len: 5 })).rise, 3);
  near(ok(solveSlope({ rise: -3, len: 5 })).r, -0.75);
});

test("only a steepness gives the other forms", () => {
  const s = ok(solveSlope({ deg: 45 }));
  near(forms(s.r).pct, 100, 1e-9);
  near(forms(s.r).pitch, 12, 1e-9);
  assert.equal(s.run, undefined);
});

test("impossible inputs say why", () => {
  assert.equal(typeof solveSlope({ rise: 6, len: 5 }), "string");
  assert.equal(typeof solveSlope({ run: 5, len: 4 }), "string");
  assert.equal(typeof solveSlope({ deg: 90 }), "string");
  assert.equal(typeof solveSlope({ pct: 2, rise: -1 }), "string");
  assert.equal(typeof solveSlope({ run: 0, rise: 1 }), "string");
  assert.equal(solveSlope({ rise: 1 }), null);
});

test("givens: two at most, one steepness at most, newest wins", () => {
  assert.deepEqual(nextGivens(["rise", "run"], "pct"), ["run", "pct"]);
  assert.deepEqual(nextGivens(["pct", "run"], "deg"), ["run", "deg"]);
  assert.deepEqual(nextGivens(["rise", "run"], "rise"), ["run", "rise"]);
  assert.deepEqual(nextGivens([], "oneIn"), ["oneIn"]);
});

test("chainages", () => {
  assert.equal(fmtChainage(1234.5, 1), "1+234.5");
  assert.equal(fmtChainage(20, 0), "0+020");
  assert.equal(parseChainage("1+020"), 1020);
  assert.equal(parseChainage("250.5"), 250.5);
  assert.equal(parseChainage("abc"), null);
  const rows = levelsAlong(1000, 102.5, 1050, 20, -0.015);
  assert.deepEqual(rows.map((r) => r.ch), [1000, 1020, 1040, 1050]);
  near(rows[3].level, 102.5 - 0.75);
  const back = levelsAlong(100, 10, 60, 20, 0.01);
  assert.deepEqual(back.map((r) => r.ch), [100, 80, 60]);
  near(back[2].level, 10.4);
});
