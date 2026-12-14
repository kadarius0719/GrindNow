/** Everything the app keeps lives here, in IndexedDB on the phone. */
import { createStore, get, set, del } from "idb-keyval";
import type { Plan } from "../plan/schema.ts";

const db = createStore("grindnow", "kv");

export type SavedPlan = { plan: Plan; importedAt: string };
export type SetLog = Record<string, true>; // stepKey -> done

export const store = {
  getCurrent: () => get<SavedPlan>("plan:current", db),
  async setCurrent(plan: Plan) {
    const prev = await get<SavedPlan>("plan:current", db);
    if (prev && prev.plan.planId !== plan.planId) {
      const history = (await get<SavedPlan[]>("plan:history", db)) ?? [];
      await set("plan:history", [prev, ...history.filter((h) => h.plan.planId !== prev.plan.planId)].slice(0, 10), db);
    }
    const saved = { plan, importedAt: new Date().toISOString() };
    await set("plan:current", saved, db);
    return saved;
  },
  getHistory: async () => (await get<SavedPlan[]>("plan:history", db)) ?? [],
  async restore(planId: string) {
    const history = await store.getHistory();
    const hit = history.find((h) => h.plan.planId === planId);
    if (hit) await store.setCurrent(hit.plan);
    await set("plan:history", (await store.getHistory()).filter((h) => h.plan.planId !== planId), db);
  },
  clearCurrent: () => del("plan:current", db),

  getLog: async (key: string) => (await get<SetLog>(`log:${key}`, db)) ?? {},
  setLog: (key: string, log: SetLog) => set(`log:${key}`, log, db),

  getChecks: async (key: string) => (await get<Record<string, boolean>>(`checks:${key}`, db)) ?? {},
  setChecks: (key: string, v: Record<string, boolean>) => set(`checks:${key}`, v, db),
};
