export const activities = ["Steps", "Distance", "Energy", "Flights"] as const;
export type Activity = (typeof activities)[number];
export type Reading = { start: number; value?: number };
export interface Reader {
  available(): boolean;
  request(): Promise<boolean>;
  totals(metric: Activity, at: number): Promise<Reading[]>;
}
export function display(m: Activity, value?: number) {
  if (value === undefined) return "No data";
  return m === "Distance"
    ? value.toFixed(2) + " km"
    : Math.round(value).toLocaleString("en-US") +
        (m === "Energy" ? " kcal" : "");
}
export async function readWeek(reader: Reader, at: number) {
  const dates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(at);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + i - 6);
    return d.getTime();
  });
  const results = await Promise.all(
    activities.map(async (metric) => {
      try {
        const rows = await reader.totals(metric, at);
        if (
          rows.length !== 7 ||
          rows.some(
            (r, i) =>
              r.start !== dates[i] ||
              (r.value != null && (!Number.isFinite(r.value) || r.value < 0)),
          )
        )
          throw Error();
        return [metric, rows.map((r) => r.value ?? undefined)] as const;
      } catch {
        return [metric, null] as const;
      }
    }),
  );
  return {
    at,
    dates,
    values: Object.fromEntries(results) as Record<
      Activity,
      (number | undefined)[] | null
    >,
  };
}
export type Week = Awaited<ReturnType<typeof readWeek>>;

// A failed query has its own message. Zero is a valid reading.
export function noActivityToday(week: Week) {
  return activities.every((metric) => {
    const readings = week.values[metric];
    return readings !== null && readings[6] === undefined;
  });
}
