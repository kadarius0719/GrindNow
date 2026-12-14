/**
 * Turns a workout's blocks into the ordered list of steps the user taps
 * through in workout mode, following how each block format is performed.
 */
import type { Workout } from "../plan/schema.ts";
import { rangeMax } from "./format.ts";

type Block = Workout["blocks"][number];
type Item = Block["items"][number];

export type Step =
  | { kind: "set"; key: string; blockIndex: number; block: Block; item: Item; set: number; sets: number; restAfter: number }
  | { kind: "timed-block"; key: string; blockIndex: number; block: Block; restAfter: number };

export function buildSteps(w: Workout): Step[] {
  const steps: Step[] = [];
  w.blocks.forEach((block, bi) => {
    if (block.format === "emom" || block.format === "amrap" || block.format === "intervals") {
      steps.push({ kind: "timed-block", key: `${bi}`, blockIndex: bi, block, restAfter: 0 });
      return;
    }
    if (block.format === "straight") {
      block.items.forEach((item, ii) => {
        const sets = rangeMax(item.sets) || 1;
        for (let s = 1; s <= sets; s++)
          steps.push({ kind: "set", key: `${bi}-${ii}-${s}`, blockIndex: bi, block, item, set: s, sets, restAfter: s < sets ? item.restSec ?? 60 : 0 });
      });
      return;
    }
    // superset / circuit: go round the items, `rounds` times.
    const rounds = Math.max(block.rounds, ...block.items.map((i) => rangeMax(i.sets)));
    for (let r = 1; r <= rounds; r++) {
      block.items.forEach((item, ii) => {
        const last = ii === block.items.length - 1;
        const rest = last ? (r < rounds ? block.restBetweenRoundsSec ?? 60 : 0) : item.restSec ?? (block.format === "superset" ? 0 : 15);
        steps.push({ kind: "set", key: `${bi}-${ii}-${r}`, blockIndex: bi, block, item, set: r, sets: rounds, restAfter: rest });
      });
    }
  });
  return steps;
}
