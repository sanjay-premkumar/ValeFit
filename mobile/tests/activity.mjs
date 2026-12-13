import { test } from "node:test";
import assert from "node:assert/strict";
import { display, readWeek, noActivityToday } from "../src/activity.ts";
process.env.TZ = "America/New_York";
const at = new Date(2026, 2, 11, 13).getTime();
const days = Array.from({ length: 7 }, (_, i) => ({
  start: new Date(2026, 2, 5 + i).getTime(),
  value: i,
}));
test("calendar buckets survive the spring clock change", async () => {
  const week = await readWeek({ totals: async () => days }, at);
  assert.deepEqual(
    week.dates,
    days.map((d) => d.start),
  );
  assert.equal(week.dates[4] - week.dates[3], 23 * 3600000);
  assert.equal(week.values.Steps[6], 6);
});
test("missing and recorded zero are distinct, and failures stay isolated", async () => {
  const week = await readWeek(
    {
      totals: async (m) => {
        if (m === "Energy") throw Error();
        if (m === "Flights") return days.slice(1);
        if (m === "Distance") return days.map((d) => ({ ...d, value: -1 }));
        return days.map((d, i) => (i === 1 ? { start: d.start } : d));
      },
    },
    at,
  );
  assert.equal(week.values.Energy, null);
  assert.equal(week.values.Flights, null);
  assert.equal(week.values.Distance, null);
  assert.equal(display("Steps", week.values.Steps[0]), "0");
  assert.equal(display("Steps", week.values.Steps[1]), "No data");
});
test("unreadable data never becomes sample activity", async () => {
  const w = await readWeek(
    { totals: async () => days.map(({ start }) => ({ start })) },
    at,
  );
  assert.ok(w.values.Steps.every((x) => x === undefined));
  assert.equal(display("Distance", 3.141), "3.14 km");
  assert.equal(display("Energy", 123.2), "123 kcal");
});
test("Home only shows the empty notice when all four queries succeed without readings today", async () => {
  const empty = days.map(({ start }) => ({ start }));
  const week = await readWeek({
    totals: async (metric) => metric === "Flights" ? empty : days,
  }, at);
  assert.equal(noActivityToday(week), false);
  for (const values of Object.values(week.values)) values[6] = undefined;
  assert.equal(noActivityToday(week), true);
  week.values.Steps[6] = 0;
  assert.equal(noActivityToday(week), false);
  week.values.Steps = null;
  assert.equal(noActivityToday(week), false);
});
