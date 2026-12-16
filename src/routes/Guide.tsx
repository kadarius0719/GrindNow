/**
 * The setup guide: from "never heard of it" to a plan on the home screen,
 * written for people who don't think of themselves as technical.
 * Works with or without a plan loaded, and offline like the rest of the app.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Copy, ExternalLink, Smartphone, TriangleAlert } from "lucide-react";
import { renderSVG } from "uqr";
import coachSkill from "../../skill/grindnow-coach/SKILL.md?raw";
import { Screen, Heading, PrimaryButton } from "../components/ui.tsx";
import { iphoneFrames, androidFrames, coachFrames, PasteShot, AllowPaste, guideImg } from "../components/GuideArt.tsx";

type Device = "iphone" | "android" | "computer";
type Frame = { caption: ReactNode; note?: string; art: ReactNode };

const COACH_TEXT = `Please be my GrindNow coach. Follow the instructions below, and start by asking me your first questions.\n\n${coachSkill}`;
const APP_ADDRESS = `${window.location.host}${import.meta.env.BASE_URL}`.replace(/\/$/, "");
const STEPS = ["coach", "chat", "install", "load", "use"] as const;
type StepId = (typeof STEPS)[number];

function detectDevice(): Device {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "iphone";
  if (/Android/.test(ua)) return "android";
  return "computer";
}
const isInstalled = () =>
  window.matchMedia("(display-mode: standalone)").matches || Boolean((navigator as { standalone?: boolean }).standalone);

function useStored<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(() => {
    try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : initial; } catch { return initial; }
  });
  useEffect(() => { localStorage.setItem(key, JSON.stringify(v)); }, [key, v]);
  return [v, setV] as const;
}

export function GuideScreen() {
  const nav = useNavigate();
  const { search } = useLocation();
  const [device, setDevice] = useState<Device>(detectDevice);
  const [done, setDone] = useStored<StepId[]>("guide:done", []);
  const asked = new URLSearchParams(search).get("step") as StepId | null;
  const [open, setOpen] = useState<StepId | null>(() => (asked && STEPS.includes(asked) ? asked : STEPS.find((s) => !done.includes(s)) ?? null));
  const installed = useMemo(isInstalled, []);

  useEffect(() => {
    if (asked) document.getElementById(`step-${asked}`)?.scrollIntoView({ block: "start" });
  }, [asked]);

  const finish = (id: StepId) => {
    const next = STEPS[STEPS.indexOf(id) + 1];
    setDone((d) => (d.includes(id) ? d : [...d, id]));
    setOpen(next ?? null);
    if (next) requestAnimationFrame(() => document.getElementById(`step-${next}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const back = () => ((window.history.state as { idx?: number } | null)?.idx ? nav(-1) : nav("/"));

  return (
    <Screen className="md:pl-10">
      <div className="sticky top-0 z-10 -mx-5 flex items-center bg-app-glass px-2 py-2 backdrop-blur-md md:static md:mx-0 md:bg-transparent md:px-0">
        <button onClick={back} className="flex items-center gap-0.5 rounded-lg px-2 py-2 text-[15px] font-medium text-muted md:-ml-2">
          <ChevronLeft size={20} aria-hidden /> Back
        </button>
      </div>

      <header className="pt-2">
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width={56} height={56} className="rounded-2xl" />
        <Heading as="h1" className="mt-4">Set up GrindNow</Heading>
        <p className="mt-3 max-w-[36ch] text-[18px] text-muted">
          Five short steps, about 15 minutes. No app store, and no account with us.
        </p>
        <Progress done={done.length} />
      </header>

      <fieldset className="mt-7">
        <legend className="text-[15px] font-semibold">What are you using?</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {(["iphone", "android", "computer"] as const).map((d) => (
            <button
              key={d}
              aria-pressed={device === d}
              onClick={() => setDevice(d)}
              className={`rounded-xl border px-2 py-3 text-[15px] font-semibold transition-colors ${device === d ? "border-ink bg-ink text-white dark:border-white dark:bg-white dark:text-ink" : "border-rule bg-surface"}`}
            >
              {d === "iphone" ? "iPhone" : d === "android" ? "Android" : "On a computer"}
            </button>
          ))}
        </div>
      </fieldset>

      {device === "computer" && <ScanToPhone />}

      <ol className="mt-8 space-y-3">
        <Step id="coach" n={1} title="Get your free coach" time="1 minute" open={open} setOpen={setOpen} done={done} onDone={finish}>
          <p>
            The GrindNow coach lives inside an AI chat app you may already have, like <strong>Claude</strong> or <strong>ChatGPT</strong>.
            A free account works. You give it the coach instructions once, and it takes it from there.
          </p>
          <CopyCoach />
          <div className="mt-3 flex flex-wrap gap-2 text-[15px]">
            <OutLink href="https://claude.ai/new">Open Claude</OutLink>
            <OutLink href="https://chatgpt.com/">Open ChatGPT</OutLink>
          </div>
          <p className="mt-2 text-[13px] text-muted">These buttons open the web. If you have the app on your phone, opening it there works too.</p>
          <TapThrough frames={coachFrames.slice(0, 1)} />
        </Step>

        <Step id="chat" n={2} title="Build your plan with the coach" time="10 to 20 minutes" open={open} setOpen={setOpen} done={done} onDone={finish}>
          <p>Chat until the plan feels right. You can ask for anything: shorter workouts, no running, vegetarian meals, home only.</p>
          <TapThrough frames={coachFrames.slice(1)} />
          <Callout>
            Keep that chat. Later, when you want changes, go back to it and say what to change. It will send you a new plan.
          </Callout>
        </Step>

        <Step id="install" n={3} title="Put GrindNow on your home screen" time="1 minute" open={open} setOpen={setOpen} done={done} onDone={finish}>
          {installed ? (
            <p className="flex items-center gap-2 font-semibold"><Check className="text-plate-green" aria-hidden /> You're already in the home-screen app. Nothing to do here.</p>
          ) : device === "computer" ? (
            <>
              <p>This step happens on your phone. Scan the code at the top of this page with your phone's camera, then pick iPhone or Android there.</p>
            </>
          ) : (
            <>
              {device === "iphone" && (
                <Callout warn>
                  <strong>On iPhone, do this before loading your plan.</strong> The home-screen app keeps its own storage, separate from Safari,
                  so a plan loaded in Safari won't show up in the app.
                </Callout>
              )}
              <p className="mt-3">
                {device === "iphone"
                  ? `Open ${APP_ADDRESS} in Safari, then follow the pictures. Swipe to see the next one.`
                  : `Open ${APP_ADDRESS} in Chrome, then follow the pictures. Swipe to see the next one.`}
              </p>
              <TapThrough frames={device === "iphone" ? iphoneFrames : androidFrames} />
            </>
          )}
        </Step>

        <Step id="load" n={4} title="Load your plan" time="30 seconds" open={open} setOpen={setOpen} done={done} onDone={finish}>
          <p>
            Copy the plan in the chat (step 2). Then open GrindNow <strong>from its home-screen icon</strong>. It starts on a sample plan: tap <strong>Load yours</strong>, then <strong>Paste plan</strong>.
          </p>
          <TapThrough
            frames={[
              { caption: <>Tap <strong>Paste plan</strong>. Your plan opens right away.</>, art: <PasteShot top="24.6%" height="9%" /> },
              ...(device !== "android"
                ? [{ caption: <>If your iPhone asks, tap <strong>Allow Paste</strong>.</>, note: "GrindNow only reads your clipboard when you tap Paste plan.", art: <AllowPaste /> }]
                : []),
            ]}
          />
          <PrimaryButton to="/import" className="mt-2">Go to Paste plan</PrimaryButton>
        </Step>

        <Step id="use" n={5} title="Find your way around" time="2 minutes" open={open} setOpen={setOpen} done={done} onDone={finish} last>
          <p>Everything is on the bar at the bottom of the screen.</p>
          <TapThrough frames={TOUR} />
        </Step>
      </ol>

      {done.length === STEPS.length && (
        <div className="mt-8 rounded-2xl bg-ink p-5 text-white">
          <p className="font-display text-[28px] font-bold leading-none">You're all set.</p>
          <p className="mt-2 text-white/80">Open GrindNow from your home screen whenever you train. It works with no signal.</p>
          <Link to="/" className="mt-4 inline-block rounded-xl bg-white px-4 py-2.5 font-semibold text-ink">Go to today</Link>
        </div>
      )}

      <section className="mt-12">
        <Heading>Stuck? Common questions</Heading>
        <div className="mt-4 divide-y divide-[var(--rule)] border-y border-rule">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3 text-[17px] font-semibold">
                {q} <ChevronDown size={20} aria-hidden className="shrink-0 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <div className="pb-4 text-[16px] text-muted">{a}</div>
            </details>
          ))}
        </div>
      </section>

      <button onClick={() => { setDone([]); setOpen("coach"); window.scrollTo(0, 0); }} className="mt-8 text-[14px] text-muted underline">
        Start the guide over
      </button>
    </Screen>
  );
}

function Progress({ done }: { done: number }) {
  return (
    <div className="mt-5 flex items-center gap-3" aria-label={`${done} of ${STEPS.length} steps done`}>
      <div className="flex flex-1 gap-1.5">
        {STEPS.map((s, i) => <span key={s} className={`h-2 flex-1 rounded-full transition-colors ${i < done ? "bg-plate-green" : "bg-[var(--rule)]"}`} />)}
      </div>
      <span className="text-[14px] font-semibold text-muted">{done} of {STEPS.length}</span>
    </div>
  );
}

function Step(props: {
  id: StepId; n: number; title: string; time: string; children: ReactNode; last?: boolean;
  open: StepId | null; setOpen: (s: StepId | null) => void; done: StepId[]; onDone: (s: StepId) => void;
}) {
  const { id, n, title, time, children, open, setOpen, done, onDone, last } = props;
  const isOpen = open === id, isDone = done.includes(id);
  return (
    <li id={`step-${id}`} className="scroll-mt-16 rounded-2xl border border-rule bg-surface">
      <button aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : id)} className="flex w-full items-center gap-4 p-4 text-left">
        <span className={`grid size-10 shrink-0 place-items-center rounded-full font-display text-[20px] font-bold ${isDone ? "bg-plate-green text-white" : isOpen ? "bg-accent text-accent-ink" : "bg-app text-muted"}`}>
          {isDone ? <Check size={22} aria-label="Done" /> : n}
        </span>
        <span className="flex-1">
          <span className="block text-[18px] font-semibold leading-tight">{title}</span>
          <span className="text-[14px] text-muted">{time}</span>
        </span>
        <ChevronDown size={22} aria-hidden className={`shrink-0 text-muted transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {isOpen && (
        <div className="border-t border-rule px-4 pt-4 pb-5 text-[17px]">
          {children}
          <button onClick={() => onDone(id)} className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-fg py-3.5 font-semibold text-[var(--bg)]">
            <Check size={20} aria-hidden /> {last ? "Got it" : "Done, next step"}
          </button>
        </div>
      )}
    </li>
  );
}

/** A swipeable row of pictures, one per tap, with captions under each. */
function TapThrough({ frames }: { frames: Frame[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const go = (to: number) => {
    const el = ref.current?.children[to] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  };
  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    const w = (el.children[0] as HTMLElement | undefined)?.offsetWidth ?? 1;
    setI(Math.min(frames.length - 1, Math.round(el.scrollLeft / (w + 16))));
  };
  return (
    <div className="mt-5">
      <div ref={ref} onScroll={onScroll} className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
        {frames.map((f, k) => (
          <div key={k} className="w-[272px] shrink-0 snap-center">
            {f.art}
            <p className="mt-4 text-[16px] leading-snug">
              {frames.length > 1 && <span className="mr-1.5 font-display text-[18px] font-bold text-accent">{k + 1}.</span>}
              {f.caption}
            </p>
            {f.note && <p className="mt-1.5 text-[14px] text-muted">{f.note}</p>}
          </div>
        ))}
      </div>
      {frames.length > 1 && (
        <div className="mt-3 flex items-center justify-between">
          <button aria-label="Previous picture" disabled={i === 0} onClick={() => go(i - 1)} className="grid size-11 place-items-center rounded-full border border-rule disabled:opacity-30"><ChevronLeft size={20} /></button>
          <div className="flex gap-1.5" aria-label={`Picture ${i + 1} of ${frames.length}`}>
            {frames.map((_, k) => <span key={k} className={`h-2 rounded-full transition-all ${k === i ? "w-6 bg-accent" : "w-2 bg-[var(--rule)]"}`} />)}
          </div>
          <button aria-label="Next picture" disabled={i === frames.length - 1} onClick={() => go(i + 1)} className="grid size-11 place-items-center rounded-full border border-rule disabled:opacity-30"><ChevronRight size={20} /></button>
        </div>
      )}
    </div>
  );
}

function CopyCoach() {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(COACH_TEXT);
      setState("copied");
      setTimeout(() => setState("idle"), 4000);
    } catch {
      setState("manual");
    }
  };
  return (
    <div className="mt-4">
      <PrimaryButton onClick={copy}>
        {state === "copied" ? <><Check aria-hidden /> Copied. Now paste it in a new chat</> : <><Copy aria-hidden /> Copy coach instructions</>}
      </PrimaryButton>
      {state === "manual" && (
        <div className="mt-3">
          <p className="text-[15px] text-muted">Your browser blocked copying. Press and hold the text below, choose Select All, then Copy.</p>
          <textarea readOnly value={COACH_TEXT} rows={5} onFocus={(e) => e.currentTarget.select()} className="mt-2 w-full rounded-lg border border-rule bg-app p-3 font-mono text-[12px]" />
        </div>
      )}
    </div>
  );
}

function OutLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1.5 rounded-xl border border-rule px-3.5 py-2 font-medium">
      {children} <ExternalLink size={15} aria-hidden className="text-muted" />
    </a>
  );
}

function Callout({ children, warn = false }: { children: ReactNode; warn?: boolean }) {
  return (
    <div className={`mt-4 flex gap-3 rounded-xl border-l-4 bg-app p-3.5 text-[15px] ${warn ? "border-plate-yellow" : "border-accent"}`}>
      {warn && <TriangleAlert size={20} aria-hidden className="mt-0.5 shrink-0 text-plate-yellow" />}
      <p>{children}</p>
    </div>
  );
}

function ScanToPhone() {
  const url = `${window.location.origin}${import.meta.env.BASE_URL}#/guide?step=install`;
  const svg = useMemo(() => renderSVG(url, { border: 2 }), [url]);
  return (
    <div className="mt-5 flex items-center gap-5 rounded-2xl bg-surface p-5">
      <div className="w-[132px] shrink-0 rounded-lg bg-white p-1 [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
      <div>
        <p className="flex items-center gap-2 font-semibold"><Smartphone size={18} aria-hidden /> Continue on your phone</p>
        <p className="mt-1 text-[15px] text-muted">
          GrindNow is made for your phone. Point your phone's camera at this code and tap the link that pops up. You can do steps 1 and 2 on either device.
        </p>
      </div>
    </div>
  );
}

const shot = (name: string, label: string) => (
  <figure role="img" aria-label={label} className="mx-auto w-[240px] overflow-hidden rounded-[34px] border-[7px] border-ink shadow-[0_18px_40px_-18px_rgba(20,28,43,0.45)] dark:border-[#3a465f]">
    <img src={guideImg(name)} alt="" width={390} height={844} loading="lazy" className="block h-auto w-full" />
  </figure>
);

const TOUR: Frame[] = [
  { caption: <><strong>Today</strong> shows today's workout, or your rest-day walk. Tap <strong>Start workout</strong> when you're ready.</>, art: shot("today.jpg", "The Today screen") },
  { caption: <><strong>Workout mode</strong> walks you through one set at a time. Tap <strong>Done</strong> after each set and a rest timer starts. Tap <strong>ⓘ</strong> for how to do the move.</>, art: shot("workout.jpg", "Workout mode") },
  { caption: <><strong>Week</strong> is your whole week at a glance. Each workout has its own colour.</>, art: shot("week.jpg", "The Week screen") },
  { caption: <><strong>Food</strong> has your daily targets, meal ideas, recipes and a grocery list you can tick off.</>, art: shot("food.jpg", "The Food screen") },
  { caption: <><strong>Plan</strong> holds your goals and tips. Load a new plan here, or switch back to an old one.</>, art: shot("plan.jpg", "The Plan screen") },
];

const FAQ: [string, ReactNode][] = [
  ["It says “That doesn't look like a GrindNow plan”", <>The copy probably missed part of the plan. Go back to the chat and tap <strong>Copy</strong> on the code block itself, not on a sentence. Still stuck? Ask the coach: “Please send my GrindNow plan again as one JSON block.”</>],
  ["I don't see “Add to Home Screen”", <>On iPhone, make sure you're in <strong>Safari</strong> (the compass icon). Other browsers on iPhone may not offer it. In the share list, scroll down or tap <strong>More</strong>. On Android, use <strong>Chrome</strong> and look for <strong>Add to home screen</strong> or <strong>Install app</strong> in the ⋮ menu.</>],
  ["My plan isn't in the app (iPhone)", <>On iPhone, Safari and the home-screen app keep separate storage. Open GrindNow <strong>from the home-screen icon</strong> and tap Paste plan there. If the coach gave you a link, use Copy and Paste plan instead of tapping the link.</>],
  ["How do I change my plan?", <>Go back to the same chat and tell the coach what to change, like “make Mondays 30 minutes”. Copy the new plan and tap <strong>Plan</strong>, then <strong>Load a new plan</strong>. Your old plan stays under Past plans.</>],
  ["Do I need internet at the gym?", <>No. Once GrindNow is on your home screen, it works with no signal. Exercise photos are saved the first time you see them. Only the “Opens the web” video links need internet.</>],
  ["Is my information private?", <>Yes. Your plan and workout log are saved only on your phone. GrindNow has no accounts, no tracking, and never sends your plan anywhere. Your chat with the coach is covered by your AI chat app's own privacy settings.</>],
  ["I got a new phone", <>On the old phone, open <strong>Plan</strong> and tap <strong>Save a copy of this plan</strong>, then send the file to yourself. Or just copy the plan from your coach chat again and paste it on the new phone.</>],
];
