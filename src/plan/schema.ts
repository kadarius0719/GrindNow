/**
 * GrindNow Plan Format, v1
 *
 * The single contract between the coaching chat session (producer) and the
 * fixed GrindNow app (consumer). The chat emits one JSON document that
 * matches `PlanSchema`; the app validates it with this same schema and
 * renders it. Nothing else crosses the boundary.
 *
 * Rules of thumb for producers (the chat session):
 * - Every cross-reference is by `id` (exerciseId, workoutId, recipeId).
 * - Text fields marked "md" may use a small Markdown subset:
 *   **bold**, *italic*, lists, and links. No HTML.
 * - Media is never hot-linked. See `MediaSchema` for the three allowed kinds.
 * - Units: store canonical metric numbers (kg, cm, g, ml, m, sec). The app
 *   converts to imperial for display when `profile.units === "imperial"`.
 */
import { z } from "zod";

export const PLAN_SCHEMA_VERSION = "1.0" as const;

/* ---------- primitives ---------- */

/** Lowercase slug ids, stable within one plan. e.g. "goblet-squat" */
export const Id = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "ids are lowercase-kebab-case")
  .max(64);

/** Short plain text. */
const Text = (max = 200) => z.string().trim().min(1).max(max);
/** Longer text that may use the Markdown subset described above. */
const Md = (max = 4000) => z.string().trim().min(1).max(max).describe("md");

const IsoDate = z.iso.date(); // YYYY-MM-DD

export const Weekday = z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]);

/** A whole number or an inclusive range, e.g. 8 or {min: 8, max: 12}. */
export const Range = z.union([
  z.number().int().nonnegative(),
  z
    .object({ min: z.number().int().nonnegative(), max: z.number().int().nonnegative() })
    .refine((r) => r.max >= r.min, "max must be >= min"),
]);

/* ---------- media ---------- */

/**
 * Three kinds of media, chosen so the app never fetches anything from the
 * network on its own:
 *  - library:  a key into the exercise image library bundled inside the app
 *              (public-domain free-exercise-db, e.g. "Goblet_Squat/0.jpg").
 *  - embedded: a small image inlined as a data URL (webp/png/jpeg/svg).
 *              Capped at ~150 KB each so a whole plan stays easy to paste.
 *  - external: a link the user can choose to open (e.g. a tutorial video).
 *              Shown as a button marked "opens the web"; never auto-loaded.
 */
export const MediaSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("library"),
    key: z.string().regex(/^[A-Za-z0-9_\-()',.]+\/\d+\.(jpg|png|webp)$/),
    alt: Text(300),
  }),
  z.object({
    kind: z.literal("embedded"),
    dataUrl: z
      .string()
      .regex(/^data:image\/(webp|png|jpeg|svg\+xml);base64,[A-Za-z0-9+/=]+$/)
      .max(200_000),
    alt: Text(300),
    credit: Text(300).optional(),
  }),
  z.object({
    kind: z.literal("external"),
    type: z.enum(["video", "article", "image"]),
    url: z.url({ protocol: /^https$/ }),
    title: Text(200),
    credit: Text(300).optional(),
  }),
]);

export const SourceSchema = z.object({
  title: Text(300),
  url: z.url({ protocol: /^https$/ }),
  accessed: IsoDate.optional(),
});

/* ---------- profile & goals ---------- */

export const ProfileSchema = z.object({
  displayName: Text(60).optional(),
  units: z.enum(["metric", "imperial"]),
  experience: z.enum(["new", "beginner", "intermediate", "advanced"]),
  age: z.number().int().min(1).max(100).optional(),
  heightCm: z.number().min(100).max(250).optional(),
  weightKg: z.number().min(30).max(300).optional(),
  trainingLocation: z.array(z.enum(["home", "gym", "outdoors", "travel"])).min(1),
  equipment: z.array(Text(60)).describe("e.g. 'dumbbells', 'pull-up bar', 'full gym'"),
  daysPerWeek: z.number().int().min(1).max(7),
  sessionMinutes: z.number().int().min(10).max(240),
  limitations: z
    .array(Text(300))
    .default([])
    .describe("injuries, conditions, or movements to avoid, in the user's words"),
  preferences: z.array(Text(300)).default([]),
});

export const GoalSchema = z.object({
  primary: z.enum([
    "lose-fat",
    "build-muscle",
    "get-stronger",
    "endurance",
    "general-fitness",
    "mobility",
    "sport-performance",
    "recomposition",
  ]),
  secondary: z.array(z.string()).default([]),
  why: Md(600).optional().describe("the user's own motivation, shown on the home screen"),
  targets: z
    .array(
      z.object({
        label: Text(120), // "Bodyweight", "5 km run", "Bench press 1RM"
        unit: Text(20), // "kg", "min", "reps"
        start: z.number().optional(),
        target: z.number(),
        byDate: IsoDate.optional(),
      }),
    )
    .default([]),
});

/* ---------- exercises ---------- */

export const ExerciseSchema = z.object({
  id: Id,
  name: Text(120),
  /** Id in the bundled free-exercise-db library, when one matches. */
  libraryId: z.string().max(120).optional(),
  category: z.enum(["strength", "cardio", "mobility", "stretch", "plyometric", "core", "skill"]),
  primaryMuscles: z.array(Text(40)).default([]),
  equipment: z.array(Text(60)).default([]),
  /** 2 to 5 short coaching cues, shown big during a set. */
  cues: z.array(Text(140)).min(1).max(6),
  /** Full how-to steps, shown on the exercise detail page. */
  steps: z.array(Text(400)).default([]),
  commonMistakes: z.array(Text(200)).default([]),
  /** Easier / harder / equipment swaps, by exercise id. */
  swaps: z
    .array(z.object({ exerciseId: Id, reason: z.enum(["easier", "harder", "no-equipment", "injury", "variety"]) }))
    .default([]),
  media: z.array(MediaSchema).max(6).default([]),
});

/* ---------- workouts ---------- */

export const LoadSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("bodyweight") }),
  z.object({ type: z.literal("kg"), value: z.number().nonnegative() }),
  z.object({ type: z.literal("rpe"), value: z.number().min(1).max(10) }),
  z.object({ type: z.literal("rir"), value: z.number().int().min(0).max(6) }),
  z.object({ type: z.literal("percent-1rm"), value: z.number().min(10).max(110) }),
  z.object({ type: z.literal("pace"), value: Text(40) }), // "conversational", "5:30/km"
  z.object({ type: z.literal("text"), value: Text(120) }),
]);

export const PrescriptionSchema = z
  .object({
    exerciseId: Id,
    sets: Range.default(1),
    /** Use reps OR durationSec OR distanceM (or reps + duration for holds). */
    reps: Range.optional(),
    durationSec: Range.optional(),
    distanceM: z.number().positive().optional(),
    perSide: z.boolean().default(false),
    load: LoadSchema.optional(),
    restSec: z.number().int().min(0).max(600).optional(),
    tempo: z
      .string()
      .regex(/^[0-9X]{4}$/)
      .optional()
      .describe("eccentric-pause-concentric-pause, e.g. 3010"),
    note: Text(200).optional(),
  })
  .refine(
    (p) => p.reps !== undefined || p.durationSec !== undefined || p.distanceM !== undefined,
    "a prescription needs reps, durationSec, or distanceM",
  );

export const BlockSchema = z.object({
  title: Text(60), // "Warm-up", "Main lift", "Finisher", "Cool-down"
  format: z.enum(["straight", "superset", "circuit", "emom", "amrap", "intervals"]),
  rounds: z.number().int().min(1).max(20).default(1),
  /** For emom/amrap/intervals: total block time. */
  timeCapSec: z.number().int().positive().optional(),
  restBetweenRoundsSec: z.number().int().min(0).max(600).optional(),
  items: z.array(PrescriptionSchema).min(1),
});

export const WorkoutSchema = z.object({
  id: Id,
  name: Text(80), // "Upper A", "Easy run + core"
  focus: Text(120),
  estMinutes: z.number().int().min(5).max(240),
  intensity: z.enum(["easy", "moderate", "hard"]),
  blocks: z.array(BlockSchema).min(1),
  notes: Md(1000).optional(),
});

/* ---------- schedule & progression ---------- */

export const ScheduleDaySchema = z.object({
  day: Weekday,
  /** null = rest day. */
  workoutId: Id.nullable(),
  /** Optional light activity on rest days, e.g. "30 min walk". */
  restDayActivity: Text(120).optional(),
});

export const ScheduleSchema = z.object({
  startDate: IsoDate.optional(),
  lengthWeeks: z.number().int().min(1).max(52),
  week: z.array(ScheduleDaySchema).length(7),
  /** How to progress over the program, week by week or as a rule. */
  progression: z
    .array(z.object({ weeks: Text(40), instruction: Md(600) })) // weeks: "1-2", "3", "deload 5"
    .default([]),
});

/* ---------- nutrition ---------- */

export const MacroSchema = z.object({
  kcal: z.number().int().min(0).max(10000),
  proteinG: z.number().min(0),
  carbsG: z.number().min(0),
  fatG: z.number().min(0),
  fiberG: z.number().min(0).optional(),
});

export const RecipeSchema = z.object({
  id: Id,
  title: Text(120),
  summary: Text(300).optional(),
  servings: z.number().int().min(1).max(20),
  prepMin: z.number().int().min(0),
  cookMin: z.number().int().min(0),
  tags: z.array(Text(30)).default([]), // "high-protein", "vegetarian", "meal-prep"
  perServing: MacroSchema.optional(),
  ingredients: z
    .array(
      z.object({
        item: Text(120),
        quantity: z.number().positive().optional(),
        unit: Text(20).optional(), // g, ml, tbsp, piece
        note: Text(120).optional(),
      }),
    )
    .min(1),
  steps: z.array(Text(500)).min(1),
  media: z.array(MediaSchema).max(3).default([]),
  source: SourceSchema.optional(),
});

export const MealSchema = z.object({
  slot: z.enum(["breakfast", "lunch", "dinner", "snack", "pre-workout", "post-workout"]),
  recipeId: Id.optional(),
  description: Text(300), // always present so the app can render without a recipe
  approx: MacroSchema.partial().optional(),
});

export const NutritionSchema = z.object({
  approach: Md(1200), // "Modest deficit, protein first, no foods off limits."
  dailyTargets: MacroSchema.extend({ waterL: z.number().min(0).max(10).optional() }),
  restDayTargets: MacroSchema.partial().optional(),
  guidelines: z.array(Text(300)).default([]),
  /** Sample days, not a rigid diet. The app shows them as swipeable cards. */
  sampleDays: z
    .array(z.object({ label: Text(60), meals: z.array(MealSchema).min(1) }))
    .default([]),
  groceryList: z
    .array(z.object({ section: Text(40), items: z.array(Text(120)).min(1) }))
    .default([]),
  supplements: z
    .array(z.object({ name: Text(80), dose: Text(80), timing: Text(80).optional(), note: Text(300).optional() }))
    .default([]),
});

/* ---------- the plan ---------- */

export const DEFAULT_DISCLAIMER =
  "This plan is general guidance, not medical advice. Check with a professional before starting if you have any health conditions, and stop any exercise that causes pain.";

export const PlanSchema = z
  .object({
    $schema: z.string().optional(),
    schemaVersion: z.literal(PLAN_SCHEMA_VERSION),
    /** Random id so the app can tell a new plan from an update. */
    planId: z.string().regex(/^[A-Za-z0-9_-]{8,40}$/),
    createdAt: z.iso.datetime({ offset: true }),
    title: Text(80), // "12-Week Strength Base"
    summary: Md(800),
    /** Optional brand accent for this plan, so a regenerated plan feels new. */
    theme: z
      .object({
        accent: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
        mode: z.enum(["system", "light", "dark"]).default("system"),
      })
      .default({ mode: "system" }),
    profile: ProfileSchema,
    goals: GoalSchema,
    schedule: ScheduleSchema,
    workouts: z.array(WorkoutSchema).min(1),
    exercises: z.array(ExerciseSchema).min(1),
    nutrition: NutritionSchema.optional(),
    recipes: z.array(RecipeSchema).default([]),
    tips: z.array(z.object({ title: Text(80), body: Md(1500) })).default([]),
    sources: z.array(SourceSchema).default([]),
    disclaimer: Md(600).default(DEFAULT_DISCLAIMER),
  })
  .superRefine((plan, ctx) => {
    // Unique ids and resolvable cross-references.
    const dupes = (ids: string[]) => ids.filter((id, i) => ids.indexOf(id) !== i);
    const exIds = new Set(plan.exercises.map((e) => e.id));
    const woIds = new Set(plan.workouts.map((w) => w.id));
    const rcIds = new Set(plan.recipes.map((r) => r.id));

    for (const [name, ids] of [
      ["exercises", plan.exercises.map((e) => e.id)],
      ["workouts", plan.workouts.map((w) => w.id)],
      ["recipes", plan.recipes.map((r) => r.id)],
    ] as const) {
      for (const d of dupes(ids)) ctx.addIssue({ code: "custom", path: [name], message: `duplicate id "${d}"` });
    }

    const days = plan.schedule.week.map((d) => d.day);
    for (const d of dupes(days)) ctx.addIssue({ code: "custom", path: ["schedule", "week"], message: `day "${d}" listed twice` });

    plan.schedule.week.forEach((d, i) => {
      if (d.workoutId && !woIds.has(d.workoutId))
        ctx.addIssue({ code: "custom", path: ["schedule", "week", i, "workoutId"], message: `unknown workout "${d.workoutId}"` });
    });

    plan.workouts.forEach((w, wi) =>
      w.blocks.forEach((b, bi) =>
        b.items.forEach((it, ii) => {
          if (!exIds.has(it.exerciseId))
            ctx.addIssue({
              code: "custom",
              path: ["workouts", wi, "blocks", bi, "items", ii, "exerciseId"],
              message: `unknown exercise "${it.exerciseId}"`,
            });
        }),
      ),
    );

    plan.exercises.forEach((e, ei) =>
      e.swaps.forEach((s, si) => {
        if (!exIds.has(s.exerciseId))
          ctx.addIssue({ code: "custom", path: ["exercises", ei, "swaps", si, "exerciseId"], message: `unknown exercise "${s.exerciseId}"` });
      }),
    );

    plan.nutrition?.sampleDays.forEach((d, di) =>
      d.meals.forEach((m, mi) => {
        if (m.recipeId && !rcIds.has(m.recipeId))
          ctx.addIssue({ code: "custom", path: ["nutrition", "sampleDays", di, "meals", mi, "recipeId"], message: `unknown recipe "${m.recipeId}"` });
      }),
    );
  });

export type Plan = z.infer<typeof PlanSchema>;
export type PlanInput = z.input<typeof PlanSchema>;
export type Exercise = z.infer<typeof ExerciseSchema>;
export type Workout = z.infer<typeof WorkoutSchema>;
export type Recipe = z.infer<typeof RecipeSchema>;
export type Media = z.infer<typeof MediaSchema>;

/** Parse anything the user pasted/imported. Returns friendly errors. */
export function parsePlan(input: unknown) {
  const r = PlanSchema.safeParse(input);
  if (r.success) return { ok: true as const, plan: r.data };
  return { ok: false as const, errors: z.prettifyError(r.error) };
}
