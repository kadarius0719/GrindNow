# Developing GrindNow

This page is for people changing the code. If you just want to use GrindNow,
go back to the [README](../README.md).

```
Coach chat (skill)  ──  one JSON plan  ──▶  GrindNow app (this repo)
interviews, agrees,      schema v1.0         prebuilt PWA, reads any valid plan,
researches, writes                           stores it on the phone, works offline
```

## What's in here

| Path | What it is |
|---|---|
| `src/plan/schema.ts` | The plan format (Zod 4). Single source of truth for the chat's output and the app's input. |
| `schema/plan.schema.json` | JSON Schema generated from it (`npm run schema:json`). |
| `src/plan/transport.ts` | Paste, link and file import. Links: `#/example/<id>` for built-in samples, `#/import?z=…` (packed, see `compact.ts`) or the older `#/import?p=…` for any plan. Nothing after `#` is sent to a server. |
| `src/plan/compact.ts` | Packs a plan for links: drops defaults, rebuilds standard library photos, short key codes. About 11% shorter links. |
| `src/plan/examples.ts` | Built-in sample plans, loaded by name from short links. Add `examples/<id>.plan.json` to add one. |
| `skill/grindnow-coach/SKILL.md` | The coaching skill: interview, agree, research, output, hand off. |
| `examples/` | Valid example plans, built into the app as samples. `npm run validate` checks them and their link round-trip. |
| `src/` | The app: Vite 8, React 19, Tailwind 4, Motion, vite-plugin-pwa (Workbox), IndexedDB. |
| `docs/design.md` | Why it's built this way, and the delivery decision. |

## Privacy rules the code enforces

- A production Content-Security-Policy allows the app to load only its own
  files. No analytics, CDNs, web fonts, or remote images.
- Exercise photos come from the public-domain
  [free-exercise-db](https://github.com/yuhonas/free-exercise-db), copied into
  the build at a pinned commit and served from the app's own origin.
- Tutorial links in a plan open only when tapped, and say "Opens the web".
- The plan, workout log, and grocery checks live in IndexedDB on the phone.

## Develop

```bash
npm install
npm run fetch-library   # one time: exercise photos into public/exercises (about 100 MB, git-ignored)
npm run dev             # then open http://localhost:5173 and paste examples/beginner-fat-loss.plan.json
npm run make-link -- my-plan.json http://localhost:5173/   # prints an import link (for a file in examples/, the short #/example/ link)
npm run build && npm run preview
```

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which validates the
examples, fetches the photo library, builds, and publishes to GitHub Pages.
Turn it on once under **Settings → Pages → Source: GitHub Actions**. Pages on a
private repository needs a paid GitHub plan; a public repository works on the
free plan. The app holds no personal data, so either is safe.

## The setup guide

The in-app guide lives at `#/guide` (`src/routes/Guide.tsx`). Its phone
drawings are HTML in `src/components/GuideArt.tsx`; the app screenshots it
shows are in `public/guide/`. The "Copy coach instructions" button copies
`skill/grindnow-coach/SKILL.md`, bundled at build time, so editing the skill
updates the guide too.

The pictures in the README (`docs/images/`) are screenshots of the guide. If
you change the guide, retake them so the two match.
