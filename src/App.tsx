import { HashRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import { useEffect, useRef, useState } from "react";
import { DEFAULT_EXAMPLE, loadExample } from "./plan/examples.ts";
import { parsePlan } from "./plan/schema.ts";
import { PlanProvider, usePlan } from "./lib/plan-context.tsx";
import { TabBar } from "./components/TabBar.tsx";
import { ImportScreen } from "./routes/Import.tsx";
import { TodayScreen } from "./routes/Today.tsx";
import { WeekScreen } from "./routes/Week.tsx";
import { WorkoutScreen } from "./routes/Workout.tsx";
import { SessionScreen } from "./routes/Session.tsx";
import { ExerciseScreen } from "./routes/Exercise.tsx";
import { FoodScreen } from "./routes/Food.tsx";
import { RecipeScreen } from "./routes/Recipe.tsx";
import { PlanScreen } from "./routes/PlanInfo.tsx";
import { NotFound } from "./routes/NotFound.tsx";
import { GuideScreen } from "./routes/Guide.tsx";

/**
 * Screens that need a plan. A first-time visitor gets the default sample plan,
 * so the app opens on something real; loading their own plan replaces it.
 * If the sample can't load, everything leads to Import.
 */
function WithPlan() {
  const { ready, plan, install } = usePlan();
  const { pathname } = useLocation();
  const [sampleFailed, setSampleFailed] = useState(false);
  const started = useRef(false);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    if (!ready || plan || started.current) return;
    started.current = true;
    void loadExample(DEFAULT_EXAMPLE)
      .then((json) => {
        const r = parsePlan(json);
        return r.ok ? install(r.plan) : setSampleFailed(true);
      })
      .catch(() => setSampleFailed(true));
  }, [ready, plan, install]);
  if (!ready) return null;
  if (!plan) return sampleFailed ? <Navigate to="/import" replace /> : null;
  return (
    <div className="md:pl-56">
      <Outlet />
      <TabBar />
    </div>
  );
}

export function App() {
  return (
    <PlanProvider>
      <HashRouter>
        <Routes>
          <Route path="/import" element={<ImportScreen />} />
          <Route path="/example/:id" element={<ImportScreen />} />
          <Route path="/guide" element={<GuideScreen />} />
          <Route element={<WithPlan />}>
            <Route index element={<TodayScreen />} />
            <Route path="week" element={<WeekScreen />} />
            <Route path="workout/:id" element={<WorkoutScreen />} />
            <Route path="workout/:id/go" element={<SessionScreen />} />
            <Route path="exercise/:id" element={<ExerciseScreen />} />
            <Route path="food" element={<FoodScreen />} />
            <Route path="recipe/:id" element={<RecipeScreen />} />
            <Route path="plan" element={<PlanScreen />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </HashRouter>
    </PlanProvider>
  );
}
