import type { Workout } from "../plan/schema.ts";
import type { Units } from "../lib/format.ts";
import { distance, durationRange, load, range, seconds } from "../lib/format.ts";

type Item = Workout["blocks"][number]["items"][number];

/** "3 × 8–12 each side" */
export function doseText(it: Item, units: Units, opts: { withSets?: boolean; withSide?: boolean } = {}) {
  const sets = range(it.sets);
  const what = it.reps !== undefined ? `${range(it.reps)}${it.durationSec ? ` × ${durationRange(it.durationSec)}` : ""}`
    : it.durationSec !== undefined ? durationRange(it.durationSec)
    : it.distanceM !== undefined ? distance(it.distanceM, units) : "";
  const side = it.perSide && opts.withSide !== false ? " each side" : "";
  return opts.withSets !== false && sets !== "1" ? `${sets} × ${what}${side}` : `${what}${side}`;
}

export function detailBits(it: Item, units: Units) {
  return [load(it.load, units), it.restSec ? `rest ${seconds(it.restSec)}` : null, it.tempo ? `tempo ${it.tempo}` : null].filter(Boolean) as string[];
}

export const FORMAT_LABEL: Record<Workout["blocks"][number]["format"], string> = {
  straight: "One exercise at a time",
  superset: "Superset: alternate these, one set each",
  circuit: "Circuit: go round them in order",
  emom: "Every minute on the minute",
  amrap: "As many rounds as you can",
  intervals: "Intervals",
};
