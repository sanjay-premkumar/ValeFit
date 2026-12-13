export type Reading = { start: number; end: number; value: number };
export type Night = {
  start: number;
  end: number;
  awake: number;
  rating: number;
  note: string;
};
export type Book = {
  checks?: import("./report").Checks;
  water: { at: number; ml: number }[];
  nights: Record<string, Night>;
  timer?: number;
  weight: Record<string, number>;
  height?: number;
  alarm?: number;
  extra?: boolean;
};
export const blank = (): Book => ({ water: [], nights: {}, weight: {} });
export const pad = (x: number) => String(x).padStart(2, "0");
export function dateKey(t: number) {
  const d = new Date(t);
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
}
export function offset(t: number, n: number) {
  const d = new Date(t);
  d.setDate(d.getDate() + n);
  return +d;
}
export function clock(t: number) {
  const d = new Date(t);
  return pad(d.getHours()) + ":" + pad(d.getMinutes());
}
export function minutes(s: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(s)
    ? Number(s.slice(0, 2)) * 60 + Number(s.slice(3))
    : -1;
}
export function windowFor(t: number, start: string, end: string) {
  const a = minutes(start),
    b = minutes(end);
  if (a < 0 || b < 0 || a === b) return;
  const from = new Date(offset(t, a > b ? -1 : 0)),
    to = new Date(t);
  from.setHours(Math.floor(a / 60), a % 60, 0, 0);
  to.setHours(Math.floor(b / 60), b % 60, 0, 0);
  if (clock(+from) !== start || clock(+to) !== end) return;
  return { start: +from, end: +to };
}
export function duration(n: Night) {
  return Math.round((n.end - n.start) / 60000) - n.awake;
}
// Merge overlapping asleep intervals, then group adjacent stages into nights by wake date.
export function sleepHistory(rows: Reading[], stage?: number) {
  const sorted = rows
    .filter((r) => [1, 3, 4, 5].includes(r.value) && r.end > r.start)
    .sort((a, b) => a.start - b.start);
  const nights: Record<string, number> = {};
  let last = 0,
    total = 0,
    stageEnd = 0;
  function flush() {
    if (total) {
      const k = dateKey(last);
      nights[k] = (nights[k] || 0) + Math.round(total / 60000);
      total = 0;
    }
  }
  for (const r of sorted) {
    if (r.start - last > 90 * 60000) flush();
    if (stage === undefined || r.value === stage) {
      total += Math.max(0, r.end - Math.max(stageEnd, r.start));
      stageEnd = Math.max(stageEnd, r.end);
    }
    last = Math.max(last, r.end);
  }
  flush();
  return nights;
}
export function waterDay(b: Book, k: string) {
  return b.water
    .filter((w) => dateKey(w.at) === k)
    .reduce((sum, w) => sum + w.ml, 0);
}
export function streak(b: Book, t: number, target: number) {
  let count = 0;
  const initial = waterDay(b, dateKey(t)) >= target ? 0 : 1;
  for (let i = initial; i <= b.water.length; i++) {
    if (waterDay(b, dateKey(offset(t, -i))) < target) break;
    count++;
  }
  return count;
}

// Manual water only. Imported drinks may duplicate entries from this journal.
export function weeklyJournal(
  dates: string[],
  book: Book | null,
  imported: Record<string, number>,
) {
  const drinks = new Map<string, number>();
  for (const entry of book?.water ?? []) {
    const key = dateKey(entry.at);
    drinks.set(key, (drinks.get(key) ?? 0) + entry.ml);
  }
  return {
    Water: dates.map((key) => drinks.get(key)),
    Sleep: dates.map((key) =>
      book?.nights[key] ? duration(book.nights[key]) : imported[key],
    ),
  };
}
