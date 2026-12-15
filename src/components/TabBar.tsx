import { NavLink } from "react-router";
import { CalendarDays, Dumbbell, Salad, ClipboardList } from "lucide-react";
import { usePlan } from "../lib/plan-context.tsx";

/**
 * Phones: a bottom tab bar. Wide screens (md and up): a left rail, so the
 * content can use the width and nothing floats over it.
 */
export function TabBar() {
  const { plan } = usePlan();
  const tabs = [
    { to: "/", label: "Today", icon: Dumbbell, end: true },
    { to: "/week", label: "Week", icon: CalendarDays },
    ...(plan?.nutrition || plan?.recipes.length ? [{ to: "/food", label: "Food", icon: Salad }] : []),
    { to: "/plan", label: "Plan", icon: ClipboardList },
  ];
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-rule bg-surface-glass pb-safe backdrop-blur-md md:inset-x-auto md:top-0 md:left-0 md:w-56 md:border-t-0 md:border-r md:bg-surface md:pt-8 md:backdrop-blur-none"
    >
      <p className="hidden px-6 pb-8 font-display text-[28px] font-bold leading-none md:block">GrindNow</p>
      {plan && <p className="hidden px-6 -mt-6 pb-8 text-[14px] text-muted md:block">{plan.title}</p>}
      <ul className="mx-auto flex max-w-xl md:block md:max-w-none md:space-y-1 md:px-3">
        {tabs.map(({ to, label, icon: Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 pt-2.5 pb-1 text-[12px] font-semibold md:flex-row md:gap-3 md:rounded-xl md:px-3 md:py-2.5 md:text-[16px] ${
                  isActive ? "text-accent-text md:bg-[color-mix(in_srgb,var(--color-accent)_12%,transparent)]" : "text-muted md:hover:text-fg"
                }`
              }
            >
              <Icon size={24} strokeWidth={2.2} aria-hidden className="md:size-5" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
