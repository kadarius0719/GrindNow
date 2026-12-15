import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Clock } from "lucide-react";
import { useLoadedPlan } from "../lib/plan-context.tsx";
import { store } from "../lib/store.ts";
import { Screen, Heading, Section } from "../components/ui.tsx";
import { Md } from "../components/Md.tsx";

const SLOT: Record<string, string> = {
  breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snack", "pre-workout": "Before training", "post-workout": "After training",
};

export function FoodScreen() {
  const { plan } = useLoadedPlan();
  const n = plan.nutrition;
  const [rest, setRest] = useState(false);
  const t = n ? { ...n.dailyTargets, ...(rest ? n.restDayTargets : {}) } : null;

  return (
    <Screen>
      <div className="pt-8"><Heading as="h1">Food</Heading></div>

      {n && t && (
        <>
          <Md text={n.approach} className="mt-3 text-[17px]" />

          <div className="md:mt-2 md:grid md:grid-cols-2 md:gap-x-12">
          <section className="mt-7" aria-label="Daily targets">
            {n.restDayTargets && (
              <div className="mb-4 inline-flex rounded-xl bg-surface p-1 text-[15px] font-semibold" role="tablist">
                {(["Training day", "Rest day"] as const).map((label, k) => (
                  <button key={label} role="tab" aria-selected={rest === (k === 1)} onClick={() => setRest(k === 1)}
                    className={`rounded-lg px-4 py-2 ${rest === (k === 1) ? "bg-fg text-[var(--bg)]" : "text-muted"}`}>{label}</button>
                ))}
              </div>
            )}
            <p className="numerals text-[88px]">{t.kcal.toLocaleString()}</p>
            <p className="text-[16px] font-semibold text-muted">calories a day</p>
            <dl className="mt-5 grid grid-cols-3 gap-3">
              {[["Protein", t.proteinG, "var(--color-plate-red)"], ["Carbs", t.carbsG, "var(--color-plate-yellow)"], ["Fat", t.fatG, "var(--color-plate-blue)"]].map(([label, g, c]) => (
                <div key={label as string} className="border-t-4 pt-2" style={{ borderColor: c as string }}>
                  <dt className="text-[14px] font-semibold text-muted">{label}</dt>
                  <dd className="numerals text-[40px]">{g}<span className="ml-0.5 text-[20px]">g</span></dd>
                </div>
              ))}
            </dl>
            {(t.fiberG || n.dailyTargets.waterL) && (
              <p className="mt-4 text-[15px] text-muted">
                {[t.fiberG ? `${t.fiberG} g fiber` : null, n.dailyTargets.waterL ? `${n.dailyTargets.waterL} L water` : null].filter(Boolean).join(" and ")} a day.
              </p>
            )}
          </section>

          {n.guidelines.length > 0 && (
            <Section title="Keep it simple" className="md:mt-7">
              <ul className="space-y-2 text-[17px]">
                {n.guidelines.map((g) => <li key={g} className="flex gap-3"><span aria-hidden className="mt-3 h-1 w-3 shrink-0 rounded-full bg-accent" />{g}</li>)}
              </ul>
            </Section>
          )}
          </div>

          {n.sampleDays.map((d) => (
            <Section key={d.label} title={`A ${d.label.toLowerCase()}`}>
              <ol className="border-t border-rule">
                {d.meals.map((m, k) => {
                  const inner = (
                    <div className="grid grid-cols-[1fr_auto_1rem] items-center gap-x-3 py-3">
                      <div>
                        <p className="text-[14px] font-semibold text-muted">{SLOT[m.slot]}</p>
                        <p className="text-[18px] font-medium">{m.description}</p>
                      </div>
                      <span className="numerals text-right text-[22px] text-muted">
                        {m.approx?.kcal ?? ""}
                        {m.approx?.kcal ? <span className="sr-only"> calories</span> : null}
                      </span>
                      <span className="text-right text-muted" aria-hidden>{m.recipeId ? "›" : ""}</span>
                    </div>
                  );
                  return <li key={k} className="border-b border-rule">{m.recipeId ? <Link to={`/recipe/${m.recipeId}`}>{inner}</Link> : inner}</li>;
                })}
              </ol>
            </Section>
          ))}
        </>
      )}

      {plan.recipes.length > 0 && (
        <Section title="Recipes">
          <ul className="grid gap-3 md:grid-cols-2">
            {plan.recipes.map((r) => (
              <li key={r.id}>
                <Link to={`/recipe/${r.id}`} className="block rounded-2xl bg-surface p-4">
                  <p className="font-display text-[24px] font-bold leading-tight">{r.title}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-[15px] text-muted">
                    <Clock size={15} aria-hidden /> {r.prepMin + r.cookMin} min
                    {r.perServing ? `, ${r.perServing.kcal} cal and ${r.perServing.proteinG} g protein a serving` : ""}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {n && n.groceryList.length > 0 && <Groceries planId={plan.planId} list={n.groceryList} />}

      {n && n.supplements.length > 0 && (
        <Section title="Supplements">
          <ul className="space-y-3">
            {n.supplements.map((s) => (
              <li key={s.name}>
                <p className="font-semibold">{s.name}, {s.dose}{s.timing ? `, ${s.timing.toLowerCase()}` : ""}</p>
                {s.note && <p className="text-[15px] text-muted">{s.note}</p>}
              </li>
            ))}
          </ul>
        </Section>
      )}
    </Screen>
  );
}

function Groceries({ planId, list }: { planId: string; list: { section: string; items: string[] }[] }) {
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  useEffect(() => { void store.getChecks(`grocery:${planId}`).then(setChecks); }, [planId]);
  const toggle = (k: string) => {
    const next = { ...checks, [k]: !checks[k] };
    setChecks(next);
    void store.setChecks(`grocery:${planId}`, next);
  };
  return (
    <Section title="Grocery list">
      <div className="space-y-5 md:grid md:grid-cols-2 md:gap-x-10 md:space-y-0 md:gap-y-6 lg:grid-cols-3">
        {list.map((g) => (
          <fieldset key={g.section}>
            <legend className="mb-1 text-[14px] font-semibold text-muted">{g.section}</legend>
            {g.items.map((it) => {
              const k = `${g.section}:${it}`;
              return (
                <label key={k} className="flex items-center gap-3 border-b border-rule py-2.5 text-[17px]">
                  <input type="checkbox" checked={!!checks[k]} onChange={() => toggle(k)} className="size-5 accent-[var(--color-accent)]" />
                  <span className={checks[k] ? "text-muted line-through" : ""}>{it}</span>
                </label>
              );
            })}
          </fieldset>
        ))}
      </div>
    </Section>
  );
}
