import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { Link } from "react-router";
import { ClipboardPaste, FileUp, Check, LifeBuoy, ChevronRight } from "lucide-react";
import { decodePlanFragment, exampleIdFrom, parsePastedPlan } from "../plan/transport.ts";
import { EXAMPLES, exampleByPlanId, loadExample } from "../plan/examples.ts";
import { parsePlan, type Plan } from "../plan/schema.ts";
import { usePlan } from "../lib/plan-context.tsx";
import { Screen, Heading, PrimaryButton, BackBar } from "../components/ui.tsx";

type Result = { ok: true; plan: Plan } | { ok: false; errors: string };

const BROKEN_LINK = "This plan link is incomplete. Ask the coach for the link again, or paste the plan instead.";

async function fromExample(id: string): Promise<Result> {
  const json = await loadExample(id);
  return json ? parsePlan(json) : { ok: false, errors: "GrindNow doesn't have a sample plan by that name. Pick one from the list below." };
}

/** Pasted text may be the plan itself, or a plan link (on iPhone that's how a link reaches the home-screen app). */
async function fromPastedText(text: string): Promise<Result> {
  const example = exampleIdFrom(text);
  if (example) return fromExample(example);
  if (/[#?&][pz]=[A-Za-z0-9_-]{20,}/.test(text)) {
    try { return (await decodePlanFragment(text.trim())) ?? { ok: false, errors: BROKEN_LINK }; }
    catch { return { ok: false, errors: BROKEN_LINK }; }
  }
  return parsePastedPlan(text);
}

export function ImportScreen() {
  const { plan: current, install } = usePlan();
  const nav = useNavigate();
  const [text, setText] = useState("");
  const [error, setError] = useState<{ message: string; details?: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, setPending] = useState<Plan | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { search } = useLocation();
  const { id: exampleId } = useParams();
  const onSample = !!current && !!exampleByPlanId(current.planId);

  const accept = async (r: Result | null) => {
    if (!r) return;
    if (!r.ok) {
      // Schema errors are written for the coach, not the person: say it plainly and keep the detail to copy back.
      const technical = /Invalid input|✖|expected/.test(r.errors);
      return setError(technical
        ? { message: "This plan is missing parts GrindNow needs, so it can't open it. Go back to your coach chat, tap Copy details below, paste it there, and ask for the plan again.", details: r.errors }
        : { message: r.errors });
    }
    setError(null);
    // Replacing a different plan of your own? Ask first. A sample, or the same plan (an update)? Just do it.
    if (current && current.planId !== r.plan.planId && !exampleByPlanId(current.planId)) return setPending(r.plan);
    await install(r.plan);
    nav("/", { replace: true });
  };

  // Plan link: #/import?z=… or #/import?p=…  (the fragment never leaves the phone).
  // Keyed on `search` so a link opened in an already-open app still loads.
  useEffect(() => {
    if (!/[?&][pz]=/.test(search)) return;
    decodePlanFragment(window.location.hash)
      .catch(() => ({ ok: false as const, errors: BROKEN_LINK }))
      .then((r) => accept(r));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  // Example link: #/example/<id>. The app already holds these plans.
  useEffect(() => {
    if (exampleId) void fromExample(exampleId).then(accept);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exampleId]);

  const pasteFromClipboard = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip.trim()) return setError({ message: "Your clipboard is empty. Go back to the chat, tap Copy on the plan, then try again." });
      setText(clip);
      void accept(await fromPastedText(clip));
    } catch {
      setError({ message: "GrindNow couldn't read your clipboard. Open Paste by hand below, long-press in the box and choose Paste." });
    }
  };

  const fromFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      void accept(parsePlan(JSON.parse(await f.text())));
    } catch {
      setError({ message: "That file isn't a GrindNow plan. Choose the .json file the coach gave you." });
    }
  };

  if (pending)
    return (
      <Screen>
        <div className="pt-16">
          <Heading as="h1">Switch to “{pending.title}”?</Heading>
          <p className="mt-4 text-muted">
            “{current!.title}” moves to your past plans, so you can switch back any time from the Plan tab.
          </p>
          <PrimaryButton className="mt-8" onClick={async () => { await install(pending); nav("/", { replace: true }); }}>
            <Check aria-hidden /> Switch plan
          </PrimaryButton>
          <button className="mt-3 w-full py-3 font-medium text-muted" onClick={() => setPending(null)}>Keep current plan</button>
        </div>
      </Screen>
    );

  return (
    <Screen>
      {current ? <BackBar /> : <div className="pt-12" />}
      <Heading as="h1">{current ? "Load a new plan" : "Bring your plan in"}</Heading>
      <p className="mt-4 max-w-[34ch] text-[18px] text-muted">
        In the chat with your coach, tap <strong className="text-fg">Copy</strong> on the plan. Then come back here.
      </p>

      <PrimaryButton className="mt-8" onClick={pasteFromClipboard}>
        <ClipboardPaste aria-hidden /> Paste plan
      </PrimaryButton>

      {(!current || onSample) && (
        <Link to="/guide" className="mt-4 flex items-center gap-3 rounded-2xl border border-rule bg-surface p-4">
          <LifeBuoy size={26} aria-hidden className="shrink-0 text-accent" />
          <span className="flex-1">
            <span className="block font-semibold">New here? No plan yet?</span>
            <span className="text-[15px] text-muted">Follow the step-by-step setup guide, with pictures.</span>
          </span>
        </Link>
      )}

      {error && (
        <div role="alert" className="mt-5 rounded-xl border-l-4 border-plate-red bg-surface p-4 text-[16px]">
          <p>{error.message}</p>
          {error.details && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                className="rounded-lg bg-fg px-3 py-2 text-[15px] font-semibold text-[var(--bg)]"
                onClick={() => { void navigator.clipboard?.writeText(`GrindNow couldn't open the plan:\n${error.details}`).then(() => setCopied(true)); }}
              >
                {copied ? "Copied" : "Copy details"}
              </button>
              <details className="w-full text-[13px] text-muted">
                <summary className="cursor-pointer">Show details</summary>
                <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap">{error.details}</pre>
              </details>
            </div>
          )}
        </div>
      )}

      <details className="mt-8 rounded-xl border border-rule bg-surface">
        <summary className="cursor-pointer px-4 py-3 font-medium">Paste by hand or choose a file</summary>
        <div className="space-y-3 px-4 pb-4">
          <label className="block text-sm text-muted" htmlFor="plan-text">Plan text or plan link</label>
          <textarea
            id="plan-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            spellCheck={false}
            className="w-full rounded-lg border border-rule bg-app p-3 font-mono text-[13px]"
            placeholder='{ "schemaVersion": "1.0", … }'
          />
          <div className="flex gap-2">
            <button className="flex-1 rounded-xl bg-fg px-4 py-3 font-semibold text-[var(--bg)]" onClick={async () => accept(await fromPastedText(text))}>
              Load this text
            </button>
            <button className="flex items-center gap-2 rounded-xl border border-rule px-4 py-3 font-medium" onClick={() => fileRef.current?.click()}>
              <FileUp size={18} aria-hidden /> File
            </button>
            <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => fromFile(e.target.files?.[0])} />
          </div>
        </div>
      </details>

      <section className="mt-10">
        <h2 className="font-display text-[22px] font-bold">{current ? "Or try a sample plan" : "No plan yet? Try a sample"}</h2>
        <p className="mt-1 text-[15px] text-muted">Look around with a ready-made plan. You can load your own any time from the Plan tab.</p>
        <ul className="mt-3 rounded-2xl border border-rule bg-surface">
          {EXAMPLES.map((e) => (
            <li key={e.id} className="border-b border-rule last:border-b-0">
              <Link to={`/example/${e.id}`} replace className="flex items-center gap-3 px-4 py-3.5 font-medium">
                <span className="flex-1">{e.title}</span>
                <ChevronRight size={18} aria-hidden className="text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-10 text-[14px] text-muted">
        Your plan is saved only on this device. GrindNow never sends it anywhere.
      </p>
    </Screen>
  );
}
