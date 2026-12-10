import { cn } from "@/lib/utils";

/** The mark: a lifecycle loop with a single stage marker. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-7", className)}>
      <rect width="32" height="32" rx="6" fill="var(--ink)" />
      <circle cx="16" cy="16" r="8.5" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="44 9.4" transform="rotate(-60 16 16)" />
      <circle cx="16" cy="7.5" r="2.6" fill="var(--signal)" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-display text-lg font-semibold text-foreground", className)}>
      <LogoMark />
      PLM Academy
    </span>
  );
}
