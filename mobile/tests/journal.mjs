import test from "node:test";
import assert from "node:assert/strict";
import {
  dateKey,
  weeklyJournal,
  blank,
  waterDay,
  streak,
  sleepHistory,
  minutes,
  windowFor,
  offset,
} from "../src/journal.ts";
process.env.TZ = "America/New_York";
const now = +new Date(2026, 2, 8, 12);
test("spring forward uses elapsed time and rejects nonexistent times", () => {
  const n = windowFor(now, "23:00", "07:00");
  assert.equal(n.end - n.start, 7 * 3600000);
  assert.equal(windowFor(now, "02:30", "07:00"), undefined);
  assert.equal(minutes("24:00"), -1);
});
test("sleep overlaps merge, awake and in-bed time excluded", () => {
  const n = windowFor(now, "23:00", "07:00");
  const rows = [
    { ...n, value: 0 },
    { ...n, value: 2 },
    { ...n, value: 3, end: n.end - 3600000 },
    { ...n, value: 1, end: n.end - 3600000 },
    { ...n, start: n.end - 1800000, value: 5 },
  ];
  assert.equal(sleepHistory(rows)[dateKey(now)], 390);
  assert.equal(sleepHistory(rows, 3)[dateKey(now)], 360);
  assert.equal(sleepHistory(rows, 5)[dateKey(now)], 30);
});
test("water totals stay on their local dates and streaks respect gaps", () => {
  const b = blank();
  b.water = [0, 1, 1, 3].map((d) => ({ at: offset(now, -d), ml: 250 }));
  assert.equal(waterDay(b, dateKey(now)), 250);
  assert.equal(streak(b, now, 500), 1);
  assert.equal(streak(b, now, 250), 2);
});

test("weekly coach uses wake date, gives edits priority and preserves missing days", () => {
  const book = blank(),
    key = dateKey(now),
    previous = dateKey(offset(now, -1));
  book.water = [
    { at: now, ml: 250 },
    { at: now, ml: 150 },
  ];
  book.nights[key] = {
    start: now - 3600000,
    end: now,
    awake: 5,
    note: "",
    rating: 2,
  };
  assert.deepEqual(
    weeklyJournal([previous, key], book, { [key]: 123, [previous]: 430 }),
    {
      Water: [undefined, 400],
      Sleep: [430, 55],
    },
  );
  assert.deepEqual(weeklyJournal([key], null, {}), {
    Water: [undefined],
    Sleep: [undefined],
  });
});
