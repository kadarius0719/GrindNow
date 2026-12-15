import { HashRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import { useEffect } from "react";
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

/** Screens that need a plan. With no plan yet, everything leads to Import. */
function WithPlan() {
  const { ready, plan } = usePlan();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  if (!ready) return null;
  if (!plan) return <Navigate to="/import" replace />;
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
