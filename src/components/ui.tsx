import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { ChevronLeft } from "lucide-react";

export function Screen({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <main className={`mx-auto w-full max-w-xl px-5 pt-safe pb-28 md:max-w-3xl md:px-10 md:pt-10 md:pb-16 lg:max-w-4xl ${className}`}>{children}</main>;
}

export function BackBar({ title, to }: { title?: string; to?: string }) {
  const nav = useNavigate();
  return (
    <div className="sticky top-0 z-10 -mx-5 mb-2 flex items-center gap-1 bg-app-glass px-2 py-2 backdrop-blur-md md:static md:mx-0 md:mb-4 md:bg-transparent md:px-0 md:backdrop-blur-none">
      <button onClick={() => (to ? nav(to) : nav(-1))} className="flex items-center gap-0.5 rounded-lg px-2 py-2 text-[15px] font-medium text-muted md:-ml-2">
        <ChevronLeft size={20} aria-hidden /> Back
      </button>
      {title && <span className="truncate font-medium">{title}</span>}
    </div>
  );
}

export function Heading({ children, as: As = "h2", className = "" }: { children: ReactNode; as?: "h1" | "h2" | "h3"; className?: string }) {
  const size = As === "h1" ? "text-[44px] leading-[0.95]" : As === "h2" ? "text-[28px] leading-none" : "text-[21px] leading-tight";
  return <As className={`font-display font-bold tracking-[-0.01em] ${size} ${className}`}>{children}</As>;
}

export function Section({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`mt-9 ${className}`}>
      <Heading className="mb-3">{title}</Heading>
      {children}
    </section>
  );
}

/** A filled bar pill used for the one primary action on a screen. */
export function PrimaryButton({ children, onClick, to, className = "" }: { children: ReactNode; onClick?: () => void; to?: string; className?: string }) {
  const cls = `flex w-full items-center justify-center gap-2 rounded-2xl bg-accent px-5 py-4 font-display text-[22px] font-bold text-accent-ink active:scale-[0.98] transition-transform ${className}`;
  return to ? <Link to={to} className={cls}>{children}</Link> : <button onClick={onClick} className={cls}>{children}</button>;
}

export function GhostButton({ children, onClick, className = "" }: { children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button onClick={onClick} className={`rounded-xl border border-rule px-4 py-2.5 text-[15px] font-medium active:bg-black/5 ${className}`}>
      {children}
    </button>
  );
}

/** Bumper-plate swatch: a coloured ring with a hub. Rest days get an empty ring. */
export function Plate({ color, size = 14, rest = false }: { color: string; size?: number; rest?: boolean }) {
  return (
    <span
      aria-hidden
      className="inline-block shrink-0 rounded-full"
      style={{
        width: size,
        height: size,
        background: "var(--surface)",
        border: rest ? `2px dashed color-mix(in srgb, var(--muted) 55%, transparent)` : `${Math.max(3, Math.round(size / 3.2))}px solid ${color}`,
      }}
    />
  );
}
