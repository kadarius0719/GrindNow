import type { Plan } from "../plan/schema.ts";
import type { z } from "zod";
import type { Range as RangeSchema, LoadSchema, Weekday as WeekdaySchema } from "../plan/schema.ts";

type Range = z.infer<typeof RangeSchema>;
type Load = z.infer<typeof LoadSchema>;
export type Weekday = z.infer<typeof WeekdaySchema>;
export type Units = Plan["profile"]["units"];

export const WEEKDAYS: Weekday[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
export const DAY_NAME: Record<Weekday, string> = {
  mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday",
};
export const todayWeekday = (d = new Date()): Weekday => WEEKDAYS[(d.getDay() + 6) % 7];
export const isoDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const range = (r: Range | undefined) =>
  r === undefined ? "" : typeof r === "number" ? String(r) : r.min === r.max ? String(r.min) : `${r.min}–${r.max}`;
export const rangeMax = (r: Range | undefined) => (r === undefined ? 0 : typeof r === "number" ? r : r.max);

const round = (n: number, step = 1) => Math.round(n / step) * step;
export const weight = (kg: number, units: Units) => (units === "imperial" ? `${round(kg * 2.20462)} lb` : `${round(kg, 0.5)} kg`);
export const height = (cm: number, units: Units) => {
  if (units === "metric") return `${cm} cm`;
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)}′${inches % 12}″`;
};
export const distance = (m: number, units: Units) =>
  units === "imperial"
    ? m >= 1609 ? `${(m / 1609.34).toFixed(1)} mi` : `${round(m * 1.09361)} yd`
    : m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${m} m`;
export const seconds = (s: number) => (s < 60 ? `${s} sec` : s % 60 === 0 ? `${s / 60} min` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
export const durationRange = (r: Range) =>
  typeof r === "number" ? seconds(r) : r.min === r.max ? seconds(r.min) : r.max < 60 ? `${r.min}–${r.max} sec` : `${seconds(r.min)}–${seconds(r.max)}`;
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s % 60)).padStart(2, "0")}`;

export function load(l: Load | undefined, units: Units): string | null {
  if (!l) return null;
  switch (l.type) {
    case "bodyweight": return "Bodyweight";
    case "kg": return weight(l.value, units);
    case "rpe": return `Effort ${l.value}/10`;
    case "rir": return l.value === 0 ? "To failure" : `Leave ${l.value} rep${l.value === 1 ? "" : "s"} in the tank`;
    case "percent-1rm": return `${l.value}% of your max`;
    case "pace": case "text": return l.value;
  }
}

/** Week number of the program for a date (1-based), or null if not started / no start date. */
export function programWeek(plan: Plan, d = new Date()): number | null {
  if (!plan.schedule.startDate) return null;
  const start = new Date(`${plan.schedule.startDate}T00:00:00`);
  const diff = Math.floor((d.getTime() - start.getTime()) / 86_400_000);
  if (diff < 0) return 0;
  return Math.min(plan.schedule.lengthWeeks, Math.floor(diff / 7) + 1);
}

export const GOAL_LABEL: Record<Plan["goals"]["primary"], string> = {
  "lose-fat": "Lose fat", "build-muscle": "Build muscle", "get-stronger": "Get stronger", endurance: "Build endurance",
  "general-fitness": "Get fit", mobility: "Move better", "sport-performance": "Play better", recomposition: "Recomp",
};
