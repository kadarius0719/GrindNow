/**
 * Workout mode: one set at a time, big enough to read from the floor.
 * Tap "Done" to log the set; a rest timer follows. Progress is saved on the
 * phone as you go, so closing the app mid-workout loses nothing.
 *
 * Layout: the controls (Previous, Done, Skip) are pinned to the bottom of
 * the screen and the set scrolls above them, so Done is always in reach,
 * even on small phones.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronLeft, ChevronRight, X, Info, Plus, Minus, Play, Pause, RotateCcw } from "lucide-react";
import { useLoadedPlan } from "../lib/plan-context.tsx";
import { buildSteps, type Step } from "../lib/steps.ts";
import {
  cap, clock, distance, durationRange, explainLoad, explainTempo, fromUnits, isoDate, load, rangeMax, seconds,
  toUnits, weightStep, weightUnit, type Units,
} from "../lib/format.ts";
import { store, type LastLift, type SetEntry, type SetLog } from "../lib/store.ts";
import { useCountdown, useStopwatch, cue, unlockSound } from "../lib/timer.ts";
import { doseText, FORMAT_LABEL } from "../components/Prescription.tsx";
import { NotFound } from "./NotFound.tsx";
import { MotionDemo, VideoButton } from "../components/MediaView.tsx";

type SetStep = Extract<Step, { kind: "set" }>;
type TimedStep = Extract<Step, { kind: "timed-block" }>;
type Item = SetStep["item"];

export function SessionScreen() {
  const { id = "" } = useParams();
  const { workout } = useLoadedPlan();
  const w = workout(id);
  if (!w) return <NotFound />;
  return <Session key={w.id} workoutId={w.id} />;
}

/** Sets worth logging a weight for: reps against a load that isn't bodyweight. */
const loggable = (it: Item) =>
  it.reps !== undefined && !!it.load && ["kg", "percent-1rm", "rir", "rpe"].includes(it.load.type);

function Session({ workoutId }: { workoutId: string }) {
  const { workout } = useLoadedPlan();
  const w = workout(workoutId)!;
  const steps = useMemo(() => buildSteps(w), [w]);
  const logKey = `${isoDate()}:${w.id}`;
  const nav = useNavigate();
  const reduce = useReducedMotion();

  const [log, setLog] = useState<SetLog>({});
  const [i, setI] = useState(0);
  const [restLeft, setRestLeft] = useState<number | null>(null);
  const [restTotal, setRestTotal] = useState(60);
  const [entry, setEntry] = useState<SetEntry>({});
  const startedAt = useRef(Date.now());
  const loaded = useRef(false);

  useEffect(() => {
    store.getLog(logKey).then((l) => {
      setLog(l);
      const first = steps.findIndex((s) => !l[s.key]);
      setI(first === -1 ? steps.length : first);
      loaded.current = true;
    });
  }, [logKey, steps]);

  // Keep the screen awake during a workout, where supported.
  useEffect(() => {
    let lock: { release: () => Promise<void> } | undefined;
    (navigator as { wakeLock?: { request: (t: "screen") => Promise<typeof lock> } }).wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
    return () => void lock?.release().catch(() => {});
  }, []);

  // Rest countdown.
  useEffect(() => {
    if (restLeft === null) return;
    if (restLeft <= 0) { cue(true); setRestLeft(null); return; }
    const t = setTimeout(() => setRestLeft((s) => (s === null ? null : s - 1)), 1000);
    return () => clearTimeout(t);
  }, [restLeft]);

  const doneCount = steps.filter((s) => log[s.key]).length;
  const finished = loaded.current && i >= steps.length;
  const step = steps[Math.min(i, steps.length - 1)];

  const complete = async () => {
    const logged = step.kind === "set" && loggable(step.item) && (entry.weightKg !== undefined || entry.reps !== undefined);
    const next = { ...log, [step.key]: logged ? entry : (true as const) };
    setLog(next);
    await store.setLog(logKey, next);
    if (logged && step.kind === "set") await store.setLast(step.item.exerciseId, { ...entry, date: isoDate() });
    navigator.vibrate?.(30);
    if (step.restAfter > 0 && i < steps.length - 1) { setRestTotal(step.restAfter); setRestLeft(step.restAfter); }
    setI((x) => x + 1);
  };

  const showSet = !finished && restLeft === null;

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-app pt-safe">
      {/* Top bar: exit, progress, count */}
      <header className="mx-auto flex w-full max-w-xl items-center gap-3 px-4 py-2 md:max-w-2xl md:pt-6">
        <button aria-label="Leave workout" onClick={() => nav(-1)} className="rounded-full p-2 text-muted"><X size={24} /></button>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--rule)]" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={doneCount} aria-label="Sets done">
          <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
        </div>
        <span className="numerals w-14 text-right text-[20px]">{doneCount}/{steps.length}</span>
      </header>

      <main className="mx-auto flex w-full max-w-xl min-h-0 flex-1 flex-col overflow-y-auto px-5 md:max-w-2xl">
        {finished ? (
          <Finished name={w.name} log={log} steps={steps} minutes={Math.round((Date.now() - startedAt.current) / 60000)} onReview={() => setI(0)} />
        ) : restLeft !== null ? (
          <Rest left={restLeft} total={restTotal} next={step} onSkip={() => setRestLeft(null)} onAdd={() => { setRestTotal((t) => t + 15); setRestLeft((s) => (s ?? 0) + 15); }} />
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.section
              key={step.key}
              initial={reduce ? false : { opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? undefined : { opacity: 0, x: -40 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="flex flex-col pb-6"
            >
              <p className="mt-2 text-[15px] font-semibold text-muted">
                {step.block.title}
                {step.kind === "set" && step.block.format !== "straight" ? `, round ${step.set} of ${step.sets}` : ""}
              </p>
              {step.kind === "set" ? (
                <SetView step={step} saved={log[step.key]} onEntry={setEntry} />
              ) : (
                <TimedBlock step={step} />
              )}
            </motion.section>
          </AnimatePresence>
        )}
      </main>

      {showSet && (
        <footer className="border-t border-rule bg-app pb-safe">
          <div className="mx-auto grid w-full max-w-xl grid-cols-[auto_1fr_auto] items-center gap-3 px-5 pt-3 md:max-w-2xl">
            <button aria-label="Previous" disabled={i === 0} onClick={() => setI((x) => Math.max(0, x - 1))} className="rounded-2xl border border-rule p-4 disabled:opacity-30"><ChevronLeft /></button>
            <button
              onClick={complete}
              className="flex items-center justify-center gap-2 rounded-2xl bg-accent py-4 font-display text-[26px] font-bold text-accent-ink active:scale-[0.98] transition-transform"
            >
              <Check strokeWidth={3} aria-hidden /> {log[step.key] ? "Done again" : "Done"}
            </button>
            <button aria-label="Skip" disabled={i >= steps.length - 1} onClick={() => setI((x) => x + 1)} className="rounded-2xl border border-rule p-4 disabled:opacity-30"><ChevronRight /></button>
          </div>
        </footer>
      )}
    </div>
  );
}

function SetView({ step, saved, onEntry }: { step: SetStep; saved: true | SetEntry | undefined; onEntry: (e: SetEntry) => void }) {
  const { plan, exercise } = useLoadedPlan();
  const units = plan.profile.units;
  const it = step.item;
  const e = exercise(it.exerciseId);
  const l = load(it.load, units);
  const isTimed = it.durationSec !== undefined && it.reps === undefined;
  const isDistance = it.distanceM !== undefined && it.reps === undefined && it.durationSec === undefined;
  const explain = [it.tempo ? explainTempo(it.tempo) : null, explainLoad(it.load)].filter(Boolean) as string[];

  return (
    <>
      <div className="mt-1 flex items-start justify-between gap-3">
        <h1 className="font-display text-[40px] font-bold leading-[0.95]">{e?.name}</h1>
        <Link to={`/exercise/${it.exerciseId}`} aria-label={`How to do ${e?.name}`} className="mt-1 rounded-full border border-rule p-2 text-muted"><Info size={22} /></Link>
      </div>

      {/* The memorable bit: the set, huge. */}
      <p className="mt-4 flex items-baseline gap-3">
        <span className="numerals text-[104px]">{doseText(it, units, { withSets: false, withSide: false })}</span>
        {it.reps !== undefined && <span className="font-display text-[28px] font-bold text-muted">{rangeMax(it.reps) === 1 ? "rep" : "reps"}</span>}
      </p>
      <p className="mt-1 text-[18px] font-semibold">
        {[step.block.format === "straight" && step.sets > 1 ? `Set ${step.set} of ${step.sets}` : null, it.perSide ? "Each side" : null, l ? cap(l) : null, it.tempo ? `Tempo ${it.tempo}` : null]
          .filter(Boolean)
          .join(". ")}
      </p>
      {it.note && <p className="mt-2 text-[16px] text-muted">{it.note}</p>}
      {explain.map((x) => <p key={x} className="mt-1 text-[15px] text-muted">{x}</p>)}

      {isTimed && <SetTimer key={step.key} seconds={rangeMax(it.durationSec)} sides={it.perSide ? 2 : 1} />}
      {isDistance && <DistanceStopwatch key={step.key} label={distance(it.distanceM!, units)} />}
      {loggable(it) && <LiftLog key={step.key} item={it} units={units} saved={saved} onEntry={onEntry} />}

      {e && <MotionDemo media={e.media} className="mt-5 aspect-[2/1]" />}
      {e && <VideoButton media={e.media} className="mt-3" />}

      {e && (
        <ul className="mt-5 space-y-1.5">
          {e.cues.slice(0, 4).map((c) => (
            <li key={c} className="flex gap-3 text-[19px] font-medium">
              <span aria-hidden className="mt-3 h-1 w-3 shrink-0 rounded-full bg-accent" /> {c}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Start/pause button with the time in it. Shared by every clock in workout mode. */
function ClockButton({ running, onToggle, children, label }: { running: boolean; onToggle: () => void; children: ReactNode; label: string }) {
  return (
    <button
      onClick={() => { unlockSound(); onToggle(); }}
      aria-label={label}
      className={`flex items-center gap-3 rounded-2xl border-2 px-5 py-3 font-display text-[22px] font-bold ${running ? "border-fg bg-fg text-[var(--bg)]" : "border-accent-text text-accent-text"}`}
    >
      {running ? <Pause size={22} fill="currentColor" aria-hidden /> : <Play size={22} fill="currentColor" aria-hidden />}
      {children}
    </button>
  );
}

/** Countdown for a timed set ("30 sec", "30 sec each side"). */
function SetTimer({ seconds: total, sides }: { seconds: number; sides: number }) {
  const [side, setSide] = useState(1);
  const [over, setOver] = useState(false);
  const onDone = useCallback(() => {
    cue(side >= sides);
    if (side < sides) setSide((s) => s + 1);
    else setOver(true);
  }, [side, sides]);
  const t = useCountdown(total, onDone);
  // Second side starts by itself so the user doesn't have to reach for the phone.
  const prevSide = useRef(side);
  useEffect(() => { if (side !== prevSide.current) { prevSide.current = side; t.reset(); t.start(); } }, [side, t]);

  const frac = 1 - t.left / Math.max(total, 1);
  return (
    <div className="mt-5 rounded-2xl bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <ClockButton running={t.running} onToggle={t.running ? t.pause : t.start} label={t.running ? "Pause timer" : "Start timer"}>
          <span className="numerals text-[34px]" aria-live="off">{clock(t.left)}</span>
        </ClockButton>
        <div className="text-right text-[15px]">
          {sides > 1 && <p className="font-semibold">Side {side} of {sides}</p>}
          <p className="text-muted">{over ? "Time's up. Tap Done." : t.running ? "Timing" : t.elapsed > 0 ? "Paused" : "Tap to start"}</p>
          {(t.elapsed > 0 || side > 1) && (
            <button onClick={() => { t.reset(); setSide(1); setOver(false); }} className="mt-1 inline-flex items-center gap-1 text-muted underline"><RotateCcw size={14} aria-hidden /> Reset</button>
          )}
        </div>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--rule)]"><div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${frac * 100}%` }} /></div>
      <p className="sr-only" aria-live="polite">{over ? "Time's up" : ""}</p>
    </div>
  );
}

/** Stopwatch for a distance ("2.5 mi"): the time is for the user's own record. */
function DistanceStopwatch({ label }: { label: string }) {
  const sw = useStopwatch();
  return (
    <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-surface p-4">
      <ClockButton running={sw.running} onToggle={sw.running ? sw.pause : sw.start} label={sw.running ? "Pause stopwatch" : "Start stopwatch"}>
        <span className="numerals text-[34px]">{clock(sw.elapsed)}</span>
      </ClockButton>
      <div className="text-right text-[15px] text-muted">
        <p>{sw.running ? `Go ${label}` : sw.elapsed > 0 ? "Paused" : "Start when you set off"}</p>
        {sw.elapsed > 0 && !sw.running && <button onClick={sw.reset} className="mt-1 inline-flex items-center gap-1 underline"><RotateCcw size={14} aria-hidden /> Reset</button>}
      </div>
    </div>
  );
}

/** Weight and reps for this set, prefilled from last time or from the user's max. */
function LiftLog({ item, units, saved, onEntry }: { item: Item; units: Units; saved: true | SetEntry | undefined; onEntry: (e: SetEntry) => void }) {
  const unit = weightUnit(units);
  const pct = item.load?.type === "percent-1rm" ? item.load.value : null;
  const [last, setLast] = useState<LastLift | undefined>();
  const [maxKg, setMaxKg] = useState<number | undefined>();
  const [ready, setReady] = useState(false);
  const [weight, setWeight] = useState<string>("");
  const [reps, setReps] = useState<string>(String(rangeMax(item.reps)));
  const [editMax, setEditMax] = useState(false);
  const [maxText, setMaxText] = useState("");

  useEffect(() => {
    void Promise.all([store.getLast(item.exerciseId), store.getMax(item.exerciseId)]).then(([l, m]) => {
      setLast(l); setMaxKg(m);
      const fromSaved = saved && saved !== true ? saved : undefined;
      const kg = fromSaved?.weightKg ?? (pct && m ? (m * pct) / 100 : undefined) ?? (item.load?.type === "kg" ? item.load.value : undefined) ?? l?.weightKg;
      if (kg !== undefined) setWeight(String(toUnits(kg, units)));
      if (fromSaved?.reps !== undefined) setReps(String(fromSaved.reps));
      setReady(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.exerciseId]);

  useEffect(() => {
    if (!ready) return;
    const w = parseFloat(weight), r = parseInt(reps, 10);
    onEntry({ weightKg: Number.isFinite(w) ? fromUnits(w, units) : undefined, reps: Number.isFinite(r) ? r : undefined });
  }, [weight, reps, ready, units, onEntry]);

  const step = weightStep(units);
  const bump = (d: number) => setWeight((v) => String(Math.max(0, (parseFloat(v) || 0) + d)));
  const saveMax = async () => {
    const v = parseFloat(maxText);
    if (!Number.isFinite(v) || v <= 0) return;
    const kg = fromUnits(v, units);
    await store.setMax(item.exerciseId, kg);
    setMaxKg(kg); setEditMax(false);
    if (pct) setWeight(String(toUnits((kg * pct) / 100, units)));
  };

  return (
    <div className="mt-5 rounded-2xl bg-surface p-4">
      {pct && (
        <div className="mb-3 text-[15px]">
          {maxKg && !editMax ? (
            <p>{pct}% of your {toUnits(maxKg, units, 1)} {unit} max is <strong>{toUnits((maxKg * pct) / 100, units)} {unit}</strong>. <button className="text-muted underline" onClick={() => { setMaxText(String(toUnits(maxKg, units, 1))); setEditMax(true); }}>Change max</button></p>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="max-in" className="font-semibold">Your max for this lift</label>
              <input id="max-in" inputMode="decimal" value={maxText} onChange={(e) => setMaxText(e.target.value)} placeholder={unit} className="w-24 rounded-lg border border-rule bg-app px-3 py-2 text-[17px]" />
              <button onClick={saveMax} className="rounded-lg bg-fg px-3 py-2 font-semibold text-[var(--bg)]">Save</button>
              <p className="w-full text-muted">The heaviest you can lift once. GrindNow works out {pct}% for you.</p>
            </div>
          )}
        </div>
      )}
      <div className="grid grid-cols-[1fr_auto] items-end gap-4">
        <div>
          <label htmlFor="w-in" className="text-[13px] font-semibold text-muted">Weight ({unit})</label>
          <div className="mt-1 flex items-center gap-2">
            <button aria-label={`${step} ${unit} less`} onClick={() => bump(-step)} className="rounded-full border border-rule p-2"><Minus size={18} /></button>
            <input id="w-in" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="0" className="numerals w-20 rounded-lg border border-rule bg-app px-2 py-1.5 text-center text-[28px]" />
            <button aria-label={`${step} ${unit} more`} onClick={() => bump(step)} className="rounded-full border border-rule p-2"><Plus size={18} /></button>
          </div>
        </div>
        <div>
          <label htmlFor="r-in" className="text-[13px] font-semibold text-muted">Reps done</label>
          <input id="r-in" inputMode="numeric" value={reps} onChange={(e) => setReps(e.target.value)} className="numerals mt-1 block w-16 rounded-lg border border-rule bg-app px-2 py-1.5 text-center text-[28px]" />
        </div>
      </div>
      {last?.weightKg !== undefined && (
        <p className="mt-2 text-[14px] text-muted">Last time: {toUnits(last.weightKg, units)} {unit}{last.reps ? ` × ${last.reps}` : ""}</p>
      )}
    </div>
  );
}

/* ---------- EMOM, AMRAP and intervals ---------- */

type Phase = { itemIndex: number; sec: number; round: number; rest?: boolean };

/** The block as a run of phases: one per minute (EMOM), per work/rest piece (intervals), or one long one (AMRAP). */
function phasesFor(step: TimedStep): Phase[] {
  const { block } = step;
  const items = block.items;
  if (block.format === "amrap") return [{ itemIndex: -1, sec: block.timeCapSec ?? 600, round: 1 }];
  if (block.format === "emom") {
    const minutes = Math.max(1, Math.round((block.timeCapSec ?? block.rounds * items.length * 60) / 60));
    return Array.from({ length: minutes }, (_, m) => ({ itemIndex: m % items.length, sec: 60, round: m + 1 }));
  }
  const out: Phase[] = [];
  for (let r = 1; r <= block.rounds; r++)
    items.forEach((it, k) => out.push({ itemIndex: k, sec: rangeMax(it.durationSec) || 60, round: r, rest: k > 0 && items.length === 2 }));
  return out;
}

function TimedBlock({ step }: { step: TimedStep }) {
  const { plan, exercise } = useLoadedPlan();
  const units = plan.profile.units;
  const { block } = step;
  const phases = useMemo(() => phasesFor(step), [step]);
  const total = phases.reduce((s, p) => s + p.sec, 0);
  const sw = useStopwatch();
  const [rounds, setRounds] = useState(0); // AMRAP round counter

  // Which phase are we in?
  let acc = 0, idx = phases.length - 1;
  for (let k = 0; k < phases.length; k++) { if (sw.elapsed < acc + phases[k].sec) { idx = k; break; } acc += phases[k].sec; }
  const over = sw.elapsed >= total;
  const phase = phases[idx];
  const phaseLeft = over ? 0 : acc + phase.sec - sw.elapsed;

  // Beep on every change of phase, and a long one at the end.
  const lastIdx = useRef(idx);
  useEffect(() => {
    if (!sw.running) return;
    if (over) { cue(true); sw.pause(); return; }
    if (idx !== lastIdx.current) cue();
    lastIdx.current = idx;
  }, [idx, over, sw]);

  const current = phase.itemIndex >= 0 ? block.items[phase.itemIndex] : undefined;
  const next = phases[idx + 1];
  const nextItem = next && next.itemIndex >= 0 ? block.items[next.itemIndex] : undefined;
  const what = (it: Item) => `${exercise(it.exerciseId)?.name ?? ""}, ${doseText(it, units, { withSets: false })}`;
  const where =
    block.format === "emom" ? `Minute ${phase.round} of ${phases.length}`
    : block.format === "intervals" ? `Round ${phase.round} of ${block.rounds}`
    : `${rounds} round${rounds === 1 ? "" : "s"} done`;

  return (
    <>
      <h1 className="mt-1 font-display text-[40px] font-bold leading-[0.95]">{FORMAT_LABEL[block.format]}</h1>
      <p className="mt-1 text-[16px] text-muted">
        {block.format === "emom" && "Start each move at the top of the minute and rest for what's left of it."}
        {block.format === "amrap" && `Go round the list as many times as you can in ${seconds(total)}. Tap + Round each time you finish one.`}
        {block.format === "intervals" && `${block.rounds} rounds, ${seconds(total)} in all. GrindNow beeps when it's time to switch.`}
      </p>

      <div className="mt-4 rounded-2xl bg-surface p-4">
        <p className="text-[15px] font-semibold text-muted">{over ? "Finished" : where}</p>
        {current && !over && <p className={`mt-1 font-display text-[26px] font-bold leading-tight ${phase.rest ? "text-muted" : ""}`}>{what(current)}</p>}
        <p className="numerals mt-2 text-[96px]" aria-live="off">{clock(block.format === "amrap" ? Math.max(0, total - sw.elapsed) : phaseLeft)}</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <ClockButton running={sw.running} onToggle={sw.running ? sw.pause : sw.start} label={sw.running ? "Pause" : "Start"}>
            {sw.running ? "Pause" : sw.elapsed > 0 && !over ? "Resume" : "Start"}
          </ClockButton>
          {block.format === "amrap" && (
            <button onClick={() => setRounds((r) => r + 1)} className="rounded-2xl border border-rule px-5 py-3 font-display text-[22px] font-bold">+ Round</button>
          )}
          {sw.elapsed > 0 && (
            <button onClick={() => { sw.reset(); setRounds(0); lastIdx.current = 0; }} className="inline-flex items-center gap-1 text-muted underline"><RotateCcw size={14} aria-hidden /> Reset</button>
          )}
        </div>
        {block.format !== "amrap" && !over && (
          <p className="mt-3 text-[15px] text-muted">
            {nextItem ? <>Next: <strong className="text-fg">{what(nextItem)}</strong></> : "Last one"}
            {" · "}{clock(total - sw.elapsed)} left in all
          </p>
        )}
      </div>

      <ul className="mt-5 divide-y divide-[var(--rule)] border-y border-rule">
        {block.items.map((it, k) => (
          <li key={k} className={`flex items-center justify-between gap-3 py-3 text-[18px] ${current === it && sw.running ? "font-bold" : ""}`}>
            <span>
              <span className="font-semibold">{exercise(it.exerciseId)?.name}</span>
              {it.load && <span className="block text-[14px] text-muted">{cap(load(it.load, units) ?? "")}</span>}
            </span>
            <span className="numerals shrink-0 text-[26px]">{it.durationSec !== undefined && it.reps === undefined ? durationRange(it.durationSec) : doseText(it, units, { withSets: false })}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function Rest({ left, total, next, onSkip, onAdd }: { left: number; total: number; next: Step; onSkip: () => void; onAdd: () => void }) {
  const { exercise } = useLoadedPlan();
  const r = 120, c = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, left / Math.max(total, 1)));
  return (
    <section className="flex flex-1 flex-col items-center pt-6 pb-safe" aria-live="polite">
      <p className="text-[18px] font-semibold text-muted">Rest</p>
      <div className="relative mt-4">
        <svg width="280" height="280" viewBox="0 0 280 280" aria-hidden>
          <circle cx="140" cy="140" r={r} fill="none" stroke="var(--rule)" strokeWidth="18" />
          <circle cx="140" cy="140" r={r} fill="none" stroke="var(--accent-text)" strokeWidth="18" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - frac)} transform="rotate(-90 140 140)" style={{ transition: "stroke-dashoffset 1s linear" }} />
        </svg>
        <span className="numerals absolute inset-0 flex items-center justify-center text-[76px]">{clock(left)}</span>
      </div>
      <p className="mt-6 text-center text-[17px]">
        Next: <strong>{next.kind === "set" ? exercise(next.item.exerciseId)?.name : FORMAT_LABEL[next.block.format]}</strong>
      </p>
      <div className="mt-auto flex w-full gap-3 pt-6">
        <button onClick={onAdd} className="flex flex-1 items-center justify-center gap-1 rounded-2xl border border-rule py-4 font-semibold"><Plus size={18} aria-hidden /> 15 sec</button>
        <button onClick={onSkip} className="flex-[2] rounded-2xl bg-fg py-4 font-display text-[22px] font-bold text-[var(--bg)]">Skip rest</button>
      </div>
      <p className="sr-only">{seconds(left)} left</p>
    </section>
  );
}

function Finished({ name, log, steps, minutes, onReview }: { name: string; log: SetLog; steps: Step[]; minutes: number; onReview: () => void }) {
  const done = steps.filter((s) => log[s.key]).length;
  const lifted = Object.values(log).filter((v) => v !== true && v.weightKg !== undefined).length;
  return (
    <section className="flex flex-1 flex-col justify-center pb-safe text-center">
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-plate-green text-white">
        <Check size={60} strokeWidth={3} aria-hidden />
      </motion.div>
      <h1 className="mt-6 font-display text-[48px] font-bold leading-none">{name} done</h1>
      <p className="mt-3 text-[18px] text-muted">
        {done} of {steps.length} steps done{lifted ? `, ${lifted} weights logged` : ""}{minutes >= 2 ? `, ${minutes} minutes` : ""}.
      </p>
      <Link to="/" className="mx-auto mt-8 w-full rounded-2xl bg-accent py-4 font-display text-[22px] font-bold text-accent-ink">Back to today</Link>
      <button onClick={onReview} className="mt-3 py-2 font-medium text-muted">Go through it again</button>
    </section>
  );
}

