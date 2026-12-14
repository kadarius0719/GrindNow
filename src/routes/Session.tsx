/**
 * Workout mode: one set at a time, big enough to read from the floor.
 * Tap "Done" to log the set; a rest timer follows. Progress is saved on the
 * phone as you go, so closing the app mid-workout loses nothing.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronLeft, ChevronRight, X, Info, Plus } from "lucide-react";
import { useLoadedPlan } from "../lib/plan-context.tsx";
import { buildSteps, type Step } from "../lib/steps.ts";
import { clock, isoDate, seconds, load } from "../lib/format.ts";
import { store, type SetLog } from "../lib/store.ts";
import { imageSrc } from "../lib/media.ts";
import { doseText, FORMAT_LABEL } from "../components/Prescription.tsx";
import { NotFound } from "./NotFound.tsx";

export function SessionScreen() {
  const { id = "" } = useParams();
  const { workout } = useLoadedPlan();
  const w = workout(id);
  if (!w) return <NotFound />;
  return <Session workoutId={w.id} />;
}

function Session({ workoutId }: { workoutId: string }) {
  const { workout, plate } = useLoadedPlan();
  const w = workout(workoutId)!;
  const steps = useMemo(() => buildSteps(w), [w]);
  const logKey = `${isoDate()}:${w.id}`;
  const nav = useNavigate();
  const reduce = useReducedMotion();

  const [log, setLog] = useState<SetLog>({});
  const [i, setI] = useState(0);
  const [restLeft, setRestLeft] = useState<number | null>(null);
  const [restTotal, setRestTotal] = useState(60);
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
    if (restLeft <= 0) { navigator.vibrate?.([120, 60, 120]); setRestLeft(null); return; }
    const t = setTimeout(() => setRestLeft((s) => (s === null ? null : s - 1)), 1000);
    return () => clearTimeout(t);
  }, [restLeft]);

  const doneCount = steps.filter((s) => log[s.key]).length;
  const finished = loaded.current && i >= steps.length;
  const step = steps[Math.min(i, steps.length - 1)];

  const complete = async () => {
    const next = { ...log, [step.key]: true as const };
    setLog(next);
    await store.setLog(logKey, next);
    navigator.vibrate?.(30);
    if (step.restAfter > 0 && i < steps.length - 1) { setRestTotal(step.restAfter); setRestLeft(step.restAfter); }
    setI((x) => x + 1);
  };

  const color = plate(w.id);

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-app pt-safe">
      {/* Top bar: exit, progress plate-bar, count */}
      <header className="mx-auto flex w-full max-w-xl items-center gap-3 px-4 py-2">
        <button aria-label="Leave workout" onClick={() => nav(-1)} className="rounded-full p-2 text-muted"><X size={24} /></button>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--rule)]" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={doneCount} aria-label="Sets done">
          <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${(doneCount / steps.length) * 100}%`, background: color }} />
        </div>
        <span className="numerals w-14 text-right text-[20px]">{doneCount}/{steps.length}</span>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col overflow-y-auto px-5 pb-safe">
        {finished ? (
          <Finished name={w.name} sets={doneCount} onReview={() => setI(0)} />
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
              className="flex flex-1 flex-col"
            >
              <p className="mt-2 text-[15px] font-semibold text-muted">
                {step.block.title}
                {step.kind === "set" && step.block.format !== "straight" ? `, round ${step.set} of ${step.sets}` : ""}
              </p>

              {step.kind === "set" ? (
                <SetView step={step} color={color} />
              ) : (
                <TimedBlock step={step} color={color} />
              )}

              <div className="mt-auto grid grid-cols-[auto_1fr_auto] items-center gap-3 pt-6">
                <button aria-label="Previous" disabled={i === 0} onClick={() => setI((x) => Math.max(0, x - 1))} className="rounded-2xl border border-rule p-4 disabled:opacity-30"><ChevronLeft /></button>
                <button
                  onClick={complete}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-accent py-5 font-display text-[26px] font-bold text-accent-ink active:scale-[0.98] transition-transform"
                >
                  <Check strokeWidth={3} aria-hidden /> {log[step.key] ? "Done again" : "Done"}
                </button>
                <button aria-label="Skip" disabled={i >= steps.length - 1} onClick={() => setI((x) => x + 1)} className="rounded-2xl border border-rule p-4 disabled:opacity-30"><ChevronRight /></button>
              </div>
            </motion.section>
          </AnimatePresence>
        )}
      </main>
    </div>
  );
}

function SetView({ step, color }: { step: Extract<Step, { kind: "set" }>; color: string }) {
  const { plan, exercise } = useLoadedPlan();
  const units = plan.profile.units;
  const e = exercise(step.item.exerciseId);
  const photo = e?.media.find((m) => m.kind !== "external");
  const src = photo ? imageSrc(photo) : null;
  const l = load(step.item.load, units);
  return (
    <>
      <div className="mt-1 flex items-start justify-between gap-3">
        <h1 className="font-display text-[40px] font-bold leading-[0.95]">{e?.name}</h1>
        <Link to={`/exercise/${step.item.exerciseId}`} aria-label={`How to do ${e?.name}`} className="mt-1 rounded-full border border-rule p-2 text-muted"><Info size={22} /></Link>
      </div>

      {/* The memorable bit: the set, huge. */}
      <div className="mt-5 flex items-end gap-4">
        <span className="numerals text-[112px]" style={{ color }}>{doseText(step.item, units, { withSets: false })}</span>
      </div>
      <p className="mt-1 text-[18px] font-semibold">
        {step.block.format === "straight" ? `Set ${step.set} of ${step.sets}` : FORMAT_LABEL[step.block.format].split(":")[0]}
        {l ? `. ${l}` : ""}
        {step.item.tempo ? `. Tempo ${step.item.tempo}` : ""}
      </p>
      {step.item.note && <p className="mt-2 text-[16px] text-muted">{step.item.note}</p>}

      {src && <img src={src} alt={photo && "alt" in photo ? photo.alt : ""} className="mt-5 aspect-[2/1] w-full rounded-2xl bg-white object-cover" />}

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

function TimedBlock({ step, color }: { step: Extract<Step, { kind: "timed-block" }>; color: string }) {
  const { plan, exercise } = useLoadedPlan();
  const units = plan.profile.units;
  const cap = step.block.timeCapSec ?? 600;
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (left === null || left <= 0) return;
    const t = setTimeout(() => setLeft((s) => (s ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return (
    <>
      <h1 className="mt-1 font-display text-[40px] font-bold leading-[0.95]">{FORMAT_LABEL[step.block.format]}</h1>
      <button onClick={() => setLeft(left === null ? cap : null)} className="numerals mt-4 text-left text-[112px]" style={{ color }} aria-live="polite">
        {clock(left ?? cap)}
      </button>
      <p className="text-[15px] text-muted">{left === null ? "Tap the clock to start" : "Tap the clock to reset"}</p>
      <ul className="mt-5 divide-y divide-[var(--rule)] border-y border-rule">
        {step.block.items.map((it, k) => (
          <li key={k} className="flex items-center justify-between py-3 text-[18px]">
            <span className="font-semibold">{exercise(it.exerciseId)?.name}</span>
            <span className="numerals text-[26px]">{doseText(it, units, { withSets: false })}</span>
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
    <section className="flex flex-1 flex-col items-center pt-6" aria-live="polite">
      <p className="text-[18px] font-semibold text-muted">Rest</p>
      <div className="relative mt-4">
        <svg width="280" height="280" viewBox="0 0 280 280" aria-hidden>
          <circle cx="140" cy="140" r={r} fill="none" stroke="var(--rule)" strokeWidth="18" />
          <circle cx="140" cy="140" r={r} fill="none" stroke="var(--color-accent)" strokeWidth="18" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - frac)} transform="rotate(-90 140 140)" style={{ transition: "stroke-dashoffset 1s linear" }} />
          <circle cx="140" cy="140" r="34" fill="var(--surface)" stroke="var(--rule)" strokeWidth="2" />
        </svg>
        <span className="numerals absolute inset-0 flex items-center justify-center text-[76px]">{clock(left)}</span>
      </div>
      <p className="mt-6 text-center text-[17px]">
        Next: <strong>{next.kind === "set" ? exercise(next.item.exerciseId)?.name : next.block.title}</strong>
      </p>
      <div className="mt-auto flex w-full gap-3 pt-6">
        <button onClick={onAdd} className="flex flex-1 items-center justify-center gap-1 rounded-2xl border border-rule py-4 font-semibold"><Plus size={18} aria-hidden /> 15 sec</button>
        <button onClick={onSkip} className="flex-[2] rounded-2xl bg-fg py-4 font-display text-[22px] font-bold text-[var(--bg)]">Skip rest</button>
      </div>
      <p className="sr-only">{seconds(left)} left</p>
    </section>
  );
}

function Finished({ name, sets, onReview }: { name: string; sets: number; onReview: () => void }) {
  return (
    <section className="flex flex-1 flex-col justify-center text-center">
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-plate-green text-white">
        <Check size={60} strokeWidth={3} aria-hidden />
      </motion.div>
      <h1 className="mt-6 font-display text-[48px] font-bold leading-none">{name} done</h1>
      <p className="mt-3 text-[18px] text-muted">{sets} sets logged today.</p>
      <Link to="/" className="mx-auto mt-8 w-full rounded-2xl bg-accent py-4 font-display text-[22px] font-bold text-accent-ink">Back to today</Link>
      <button onClick={onReview} className="mt-3 py-2 font-medium text-muted">Go through it again</button>
    </section>
  );
}
