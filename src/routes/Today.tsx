import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Play, Footprints, X, Share, CheckCircle2, ClipboardPaste } from "lucide-react";
import { exampleByPlanId } from "../plan/examples.ts";
import { useLoadedPlan } from "../lib/plan-context.tsx";
import { DAY_NAME, WEEKDAYS, isoDate, programWeek, todayWeekday } from "../lib/format.ts";
import { buildSteps } from "../lib/steps.ts";
import { store } from "../lib/store.ts";
import { Screen, PrimaryButton, Plate } from "../components/ui.tsx";
import { Md } from "../components/Md.tsx";

export function TodayScreen() {
  const { plan, workout, plate } = useLoadedPlan();
  const day = todayWeekday();
  const entry = plan.schedule.week.find((d) => d.day === day)!;
  const w = entry.workoutId ? workout(entry.workoutId) : undefined;
  const week = programWeek(plan);
  const progression = week ? plan.schedule.progression.find((p) => inWeeks(p.weeks, week)) : undefined;

  const [done, setDone] = useState(0);
  const total = w ? buildSteps(w).length : 0;
  useEffect(() => {
    if (w) store.getLog(`${isoDate()}:${w.id}`).then((l) => setDone(Object.keys(l).length));
  }, [w]);

  return (
    <Screen>
      <InstallHint />
      {exampleByPlanId(plan.planId) && <SampleBanner />}
      <p className="pt-6 text-[15px] font-medium text-muted">
        {DAY_NAME[day]}
        {week ? (week > 0 ? `, week ${week} of ${plan.schedule.lengthWeeks}` : `, starts ${plan.schedule.startDate}`) : ""}
      </p>

      {w ? (
        <section aria-labelledby="today-workout" className="mt-2">
          <div className="flex items-start justify-between gap-4">
            <h1 id="today-workout" className="font-display text-[64px] font-bold leading-[0.88] tracking-[-0.015em]">{w.name}</h1>
            <Plate color={plate(w.id)} size={44} name={w.name} />
          </div>
          <p className="mt-3 text-[18px] text-muted">
            {w.focus}. About {w.estMinutes} minutes.
          </p>

          <div className="mt-6 md:max-w-md">
            {done >= total && total > 0 ? (
              <div className="flex items-center gap-3 rounded-2xl bg-surface p-4">
                <CheckCircle2 className="text-plate-green" size={28} aria-hidden />
                <div className="flex-1"><p className="font-semibold">Workout done. Nice work.</p></div>
                <Link to={`/workout/${w.id}/go`} className="text-[15px] font-medium text-muted underline">Review</Link>
              </div>
            ) : (
              <PrimaryButton to={`/workout/${w.id}/go`}>
                <Play aria-hidden fill="currentColor" size={20} /> {done > 0 ? `Keep going, ${done} of ${total} sets done` : "Start workout"}
              </PrimaryButton>
            )}
            <Link to={`/workout/${w.id}`} className="mt-2 block py-2 text-center font-medium text-muted md:text-left">See the whole workout</Link>
          </div>
          <ol className="mt-4 border-t border-rule md:grid md:grid-cols-2 md:gap-x-10">
            {w.blocks.flatMap((b) => b.items).filter((it, i, all) => all.findIndex((x) => x.exerciseId === it.exerciseId) === i).map((it) => (
              <ExerciseRow key={it.exerciseId} id={it.exerciseId} />
            ))}
          </ol>

        </section>
      ) : (
        <section className="mt-2">
          <h1 className="font-display text-[64px] font-bold leading-[0.88]">Rest day</h1>
          {entry.restDayActivity ? (
            <p className="mt-4 flex items-center gap-3 text-[20px]"><Footprints aria-hidden className="text-accent-text" /> {entry.restDayActivity}</p>
          ) : (
            <p className="mt-4 text-[18px] text-muted">Recovery is where the progress happens. Eat well and sleep.</p>
          )}
          <NextUp />
        </section>
      )}

      <WeekStrip today={day} />

      {progression && (
        <section className="mt-9 border-l-4 border-accent pl-4">
          <h2 className="font-semibold">This week</h2>
          <Md text={progression.instruction} className="mt-1 text-[16px]" />
        </section>
      )}

      {plan.goals.why && (
        <blockquote className="mt-9 font-display text-[26px] font-semibold leading-tight text-muted">“{plan.goals.why}”</blockquote>
      )}
    </Screen>
  );
}

function ExerciseRow({ id }: { id: string }) {
  const { exercise } = useLoadedPlan();
  const e = exercise(id);
  if (!e) return null;
  return (
    <li className="border-b border-rule">
      <Link to={`/exercise/${id}`} className="flex items-center justify-between py-3 text-[18px] font-medium">
        {e.name}
        <span className="text-muted" aria-hidden>›</span>
      </Link>
    </li>
  );
}

function NextUp() {
  const { plan, workout } = useLoadedPlan();
  const idx = WEEKDAYS.indexOf(todayWeekday());
  for (let k = 1; k <= 7; k++) {
    const d = WEEKDAYS[(idx + k) % 7];
    const e = plan.schedule.week.find((x) => x.day === d);
    const w = e?.workoutId ? workout(e.workoutId) : undefined;
    if (w)
      return (
        <p className="mt-8 text-muted">
          Next up: <Link className="font-semibold text-fg underline decoration-accent underline-offset-4" to={`/workout/${w.id}`}>{w.name}</Link> on {DAY_NAME[d]}.
        </p>
      );
  }
  return null;
}

function WeekStrip({ today }: { today: string }) {
  const { plan, plate, workout } = useLoadedPlan();
  return (
    <nav aria-label="This week" className="mt-10">
      <ul className="grid grid-cols-7 gap-1">
        {plan.schedule.week.map((d) => (
          <li key={d.day}>
            <Link
              to={`/week#${d.day}`}
              className={`flex flex-col items-center gap-1.5 rounded-xl py-2 ${d.day === today ? "bg-surface shadow-[0_0_0_1.5px_var(--fg)]" : ""}`}
            >
              <span className="text-[12px] font-semibold text-muted">{DAY_NAME[d.day].slice(0, 3)}</span>
              <Plate color={d.workoutId ? plate(d.workoutId) : ""} rest={!d.workoutId} size={24} name={d.workoutId ? workout(d.workoutId)?.name : undefined} />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Shown in the browser (not once installed): how to put GrindNow on the home screen. */
function InstallHint() {
  const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
  const [hidden, setHidden] = useState(() => standalone || localStorage.getItem("hide-install-hint") === "1");
  if (hidden) return null;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  return (
    <aside className="mt-4 flex gap-3 rounded-2xl bg-ink p-4 text-white dark:bg-surface dark:shadow-[inset_0_0_0_1.5px_var(--accent-text)]">
      <div className="flex-1 text-[15px]">
        <p className="font-semibold">Put GrindNow on your home screen</p>
        <p className="mt-1 text-white/75">
          {ios ? (
            <>Tap <Share size={15} className="inline align-[-2px]" aria-label="Share" /> then <strong className="text-white">Add to Home Screen</strong>. It works offline after that.</>
          ) : (
            <>Open your browser menu and tap <strong className="text-white">Install app</strong> or <strong className="text-white">Add to Home screen</strong>. It works offline after that.</>
          )}{" "}
          <Link to="/guide?step=install" className="font-semibold text-white underline">Show me how</Link>
        </p>
      </div>
      <button aria-label="Hide this tip" className="self-start p-1 text-white/70" onClick={() => { localStorage.setItem("hide-install-hint", "1"); setHidden(true); }}>
        <X size={20} />
      </button>
    </aside>
  );
}

/** "1-2", "3", "deload 5", "7+" → does week n fall inside? */
function inWeeks(spec: string, n: number) {
  const nums = spec.match(/\d+/g)?.map(Number) ?? [];
  if (/\+/.test(spec) && nums.length === 1) return n >= nums[0];
  if (nums.length >= 2) return n >= nums[0] && n <= nums[1];
  return nums.length === 1 && nums[0] === n;
}

/** Shown while a built-in sample is loaded, so a visitor knows how to get their own plan in. */
function SampleBanner() {
  return (
    <div className="mt-4 flex items-center gap-3 rounded-2xl border border-rule bg-surface p-4 md:max-w-xl">
      <div className="flex-1">
        <p className="font-semibold">This is a sample plan</p>
        <p className="text-[15px] text-muted">Look around, then bring in the plan your coach made for you. Or <Link to="/guide" className="underline">see how to get one</Link>.</p>
      </div>
      <Link to="/import" className="flex shrink-0 items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2.5 font-semibold text-accent-ink">
        <ClipboardPaste size={18} aria-hidden /> Load yours
      </Link>
    </div>
  );
}
