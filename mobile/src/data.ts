export const metrics = ["Steps", "Water", "Sleep"] as const;
export type Metric = (typeof metrics)[number];
export const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const sample: Record<Metric, number[]> = {
  Steps: [4100, 5800, 3700, 7300, 5600, 8200, 6420],
  Water: [1250, 1750, 1000, 2250, 1500, 2000, 1500],
  Sleep: [425, 395, 450, 400, 470, 510, 435],
};
export const limits = {
  Steps: [500, 50000, 500],
  Water: [250, 5000, 250],
  Sleep: [60, 720, 15],
};
export const defaults = {
  name: "",
  theme: "System",
  ready: false,
  goals: { Steps: 8000, Water: 2000, Sleep: 480 },
  water: 1500,
  sleep: 435,
};
export type Preferences = typeof defaults;
export function format(key: Metric, n: number) {
  if (key === "Steps") return Math.round(n).toLocaleString("en-US");
  if (key === "Water") return +(n / 1000).toFixed(2) + " L";
  return Math.floor(n / 60) + "h " + (n % 60) + "m";
}
