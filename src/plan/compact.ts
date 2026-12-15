/**
 * Compact plan encoding for links (format "z", v2).
 *
 * A plan link carries the whole plan after the `#`, so every byte counts.
 * Before compressing, `packPlan` removes what the app can rebuild by itself:
 *
 *  1. Defaults: `sets: 1`, `perSide: false`, `rounds: 1`, empty lists, the
 *     default theme and disclaimer. The schema puts them back on import.
 *  2. Standard library photos: `{kind: "library", key: "<libraryId>/0.jpg",
 *     alt: "<name>, start position"}` becomes the number 0 (1 for the end
 *     position). These are rebuilt from the exercise's `libraryId` and `name`.
 *  3. Key names: every schema key becomes a short code (KEYS below).
 *
 * `unpackPlan` reverses all three. Keys that aren't in KEYS pass through
 * unchanged, so the format never loses data.
 *
 * KEYS is a frozen wire format: never reorder or remove entries, only append.
 */
import { DEFAULT_DISCLAIMER } from "./schema.ts";

const KEYS = [
  // plan
  "$schema", "schemaVersion", "planId", "createdAt", "title", "summary", "theme", "accent", "mode",
  "profile", "goals", "schedule", "workouts", "exercises", "nutrition", "recipes", "tips", "sources", "disclaimer",
  // profile & goals
  "displayName", "units", "experience", "age", "heightCm", "weightKg", "trainingLocation", "equipment",
  "daysPerWeek", "sessionMinutes", "limitations", "preferences", "primary", "secondary", "why", "targets",
  "label", "unit", "start", "target", "byDate",
  // exercises & media
  "id", "name", "libraryId", "category", "primaryMuscles", "cues", "steps", "commonMistakes", "swaps", "reason",
  "media", "kind", "key", "alt", "dataUrl", "credit", "type", "url",
  // workouts
  "exerciseId", "sets", "reps", "min", "max", "durationSec", "distanceM", "perSide", "load", "value", "restSec",
  "tempo", "note", "format", "rounds", "timeCapSec", "restBetweenRoundsSec", "items", "focus", "estMinutes",
  "intensity", "blocks", "notes",
  // schedule
  "day", "workoutId", "restDayActivity", "startDate", "lengthWeeks", "week", "progression", "weeks", "instruction",
  // nutrition & recipes
  "kcal", "proteinG", "carbsG", "fatG", "fiberG", "waterL", "approach", "dailyTargets", "restDayTargets",
  "guidelines", "sampleDays", "meals", "slot", "recipeId", "description", "approx", "groceryList", "section",
  "supplements", "dose", "timing", "servings", "prepMin", "cookMin", "tags", "perServing", "ingredients", "item",
  "quantity", "source", "accessed", "body",
] as const;

/** Index → code: A..Z, then Aa..Zz. Schema keys all start lowercase (or $), so codes never collide. */
const code = (i: number) =>
  i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(65 + Math.floor(i / 26) - 1) + String.fromCharCode(97 + (i % 26));
const TO_CODE = new Map<string, string>(KEYS.map((k, i) => [k, code(i)]));
const FROM_CODE = new Map<string, string>(KEYS.map((k, i) => [code(i), k]));

const POSITION = ["start", "end"] as const;

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
type Obj = { [k: string]: Json };
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

function renameKeys(v: Json, map: Map<string, string>): Json {
  if (Array.isArray(v)) return v.map((x) => renameKeys(x, map));
  if (!isObj(v)) return v;
  const out: Obj = {};
  for (const [k, x] of Object.entries(v)) out[map.get(k) ?? k] = renameKeys(x, map);
  return out;
}

/** Drops values the schema fills back in on import. */
function dropDefaults(v: Json, parentKey = ""): Json | undefined {
  if (Array.isArray(v)) {
    if (v.length === 0) return undefined;
    return v.map((x) => dropDefaults(x, parentKey) ?? null);
  }
  if (!isObj(v)) return v;
  const out: Obj = {};
  for (const [k, x] of Object.entries(v)) {
    if (k === "$schema") continue;
    if ((k === "sets" || k === "rounds") && x === 1) continue;
    if (k === "perSide" && x === false) continue;
    if (k === "theme" && isObj(x) && Object.keys(x).length === 1 && x.mode === "system") continue;
    if (k === "disclaimer" && x === DEFAULT_DISCLAIMER && parentKey === "") continue;
    const y = dropDefaults(x, k);
    if (y !== undefined) out[k] = y;
  }
  return out;
}

const stdAlt = (name: string, n: number) => `${name}, ${POSITION[n]} position`;

function forEachExercise(plan: Obj, fn: (e: Obj) => void) {
  const list = plan.exercises;
  if (Array.isArray(list)) list.forEach((e) => isObj(e) && fn(e));
}

/** Standard library photos → 0 / 1. */
function shrinkMedia(plan: Obj) {
  forEachExercise(plan, (e) => {
    if (!Array.isArray(e.media) || typeof e.libraryId !== "string" || typeof e.name !== "string") return;
    const { libraryId, name } = e;
    e.media = e.media.map((m) => {
      if (!isObj(m) || m.kind !== "library" || Object.keys(m).length !== 3) return m;
      const n = POSITION.findIndex((_, i) => m.key === `${libraryId}/${i}.jpg` && m.alt === stdAlt(name, i));
      return n >= 0 ? n : m;
    });
  });
}
function growMedia(plan: Obj) {
  forEachExercise(plan, (e) => {
    if (!Array.isArray(e.media)) return;
    const { libraryId, name } = e;
    e.media = e.media.map((m) =>
      typeof m === "number" && typeof libraryId === "string" && typeof name === "string"
        ? { kind: "library", key: `${libraryId}/${m}.jpg`, alt: stdAlt(name, m) }
        : m,
    );
  });
}

/** Plan JSON (any valid plan) → smaller JSON value with the same meaning. */
export function packPlan(plan: unknown): Json {
  const copy = dropDefaults(JSON.parse(JSON.stringify(plan)) as Json) as Obj;
  shrinkMedia(copy);
  return renameKeys(copy, TO_CODE);
}

/** Reverses `packPlan`. The result still needs `parsePlan()` to restore defaults. */
export function unpackPlan(packed: unknown): unknown {
  const plan = renameKeys(packed as Json, FROM_CODE);
  if (isObj(plan)) growMedia(plan);
  return plan;
}
