/**
 * Drawings for the setup guide. Phone screens are drawn in HTML, not
 * screenshotted, so they stay sharp, follow light/dark mode, and need no
 * third-party images. Each one marks the thing to tap with a pulsing ring.
 */
import type { ReactNode } from "react";
import { ChevronLeft, MoreHorizontal, MoreVertical, Share, Plus, ArrowUp, Copy, Bookmark, BookOpen, Star, Search, Lock, RotateCw, Download } from "lucide-react";

const base = import.meta.env.BASE_URL;
export const guideImg = (name: string) => `${base}guide/${name}`;

/** A phone outline. Content inside is laid out on a 240 x 480 canvas. */
export function Phone({ children, label }: { children: ReactNode; label: string }) {
  return (
    <figure role="img" aria-label={label} className="mx-auto w-[240px] shrink-0">
      <div className="relative h-[480px] overflow-hidden rounded-[34px] border-[7px] border-ink bg-[#f7f7f8] text-[#111] shadow-[0_18px_40px_-18px_rgba(20,28,43,0.45)] dark:border-[#3a465f]">
        <div className="absolute top-1.5 left-1/2 z-30 h-[18px] w-[70px] -translate-x-1/2 rounded-full bg-ink dark:bg-black" />
        {children}
      </div>
    </figure>
  );
}

/** The pulsing "tap here" ring, wrapped around its target. */
export function Tap({ children, className = "", round = false }: { children: ReactNode; className?: string; round?: boolean }) {
  return (
    <span className={`relative inline-flex ${className}`}>
      <span aria-hidden className={`pointer-events-none absolute -inset-1.5 animate-ping border-[3px] border-plate-red opacity-60 ${round ? "rounded-full" : "rounded-xl"}`} />
      <span aria-hidden className={`pointer-events-none absolute -inset-1.5 border-[3px] border-plate-red ${round ? "rounded-full" : "rounded-xl"}`} />
      {children}
    </span>
  );
}

/** A blurred stand-in for the GrindNow page behind browser menus. */
function PageBehind({ dim = false, top = 48 }: { dim?: boolean; top?: number }) {
  return (
    <div className={`absolute inset-0 px-4 ${dim ? "opacity-40" : ""}`} style={{ paddingTop: top }}>
      <p className="font-display text-[30px] font-bold leading-none text-ink">Bring your plan in</p>
      <p className="mt-2 text-[11px] text-steel">In the chat with your coach, tap Copy on the plan.</p>
      <div className="mt-4 rounded-xl bg-plate-blue py-2.5 text-center font-display text-[15px] font-bold text-white">Paste plan</div>
    </div>
  );
}

function AppIcon({ size = 44 }: { size?: number }) {
  return <img src={`${base}logo.svg`} alt="" width={size} height={size} className="rounded-[22%] shadow-sm" />;
}

function HomeScreen({ highlight }: { highlight: boolean }) {
  const tiles = ["#7cb0f0", "#f4c95d", "#89d49a", "#f29a8a", "#b9a3f0", "#9fd8e6", "#f0b37c"];
  return (
    <div className="absolute inset-0 bg-gradient-to-b from-[#6d8fc9] to-[#a4b9de] px-5 pt-14">
      <div className="grid grid-cols-4 gap-x-3 gap-y-4">
        {tiles.map((c, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <div className="size-[42px] rounded-[22%]" style={{ background: c }} />
            <div className="h-1.5 w-8 rounded bg-white/50" />
          </div>
        ))}
        <div className="flex flex-col items-center gap-1">
          {highlight ? <Tap><AppIcon size={42} /></Tap> : <AppIcon size={42} />}
          <span className="text-[9px] font-medium text-white">GrindNow</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- iPhone (Safari, iOS 26) ---------- */

function SafariBar({ tapMore }: { tapMore?: boolean }) {
  const more = <span className="grid size-8 place-items-center rounded-full bg-white shadow"><MoreHorizontal size={18} /></span>;
  return (
    <div className="absolute inset-x-2.5 bottom-4 z-10 flex items-center gap-1.5">
      <span className="grid size-8 place-items-center rounded-full bg-white shadow"><ChevronLeft size={18} /></span>
      <span className="flex h-8 flex-1 items-center justify-center rounded-full bg-white text-[10px] shadow">kadarius0719.github.io</span>
      {tapMore ? <Tap round>{more}</Tap> : more}
    </div>
  );
}

function Row({ icon, label, tap = false }: { icon: ReactNode; label: string; tap?: boolean }) {
  const row = (
    <span className="flex w-full items-center justify-between rounded-lg bg-white px-3 py-2 text-[12px] font-medium">
      {label} <span className="text-[#555]">{icon}</span>
    </span>
  );
  return tap ? <Tap className="w-full">{row}</Tap> : row;
}

export const iphoneFrames = [
  {
    caption: (
      <>Open GrindNow in <strong>Safari</strong>. Tap the <strong>•••</strong> button next to the address bar.</>
    ),
    note: "On older iPhones, tap the Share button (a square with an arrow) at the bottom instead, and skip the next picture.",
    art: (
      <Phone label="Safari with the more button highlighted">
        <PageBehind />
        <SafariBar tapMore />
      </Phone>
    ),
  },
  {
    caption: <>Tap <strong>Share</strong>.</>,
    art: (
      <Phone label="Safari menu with Share highlighted">
        <PageBehind dim />
        <div className="absolute right-2.5 bottom-16 z-10 w-[150px] space-y-1 rounded-2xl bg-[#ececef] p-1.5 shadow-lg">
          <Row icon={<Share size={14} />} label="Share" tap />
          <Row icon={<Bookmark size={14} />} label="Add Bookmark" />
          <Row icon={<BookOpen size={14} />} label="Reader" />
        </div>
        <SafariBar />
      </Phone>
    ),
  },
  {
    caption: <>Scroll down a little and tap <strong>Add to Home Screen</strong>.</>,
    note: "Don't see it? Tap More at the bottom of the list.",
    art: (
      <Phone label="Share sheet with Add to Home Screen highlighted">
        <PageBehind dim />
        <div className="absolute inset-x-0 bottom-0 z-10 space-y-1.5 rounded-t-3xl bg-[#ececef] px-2.5 pt-3 pb-5 shadow-lg">
          <div className="mb-2 flex items-center gap-2 px-1">
            <AppIcon size={28} />
            <div className="text-[11px] leading-tight"><p className="font-semibold">GrindNow</p><p className="text-[#666]">kadarius0719.github.io</p></div>
          </div>
          <Row icon={<Copy size={14} />} label="Copy" />
          <Row icon={<BookOpen size={14} />} label="Add to Reading List" />
          <Row icon={<Plus size={14} className="rounded-[3px] border border-current" />} label="Add to Home Screen" tap />
          <Row icon={<Star size={14} />} label="Add to Favorites" />
        </div>
      </Phone>
    ),
  },
  {
    caption: <>Leave <strong>Open as Web App</strong> switched on, then tap <strong>Add</strong>.</>,
    art: (
      <Phone label="Add to Home Screen dialog with Add highlighted">
        <div className="absolute inset-0 bg-[#ececef] px-3 pt-9">
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-plate-blue">Cancel</span>
            <span className="font-semibold">Add to Home Screen</span>
            <Tap><span className="px-1 font-semibold text-plate-blue">Add</span></Tap>
          </div>
          <div className="mt-5 flex items-center gap-3 rounded-xl bg-white p-3">
            <AppIcon size={40} />
            <div className="flex-1 text-[12px]"><p className="border-b border-[#ddd] pb-1">GrindNow</p><p className="pt-1 text-[10px] text-[#777]">kadarius0719.github.io</p></div>
          </div>
          <div className="mt-3 flex items-center justify-between rounded-xl bg-white p-3 text-[12px]">
            Open as Web App
            <span className="flex h-5 w-9 items-center justify-end rounded-full bg-plate-green p-0.5"><span className="size-4 rounded-full bg-white" /></span>
          </div>
        </div>
      </Phone>
    ),
  },
  {
    caption: <>Done. GrindNow is on your home screen. <strong>Always open it from this icon</strong>, not from Safari.</>,
    art: (
      <Phone label="Home screen with the GrindNow icon">
        <HomeScreen highlight />
      </Phone>
    ),
  },
];

/* ---------- Android (Chrome) ---------- */

function ChromeBar({ tapMenu }: { tapMenu?: boolean }) {
  const menu = <span className="grid size-7 place-items-center"><MoreVertical size={18} /></span>;
  return (
    <div className="absolute inset-x-0 top-6 z-10 flex items-center gap-1 bg-white px-2 py-2">
      <span className="flex h-7 flex-1 items-center gap-1.5 rounded-full bg-[#eef0f3] px-2.5 text-[10px]"><Lock size={10} /> kadarius0719.github.io</span>
      <span className="grid size-6 place-items-center rounded border border-[#999] text-[9px]">1</span>
      {tapMenu ? <Tap round>{menu}</Tap> : menu}
    </div>
  );
}

export const androidFrames = [
  {
    caption: <>Open GrindNow in <strong>Chrome</strong>. Tap the <strong>⋮</strong> button in the top-right corner.</>,
    note: "Chrome may also pop up its own Install banner. If it does, just tap Install and skip ahead.",
    art: (
      <Phone label="Chrome with the menu button highlighted">
        <PageBehind top={80} />
        <ChromeBar tapMenu />
      </Phone>
    ),
  },
  {
    caption: <>Tap <strong>Add to home screen</strong>.</>,
    note: "Some phones call it Install app. Either one is right.",
    art: (
      <Phone label="Chrome menu with Add to home screen highlighted">
        <PageBehind dim top={80} />
        <ChromeBar />
        <div className="absolute top-14 right-1.5 z-20 w-[170px] space-y-0.5 rounded-xl bg-white p-1.5 text-[12px] shadow-xl">
          <div className="flex justify-around border-b border-[#eee] pb-1.5 text-[#555]"><ArrowUp size={14} className="-rotate-90" /><Star size={14} /><Download size={14} /><RotateCw size={14} /></div>
          <p className="px-2 py-1.5">New tab</p>
          <p className="px-2 py-1.5">History</p>
          <p className="px-2 py-1.5">Bookmarks</p>
          <Tap className="w-full"><span className="w-full rounded-lg bg-white px-2 py-1.5 font-medium">Add to home screen</span></Tap>
          <p className="px-2 py-1.5">Settings</p>
        </div>
      </Phone>
    ),
  },
  {
    caption: <>Tap <strong>Install</strong>.</>,
    art: (
      <Phone label="Install dialog with Install highlighted">
        <PageBehind dim top={80} />
        <div className="absolute inset-x-3 top-1/3 z-10 rounded-2xl bg-white p-4 text-[12px] shadow-xl">
          <p className="text-[14px] font-semibold">Install app</p>
          <div className="mt-3 flex items-center gap-2.5"><AppIcon size={34} /><div><p className="font-medium">GrindNow</p><p className="text-[10px] text-[#777]">kadarius0719.github.io</p></div></div>
          <div className="mt-4 flex justify-end gap-4 font-semibold text-plate-blue">
            <span className="py-1">Cancel</span>
            <Tap><span className="px-1 py-1">Install</span></Tap>
          </div>
        </div>
      </Phone>
    ),
  },
  {
    caption: <>Done. GrindNow is on your home screen and works with no signal.</>,
    art: (
      <Phone label="Home screen with the GrindNow icon">
        <HomeScreen highlight />
      </Phone>
    ),
  },
];

/* ---------- The coach chat (any AI chat app) ---------- */

function ChatShell({ children, input }: { children: ReactNode; input: ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col bg-white pt-8">
      <div className="flex items-center justify-between border-b border-[#eee] px-3 pb-2 text-[11px] font-semibold text-[#444]">
        <span>New chat</span><Search size={13} />
      </div>
      <div className="flex-1 space-y-2.5 overflow-hidden px-3 pt-3 text-[11px] leading-snug">{children}</div>
      <div className="flex items-end gap-1.5 border-t border-[#eee] px-2.5 pt-2 pb-5">{input}</div>
    </div>
  );
}

const You = ({ children }: { children: ReactNode }) => <p className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-md bg-[#e9edf3] px-3 py-2">{children}</p>;
const Coach = ({ children }: { children: ReactNode }) => <div className="max-w-[92%]">{children}</div>;

export const coachFrames = [
  {
    caption: <>Open your AI chat app and start a <strong>new chat</strong>. Press and hold in the message box, tap <strong>Paste</strong>, then tap <strong>Send</strong>.</>,
    art: (
      <Phone label="A chat app with the coach instructions pasted and Send highlighted">
        <ChatShell
          input={
            <>
              <span className="flex-1 rounded-2xl border border-[#ddd] px-2.5 py-2 text-[10px] leading-snug text-[#333]">
                Please be my GrindNow coach. Follow these instructions… <span className="text-[#999]">--- name: grindnow-coach …</span>
              </span>
              <Tap round><span className="grid size-8 place-items-center rounded-full bg-ink text-white"><ArrowUp size={16} /></span></Tap>
            </>
          }
        >
          <p className="pt-16 text-center font-display text-[20px] font-bold text-[#bbb]">How can I help?</p>
        </ChatShell>
      </Phone>
    ),
  },
  {
    caption: <>The coach asks about your goals, schedule, equipment and food. Answer in your own words, like texting a friend.</>,
    art: (
      <Phone label="The coach asking questions in the chat">
        <ChatShell input={<span className="flex-1 rounded-2xl border border-[#ddd] px-2.5 py-2 text-[10px] text-[#999]">Reply…</span>}>
          <Coach>Hey! Let's build your plan. What's your main goal, and why does it matter to you?</Coach>
          <You>Lose about 20 lb and keep up with my kids</You>
          <Coach>Love that. How many days a week can you train, and for how long?</Coach>
          <You>3 days, 40 min. I have dumbbells at home</You>
        </ChatShell>
      </Phone>
    ),
  },
  {
    caption: <>When you're happy with the plan, say <strong>"looks good"</strong>. The coach sends a block of code-looking text. That's your plan. Tap <strong>Copy</strong> on it.</>,
    note: "You don't need to read the code. If you can't find a Copy button, press and hold the block and choose Copy.",
    art: (
      <Phone label="The finished plan in the chat with the Copy button highlighted">
        <ChatShell input={<span className="flex-1 rounded-2xl border border-[#ddd] px-2.5 py-2 text-[10px] text-[#999]">Reply…</span>}>
          <You>Looks good!</You>
          <Coach>
            <p>Here's your GrindNow plan.</p>
            <div className="mt-2 overflow-hidden rounded-lg bg-[#1e2433] text-[9px] text-[#cfd6e4]">
              <div className="flex items-center justify-between bg-[#2a3142] px-2 py-1 text-[10px]">
                <span>json</span>
                <Tap><span className="flex items-center gap-1 rounded px-1 py-0.5 text-white"><Copy size={11} /> Copy</span></Tap>
              </div>
              <pre className="px-2 py-1.5 font-mono leading-tight">{`{
  "schemaVersion": "1.0",
  "title": "8-Week Reset",
  "workouts": [ … ],
  …
}`}</pre>
            </div>
          </Coach>
        </ChatShell>
      </Phone>
    ),
  },
];

/* ---------- Loading the plan (a real screenshot, annotated) ---------- */

export function PasteShot({ top, height }: { top: string; height: string }) {
  return (
    <Phone label="GrindNow with the Paste plan button highlighted">
      <img src={guideImg("import.jpg")} alt="" className="absolute inset-0 h-full w-full object-cover object-top" />
      {/* Ring over the Paste plan button; position measured on the screenshot. */}
      <span aria-hidden className="absolute inset-x-[4%] animate-ping rounded-xl border-[3px] border-plate-red opacity-60" style={{ top, height }} />
      <span aria-hidden className="absolute inset-x-[4%] rounded-xl border-[3px] border-plate-red" style={{ top, height }} />
    </Phone>
  );
}

export function AllowPaste() {
  return (
    <Phone label="iPhone asking to allow paste, with Allow Paste highlighted">
      <img src={guideImg("import.jpg")} alt="" className="absolute inset-0 h-full w-full object-cover object-top opacity-50" />
      <div className="absolute inset-x-3 top-[38%] z-10 rounded-2xl bg-[#f0f0f3] text-center text-[11px] shadow-xl">
        <p className="px-3 pt-3 font-semibold">“GrindNow” would like to paste from your chat app</p>
        <p className="px-3 pt-1 pb-3 text-[#666]">Do you want to allow this?</p>
        <div className="grid grid-cols-2 border-t border-[#ddd] text-plate-blue">
          <span className="border-r border-[#ddd] py-2">Don't Allow</span>
          <Tap className="justify-center"><span className="block w-full py-2 font-semibold">Allow Paste</span></Tap>
        </div>
      </div>
    </Phone>
  );
}

