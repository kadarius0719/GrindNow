import { NavLink } from "react-router";
import { CalendarDays, Dumbbell, Salad, ClipboardList } from "lucide-react";
import { usePlan } from "../lib/plan-context.tsx";

export function TabBar() {
  const { plan } = usePlan();
  const tabs = [
    { to: "/", label: "Today", icon: Dumbbell, end: true },
    { to: "/week", label: "Week", icon: CalendarDays },
    ...(plan?.nutrition || plan?.recipes.length ? [{ to: "/food", label: "Food", icon: Salad }] : []),
    { to: "/plan", label: "Plan", icon: ClipboardList },
  ];
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-rule bg-surface/95 pb-safe backdrop-blur">
      <ul className="mx-auto flex max-w-xl">
        {tabs.map(({ to, label, icon: Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 pt-2.5 pb-1 text-[12px] font-semibold ${isActive ? "text-accent" : "text-muted"}`
              }
            >
              <Icon size={24} strokeWidth={2.2} aria-hidden />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
