import { Link } from "react-router";
import { useLoadedPlan } from "../lib/plan-context.tsx";
import { DAY_NAME, todayWeekday, programWeek } from "../lib/format.ts";
import { Screen, Heading, Plate, Section } from "../components/ui.tsx";
import { Md } from "../components/Md.tsx";

export function WeekScreen() {
  const { plan, workout, plate } = useLoadedPlan();
  const today = todayWeekday();
  const wk = programWeek(plan);
  return (
    <Screen>
      <div className="pt-8">
        <Heading as="h1">Your week</Heading>
        <p className="mt-2 text-muted">
          {plan.schedule.lengthWeeks} week plan{wk && wk > 0 ? `, you're in week ${wk}` : ""}. The same pattern repeats each week.
        </p>
      </div>
      <ol className="mt-6 grid gap-2 md:grid-cols-2">
        {plan.schedule.week.map((d) => {
          const w = d.workoutId ? workout(d.workoutId) : undefined;
          const body = (
            <div className={`flex items-center gap-4 rounded-2xl px-4 py-4 ${w ? "bg-surface" : ""} ${d.day === today ? "shadow-[0_0_0_1.5px_var(--fg)]" : ""}`}>
              <Plate color={w ? plate(w.id) : ""} rest={!w} size={32} name={w?.name} />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-muted">{DAY_NAME[d.day]}{d.day === today ? ", today" : ""}</p>
                {w ? (
                  <p className="font-display text-[26px] font-bold leading-tight">{w.name}</p>
                ) : (
                  <p className="text-[17px]">{d.restDayActivity ?? "Rest"}</p>
                )}
                {w && <p className="text-[15px] text-muted">{w.focus}, {w.estMinutes} min</p>}
              </div>
              {w && <span className="text-xl text-muted" aria-hidden>›</span>}
            </div>
          );
          return <li key={d.day} id={d.day}>{w ? <Link to={`/workout/${w.id}`}>{body}</Link> : body}</li>;
        })}
      </ol>

      {plan.schedule.progression.length > 0 && (
        <Section title="How it progresses">
          <ol className="space-y-4">
            {plan.schedule.progression.map((p, i) => (
              <li key={i} className="grid grid-cols-[5.5rem_1fr] gap-3" aria-current={wk && inRange(p.weeks, wk) ? "step" : undefined}>
                <span className={`font-display text-[20px] font-bold leading-6 ${wk && inRange(p.weeks, wk) ? "text-accent-text" : ""}`}>Week {p.weeks}</span>
                <Md text={p.instruction} className="text-[16px]" />
              </li>
            ))}
          </ol>
        </Section>
      )}
    </Screen>
  );
}

const inRange = (spec: string, n: number) => {
  const nums = spec.match(/\d+/g)?.map(Number) ?? [];
  return nums.length >= 2 ? n >= nums[0] && n <= nums[1] : nums[0] === n;
};
