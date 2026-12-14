import { useState } from "react";
import { useParams } from "react-router";
import { Minus, Plus } from "lucide-react";
import { useLoadedPlan } from "../lib/plan-context.tsx";
import { Screen, BackBar, Section } from "../components/ui.tsx";
import { Gallery } from "../components/MediaView.tsx";
import { NotFound } from "./NotFound.tsx";

const fmtQty = (q: number) => (Number.isInteger(q) ? String(q) : q < 10 ? q.toFixed(1).replace(/\.0$/, "") : String(Math.round(q)));

export function RecipeScreen() {
  const { id = "" } = useParams();
  const { recipe } = useLoadedPlan();
  const r = recipe(id);
  const [servings, setServings] = useState(r?.servings ?? 1);
  if (!r) return <NotFound />;
  const scale = servings / r.servings;
  return (
    <Screen>
      <BackBar />
      <h1 className="font-display text-[44px] font-bold leading-[0.95]">{r.title}</h1>
      {r.summary && <p className="mt-2 text-[17px] text-muted">{r.summary}</p>}
      <dl className="mt-5 flex gap-6">
        <div><dt className="text-[13px] font-semibold text-muted">Prep</dt><dd className="numerals text-[32px]">{r.prepMin}<span className="text-[18px]"> min</span></dd></div>
        <div><dt className="text-[13px] font-semibold text-muted">Cook</dt><dd className="numerals text-[32px]">{r.cookMin}<span className="text-[18px]"> min</span></dd></div>
        {r.perServing && <div><dt className="text-[13px] font-semibold text-muted">A serving</dt><dd className="numerals text-[32px]">{r.perServing.kcal}<span className="text-[18px]"> cal, {r.perServing.proteinG} g protein</span></dd></div>}
      </dl>
      <div className="mt-5"><Gallery media={r.media} /></div>

      <Section title="Ingredients">
        <div className="mb-3 flex items-center gap-3">
          <button aria-label="Fewer servings" onClick={() => setServings((s) => Math.max(1, s - 1))} className="rounded-full border border-rule p-2"><Minus size={18} /></button>
          <span className="min-w-24 text-center font-semibold" aria-live="polite">{servings} serving{servings === 1 ? "" : "s"}</span>
          <button aria-label="More servings" onClick={() => setServings((s) => Math.min(20, s + 1))} className="rounded-full border border-rule p-2"><Plus size={18} /></button>
        </div>
        <ul className="border-t border-rule">
          {r.ingredients.map((g, k) => (
            <li key={k} className="flex gap-4 border-b border-rule py-2.5 text-[17px]">
              <span className="w-24 shrink-0 font-semibold">{g.quantity ? `${fmtQty(g.quantity * scale)}${g.unit ? ` ${g.unit}` : ""}` : ""}</span>
              <span>{g.item}{g.note ? <span className="text-muted">, {g.note}</span> : null}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Steps">
        <ol className="space-y-4">
          {r.steps.map((s, k) => (
            <li key={k} className="grid grid-cols-[2rem_1fr] gap-2 text-[17px]"><span className="numerals pt-0.5 text-[22px] text-muted">{k + 1}</span>{s}</li>
          ))}
        </ol>
      </Section>

      {r.source && (
        <p className="mt-8 text-[14px] text-muted">
          Adapted from <a className="underline" href={r.source.url} target="_blank" rel="noreferrer noopener">{r.source.title}</a> (opens the web).
        </p>
      )}
    </Screen>
  );
}
