import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Plan, Exercise, Workout, Recipe } from "../plan/schema.ts";
import { store, type SavedPlan } from "./store.ts";
import { warmPlanImages } from "./media.ts";
import { inkOn, plateFor } from "./plates.ts";

type Ctx = {
  ready: boolean;
  saved: SavedPlan | null;
  plan: Plan | null;
  install: (plan: Plan) => Promise<void>;
  reload: () => Promise<void>;
  exercise: (id: string) => Exercise | undefined;
  workout: (id: string) => Workout | undefined;
  recipe: (id: string) => Recipe | undefined;
  plate: (workoutId: string) => string;
};

const PlanContext = createContext<Ctx | null>(null);

export function PlanProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<SavedPlan | null>(null);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    setSaved((await store.getCurrent()) ?? null);
    setReady(true);
  }, []);
  useEffect(() => { void reload(); }, [reload]);

  const install = useCallback(async (plan: Plan) => {
    setSaved(await store.setCurrent(plan));
    void warmPlanImages(plan);
  }, []);

  const plan = saved?.plan ?? null;

  // Theme: plan accent + light/dark mode on <html>.
  useEffect(() => {
    const root = document.documentElement;
    const accent = plan?.theme.accent;
    if (accent) {
      root.style.setProperty("--accent", accent);
      root.style.setProperty("--accent-ink", inkOn(accent));
    } else {
      root.style.removeProperty("--accent");
      root.style.removeProperty("--accent-ink");
    }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const mode = plan?.theme.mode ?? "system";
      root.dataset.mode = mode === "system" ? (mq.matches ? "dark" : "light") : mode;
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [plan]);

  const value = useMemo<Ctx>(() => {
    const ex = new Map(plan?.exercises.map((e) => [e.id, e]));
    const wo = new Map(plan?.workouts.map((w, i) => [w.id, { w, i }]));
    const rc = new Map(plan?.recipes.map((r) => [r.id, r]));
    return {
      ready, saved, plan, install, reload,
      exercise: (id) => ex.get(id),
      workout: (id) => wo.get(id)?.w,
      recipe: (id) => rc.get(id),
      plate: (id) => plateFor(wo.get(id)?.i ?? 0),
    };
  }, [ready, saved, plan, install, reload]);

  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>;
}

export function usePlan() {
  const ctx = useContext(PlanContext);
  if (!ctx) throw new Error("usePlan outside PlanProvider");
  return ctx;
}

/** For screens that only render once a plan exists. */
export function useLoadedPlan() {
  const ctx = usePlan();
  if (!ctx.plan) throw new Error("no plan loaded");
  return { ...ctx, plan: ctx.plan };
}
