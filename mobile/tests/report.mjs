import test from "node:test";
import assert from "node:assert/strict";
import { summarize, toggle, runLength } from "../src/report.ts";
import rules from "../src/coach.json" with { type: "json" };

test("missing values are excluded but zero counts", () => {
  assert.deepEqual(summarize([undefined, 0, 100, 200, NaN, -1], 100), {
    met: 2,
    recorded: 3,
    average: 100,
  });
  assert.equal(summarize([], 10).average, undefined);
  assert.equal(summarize(Array(8).fill(1), 1).met, 7);
});
test("every possible week selects an offline tip", () => {
  for (const metric of ["Steps", "Water", "Sleep"]) {
    for (let n = 0; n <= 7; n++)
      for (let m = 0; m <= n; m++) assert.ok(rules[metric][n][m].tip.length);
  }
});
test("habit undo, missing days and yesterday grace", () => {
  const h = "Plan a walk",
    days = ["d", "c", "b", "a"];
  const old = toggle({}, "a", h);
  const recent = toggle(toggle(old, "b", h), "c", h);
  assert.equal(runLength(recent, days, h), 3);
  assert.equal(runLength(toggle(recent, "b", h), days, h), 1);
  assert.equal(runLength(toggle(recent, "d", h), days, h), 4);
  assert.deepEqual(toggle(old, "a", h), {});
  assert.equal(runLength(old, days, h), 0);
});
