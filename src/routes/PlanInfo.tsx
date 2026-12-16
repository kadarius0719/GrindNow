import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { renderSVG } from "uqr";
import { Download, RefreshCw, History, LifeBuoy, Link2, Smartphone } from "lucide-react";
import { appBase, exampleByPlanId, exampleLink } from "../plan/examples.ts";
import { encodePlanFragment } from "../plan/transport.ts";
import type { Plan } from "../plan/schema.ts";
import { useLoadedPlan } from "../lib/plan-context.tsx";
import { store, type SavedPlan } from "../lib/store.ts";
import { GOAL_LABEL, height, weight } from "../lib/format.ts";
import { Screen, Heading, Section, PrimaryButton } from "../components/ui.tsx";
import { Md } from "../components/Md.tsx";

export function PlanScreen() {
  const { plan, saved, reload } = useLoadedPlan();
  const [history, setHistory] = useState<SavedPlan[]>([]);
  useEffect(() => { void store.getHistory().then(setHistory); }, [saved]);
  const p = plan.profile, units = p.units;

  const exportPlan = () => {
    const blob = new Blob([JSON.stringify(plan, null, 2)], { type: "application/json" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `${plan.title.replace(/\W+/g, "-").toLowerCase()}.grindnow.json` });
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <Screen>
      <div className="pt-8">
        <p className="text-[15px] font-semibold text-muted">{GOAL_LABEL[plan.goals.primary]}</p>
        <Heading as="h1" className="mt-1">{plan.title}</Heading>
        <Md text={plan.summary} className="mt-4 text-[17px]" />
      </div>

      {plan.goals.targets.length > 0 && (
        <Section title="Targets">
          <ul className="space-y-4">
            {plan.goals.targets.map((t) => {
              const fmt = (v: number) => (t.unit === "kg" ? weight(v, units) : `${v} ${t.unit}`);
              return (
                <li key={t.label} className="border-b border-rule pb-3">
                  <p className="font-semibold">{t.label}</p>
                  <p className="numerals mt-1 text-[36px]">
                    {t.start !== undefined && <span className="text-muted">{fmt(t.start)} to </span>}{fmt(t.target)}
                  </p>
                  {t.byDate && <p className="text-[15px] text-muted">by {new Date(`${t.byDate}T00:00`).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}</p>}
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Section title="Built around you">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[16px]">
          <Fact k="Experience" v={p.experience} />
          <Fact k="Training" v={`${p.daysPerWeek} days, ${p.sessionMinutes} min`} />
          <Fact k="Where" v={p.trainingLocation.join(", ")} />
          {p.heightCm && <Fact k="Height" v={height(p.heightCm, units)} />}
          {p.weightKg && <Fact k="Weight" v={weight(p.weightKg, units)} />}
          <Fact k="Equipment" v={p.equipment.join(", ") || "None"} wide />
          {p.limitations.length > 0 && <Fact k="Working around" v={p.limitations.join("; ")} wide />}
        </dl>
      </Section>

      {plan.tips.length > 0 && (
        <Section title="Tips">
          <div className="space-y-5">
            {plan.tips.map((t) => (
              <div key={t.title}><h3 className="text-[18px] font-semibold">{t.title}</h3><Md text={t.body} className="mt-1 text-[16px]" /></div>
            ))}
          </div>
        </Section>
      )}

      <SendToPhone plan={plan} />

      <Section title="Change your plan">
        <p className="text-[16px] text-muted">Go back to your coach chat, say what you want changed, and load the new plan here.</p>
        <PrimaryButton className="mt-4" to="/import"><RefreshCw size={20} aria-hidden /> Load a new plan</PrimaryButton>
        <Link to="/guide" className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-rule py-3 font-semibold">
          <LifeBuoy size={18} aria-hidden /> Setup guide and help
        </Link>
        <button onClick={exportPlan} className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-rule py-3 font-semibold">
          <Download size={18} aria-hidden /> Save a copy of this plan
        </button>
        {history.length > 0 && (
          <div className="mt-6">
            <h3 className="flex items-center gap-2 font-semibold"><History size={18} aria-hidden /> Past plans</h3>
            <ul className="mt-2">
              {history.map((h) => (
                <li key={h.plan.planId} className="flex items-center justify-between border-b border-rule py-3">
                  <span>{h.plan.title}<span className="block text-[14px] text-muted">Loaded {new Date(h.importedAt).toLocaleDateString()}</span></span>
                  <button className="rounded-lg border border-rule px-3 py-1.5 text-[15px] font-medium" onClick={async () => { await store.restore(h.plan.planId); await reload(); }}>Switch back</button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Section>

      {plan.sources.length > 0 && (
        <Section title="Sources">
          <ul className="space-y-1 text-[15px]">
            {plan.sources.map((s) => <li key={s.url}><a className="underline" href={s.url} target="_blank" rel="noreferrer noopener">{s.title}</a> <span className="text-[13px] text-muted">opens the web</span></li>)}
          </ul>
        </Section>
      )}

      <Md text={plan.disclaimer} className="mt-10 text-[14px] text-muted" />
      <p className="mt-4 text-[13px] text-muted">Your plan and workout log are stored only on this device. <Link className="underline" to="/import">Load a different plan</Link></p>
    </Screen>
  );
}

/** Longest link we'll draw as a QR code: past this the squares get too small for a phone camera. */
const QR_MAX = 1200;

/**
 * Open this plan on another device. Sample plans get a short link by name;
 * any other plan gets a link that carries the whole plan after the `#`.
 */
function SendToPhone({ plan }: { plan: Plan }) {
  const example = exampleByPlanId(plan.planId);
  const [link, setLink] = useState<string | null>(example ? exampleLink(example.id) : null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (example) return setLink(exampleLink(example.id));
    let live = true;
    void encodePlanFragment(plan).then((frag) => live && setLink(appBase() + frag));
    return () => { live = false; };
  }, [plan, example]);
  const svg = useMemo(() => (link && link.length <= QR_MAX ? renderSVG(link, { border: 2 }) : null), [link]);
  if (!link) return null;

  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ }
  };

  return (
    <Section title="Open on another device">
      <div className="flex items-center gap-5 rounded-2xl bg-surface p-5">
        {svg && <div className="w-[120px] shrink-0 rounded-lg bg-white p-1 [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />}
        <div className="min-w-0">
          <p className="flex items-start gap-2 font-semibold"><Smartphone size={18} aria-hidden className="mt-1 shrink-0" /> {svg ? "Scan with your phone's camera" : "Send this plan to your phone"}</p>
          <p className="mt-1 text-[15px] text-muted">
            {svg ? "Or copy the link and send it to yourself." : "Copy the link and send it to yourself, for example in a note or a message."}{" "}
            On iPhone, copy the link there, open GrindNow from your home screen and tap Paste plan.
          </p>
          <p className="mt-2 truncate font-mono text-[13px] text-muted" title={link}>{link.length > 80 ? `${link.slice(0, 60)}…` : link}</p>
        </div>
      </div>
      <button onClick={copy} className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-rule py-3 font-semibold">
        <Link2 size={18} aria-hidden /> {copied ? "Link copied" : "Copy link"}
      </button>
    </Section>
  );
}

function Fact({ k, v, wide = false }: { k: string; v: string; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : ""}>
      <dt className="text-[13px] font-semibold text-muted">{k}</dt>
      <dd>{v.charAt(0).toUpperCase() + v.slice(1)}</dd>
    </div>
  );
}
