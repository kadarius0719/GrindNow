/**
 * Built-in example plans, bundled with the app (and precached for offline).
 *
 * Because the app already holds them, their links carry only a name:
 * `https://<app>/#/example/youth-soccer-age11` instead of the whole plan.
 * Adding a file `examples/<id>.plan.json` adds an example; nothing else to edit.
 */
import index from "virtual:examples-index";

const loaders = import.meta.glob<unknown>("../../examples/*.plan.json", { import: "default" });

const idOf = (path: string) => path.split("/").pop()!.replace(/\.plan\.json$/, "");

export type ExampleInfo = { id: string; title: string; planId: string };

export const EXAMPLES: ExampleInfo[] = [...(index as ExampleInfo[])].sort((a, b) => a.title.localeCompare(b.title));

/** The sample a first-time visitor sees, so the app opens on a real plan instead of an empty screen. */
export const DEFAULT_EXAMPLE = "youth-soccer-age11";

export const exampleById = (id: string) => EXAMPLES.find((e) => e.id === id);
export const exampleByPlanId = (planId: string) => EXAMPLES.find((e) => e.planId === planId);

/** Loads an example plan's JSON (not yet validated), or null if there's no such example. */
export async function loadExample(id: string): Promise<unknown | null> {
  const path = Object.keys(loaders).find((p) => idOf(p) === id);
  return path ? loaders[path]() : null;
}

/** The short link for an example, e.g. `https://…/GrindNow/#/example/youth-soccer-age11`. */
export const exampleLink = (id: string, base = appBase()) => `${base}#/example/${id}`;

/** The app's own address, e.g. `https://kadarius0719.github.io/GrindNow/`. */
export const appBase = () => `${window.location.origin}${import.meta.env.BASE_URL}`;
