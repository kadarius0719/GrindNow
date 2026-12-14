import type { Plan, Media } from "../plan/schema.ts";

export const libraryUrl = (key: string) => `${import.meta.env.BASE_URL}exercises/${key}`;

/** Image src for library/embedded media; external media is never auto-loaded. */
export const imageSrc = (m: Media) => (m.kind === "library" ? libraryUrl(m.key) : m.kind === "embedded" ? m.dataUrl : null);

/**
 * After a plan is imported, fetch its exercise photos once (from this app's
 * own origin) so the service worker keeps them for offline use.
 */
export async function warmPlanImages(plan: Plan) {
  const keys = new Set<string>();
  for (const e of plan.exercises) for (const m of e.media) if (m.kind === "library") keys.add(m.key);
  for (const r of plan.recipes) for (const m of r.media) if (m.kind === "library") keys.add(m.key);
  await Promise.allSettled([...keys].map((k) => fetch(libraryUrl(k))));
  try { await navigator.storage?.persist?.(); } catch { /* best effort */ }
}
