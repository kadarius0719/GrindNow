# GrindNow: plan format and session-to-phone pipeline

Status: v1, 2026-12-13. Decision: hosted app shell, plan stays on the phone.

## The idea in one picture

```
 Chat session ──(1 JSON plan, schema v1)──▶  GrindNow app (fixed, prebuilt PWA)
  asks goals,                                  validates with the same schema,
  researches,                                  stores the plan on the phone,
  emits plan                                   works fully offline, home-screen icon
```

The app is **not rebuilt per user**. It is one fixed, prebuilt app that *ingests*
any valid plan at runtime. That is what makes it "automagic" and ephemeral:
a new plan is just a new JSON document, imported in a couple of taps, and
the app re-renders around it (including a per-plan accent colour).

## 1. The format (this folder)

| File | What it is |
|---|---|
| `src/plan/schema.ts` | The source of truth. Zod 4 schema + TypeScript types + `parsePlan()` with friendly errors. |
| `schema/plan.schema.json` | JSON Schema generated from it (`npm run gen:json-schema`). Give this to the chat session as its output contract. |
| `src/plan/transport.ts` | Paste / link / file import helpers, shared by the app and the producer. |
| `examples/beginner-fat-loss.plan.json` | A full, valid example (8 weeks, 2 workouts, 9 exercises, nutrition, 2 recipes). |
| `scripts/` | `validate`, `gen:json-schema`, `make-link`. |

What a plan holds: `profile`, `goals` (with measurable targets and the user's
"why"), `schedule` (a 7-day pattern, length in weeks, progression rules),
`workouts` → `blocks` (straight / superset / circuit / EMOM / AMRAP /
intervals) → prescriptions (sets, reps or time or distance, load as kg / RPE /
RIR / %1RM, rest, tempo), `exercises` (cues, steps, mistakes, swaps, media),
`nutrition` (targets, sample days, grocery list, supplements), `recipes`,
`tips`, `sources`, `disclaimer`.

Design choices worth knowing:

- **Versioned**: `schemaVersion: "1.0"`. Additive changes bump the minor;
  the app keeps a migration per major.
- **Cross-references are checked**: unknown workout, exercise, or recipe ids,
  duplicate ids, and duplicate weekdays are all rejected with a path to the
  problem, so the chat can self-correct before the user ever sees an error.
- **Metric in, either unit out**: the plan stores kg/cm/g; the app displays
  imperial when `profile.units` says so.
- **Media never hot-links.** Three kinds only:
  - `library`: images from the exercise library *bundled inside the app*
    ([free-exercise-db](https://github.com/yuhonas/free-exercise-db), 887
    exercises with photos, public domain / Unlicense). The chat just names
    `Goblet_Squat/0.jpg`.
  - `embedded`: a small data-URL image (capped ~150 KB) for anything custom.
  - `external`: a tutorial link the user can *choose* to tap, shown as
    "opens the web". Never auto-loaded.

## 2. The fixed app stack (all current majors, checked on npm today)

| Piece | Choice | Why |
|---|---|---|
| Build | Vite 8 + TypeScript | Fast, standard, first-class PWA plugin |
| UI | React 19 | Biggest ecosystem of well-designed components |
| Styling | Tailwind CSS 4.3 (`@tailwindcss/vite`) | Design tokens in CSS, per-plan accent is one CSS variable |
| Components | shadcn/ui (on Radix) | Accessible, beautiful defaults, code we own and restyle |
| Motion | Motion 15 | Swipe between days/sets, satisfying set-complete feedback |
| Icons | lucide-react | Consistent, tree-shaken |
| Routing | React Router 8 | Today / Week / Workout / Exercise / Food / Recipe |
| Offline + install | vite-plugin-pwa 2 (Workbox) | Precaches the whole app, generates manifest and icons |
| Storage | IndexedDB via idb-keyval | Plan, workout log, checked-off sets stay on the phone |
| Schema | Zod 4 | One schema for the chat contract, validation, and types |

Runtime rule: a strict Content-Security-Policy (`default-src 'self'`,
no `connect-src` beyond self) so the app *cannot* call out even by accident.
No analytics, no fonts from CDNs, no external images.

## 3. Session → phone: the recommended path

**The constraint that decides everything:** a home-screen app that works
offline needs a service worker, and phones only allow service workers on
**HTTPS** (or `localhost` on the same device). A laptop serving
`http://192.168.x.x` gives you a page, but not an offline app, and it dies
when the laptop sleeps or you leave the Wi-Fi. Self-signed certificates
mean scary warnings and setup steps. So "serve it from my laptop" is the
wrong path for non-technical users.

**Recommended: host the empty app shell once, keep every plan on the phone.**

- We publish the prebuilt app (no user data in it, ever) to a free static
  HTTPS host such as GitHub Pages or Cloudflare Pages. It is the same files
  for everyone.
- The plan never goes to that host. It reaches the phone in one of three ways:
  1. **Paste** (works for everyone, no tools): tap "copy" on the plan block in
     the chat, open GrindNow, tap **Paste plan**.
  2. **Link**: everything after `#` is never sent to any server.
     - Built-in samples are in the app already, so their link is just a name:
       `https://…/#/example/youth-soccer-age11` (68 characters).
     - Any other plan rides in the link, packed and compressed:
       `https://…/#/import?z=<data>`. A large custom plan is still about 12,600
       characters, because the coaching text itself is most of it. Chats hide
       it behind link text, and on iPhone the person copies the link and taps
       **Paste plan** in the home-screen app (Safari keeps separate storage).
     - The Plan tab has **Open on another device**: a QR code for samples,
       and a Copy link button for any plan.
  3. **File**: open a `.grindnow.json` from Files, Downloads, or AirDrop.
- After the first open, everything is cached on the phone. It works in
  airplane mode at the gym.

**What the user does, first time (about 30 seconds):**

1. Tap the link from the chat (or open the app and paste).
2. Share → **Add to Home Screen** (iPhone) or **Install app** (Android).
   Since iOS 26, home-screen sites open as full-screen web apps by default.
3. Done. The GrindNow icon is on the home screen.

**Every plan after that:** tap the new link or paste. Same icon, new plan.
The app keeps the previous plan in a "past plans" list.

**Fallbacks** (for people who refuse any hosting): a single-file
`grindnow.html` with the plan baked in (via `vite-plugin-singlefile`) for
desktop viewing, and a one-command local server for Wi-Fi viewing. Both work,
but neither gives an offline phone icon reliably, so they are not the default.

## 4. What's next

1. Beau picks the delivery path and a repository.
2. Build the app shell against `examples/beginner-fat-loss.plan.json`.
3. Write the chat session prompt, with `plan.schema.json` as its output contract
   and the free-exercise-db id list as its image vocabulary.

## Sources

- iOS web app support, incl. iOS 26 "open as web app" default: https://firt.dev/notes/pwa-ios/
- Secure contexts (service workers need HTTPS): https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts
- Exercise library: https://github.com/yuhonas/free-exercise-db
- Package versions: npm registry, checked 2026-12-13
