import { test } from "node:test";
import assert from "node:assert/strict";
import { convertSlope, displaySlopeNumber, measuredSlope, parseSlopeNumber } from "../app/tools/slope-calculator/slopeTool";

test("measured profiles preserve direction and use the actual sloped distance", () => {
  const rising = measuredSlope(3, 4);
  const falling = measuredSlope(-3, 4);
  assert.ok(rising && falling);
  assert.equal(rising.slope.percent, 75);
  assert.equal(falling.slope.percent, -75);
  assert.equal(falling.slope.degrees, -rising.slope.degrees);
  assert.equal(falling.slope.oneIn, rising.slope.oneIn);
  assert.equal(falling.length, 5);
  assert.equal(falling.rise, -3);
  assert.deepEqual(measuredSlope(0, 8), {
    slope: { percent: 0, degrees: 0, oneIn: Infinity }, rise: 0, run: 8, length: 8,
  });
});

test("measurements reject invalid distances and unrepresentable results", () => {
  assert.equal(measuredSlope(2, 0), null);
  assert.equal(measuredSlope(2, -1), null);
  assert.equal(measuredSlope(Infinity, 1), null);
  assert.equal(measuredSlope(1e308, 1e-308), null);
  assert.equal(measuredSlope(Number.MIN_VALUE, 10), null);
  assert.equal(measuredSlope(1.5e308, 1.5e308), null);
});

test("conversion accepts signed grades, angles and ratios and distinguishes level", () => {
  assert.equal(convertSlope("p", "−2.5").slope?.percent, -2.5);
  assert.equal(convertSlope("n", "-40").slope?.percent, -2.5);
  assert.ok(Math.abs((convertSlope("g", "45").slope?.percent ?? 0) - 100) < 1e-10);
  assert.deepEqual(convertSlope("p", "0").slope, { percent: 0, degrees: 0, oneIn: Infinity });
  assert.equal(parseSlopeNumber("−1,500.25"), -1500.25);
});

test("conversion shows errors for invalid input but not for a cleared field", () => {
  assert.deepEqual(convertSlope("p", " "), { slope: null });
  for (const [format, input] of [["p", "bad"], ["g", "90"], ["g", "-90"], ["n", "0"], ["n", "1e-308"]] as const) {
    const result = convertSlope(format, input);
    assert.equal(result.slope, null);
    assert.ok(result.error);
  }
});

test("results do not display tiny slopes as zero or negative zero", () => {
  assert.equal(displaySlopeNumber(-0), "0");
  assert.equal(displaySlopeNumber(-0.000025), "-2.50e-5");
  assert.equal(displaySlopeNumber(1e15), "1.00e+15");
  assert.equal(displaySlopeNumber(60.018747), "60.019");
});
