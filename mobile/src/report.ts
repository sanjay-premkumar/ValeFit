export type Values = (number | undefined)[];

export function summarize(values: Values, goal: number) {
  const entries = values
    .slice(-7)
    .filter(
      (v): v is number => v !== undefined && Number.isFinite(v) && v >= 0,
    );
  const recorded = entries.length;
  return {
    recorded,
    met: entries.filter((v) => v >= goal).length,
    average: recorded
      ? Math.round(entries.reduce((a, b) => a + b, 0) / recorded)
      : undefined,
  };
}

export const habits = ["Plan a walk", "Log my drinks", "Wind down"] as const;
export type Habit = (typeof habits)[number];
export type Checks = Record<string, Habit[]>;

export function toggle(checks: Checks, key: string, habit: Habit) {
  const next = { ...checks };
  const list = checks[key] ?? [];
  next[key] = list.includes(habit)
    ? list.filter((h) => h !== habit)
    : [...list, habit];
  if (!next[key].length) delete next[key];
  return next;
}

export function runLength(checks: Checks, newestFirst: string[], habit: Habit) {
  let index = checks[newestFirst[0]]?.includes(habit) ? 0 : 1;
  const start = index;
  while (
    index < newestFirst.length &&
    checks[newestFirst[index]]?.includes(habit)
  )
    index++;
  return index - start;
}
