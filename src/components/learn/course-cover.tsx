import { cn } from "@/lib/utils";

/** Drawn cover for a course: blueprint sheet with a title-block corner, like an engineering drawing. */
export function CourseCover({ title, index, className }: { title: string; index: number; className?: string }) {
  const initials = title
    .split(/\s+/)
    .filter((word) => /[A-Za-z0-9]/.test(word[0] ?? ""))
    .slice(0, 3)
    .map((word) => word[0]!.toUpperCase())
    .join("");
  return (
    <div className={cn("blueprint relative h-28 overflow-hidden", className)} aria-hidden="true">
      <svg viewBox="0 0 200 100" preserveAspectRatio="xMaxYMid slice" className="absolute inset-0 h-full w-full text-white/25">
        <circle cx={150 + (index % 3) * 8} cy={50} r={34 - (index % 4) * 4} fill="none" stroke="currentColor" strokeWidth="1.2" />
        <line x1="100" y1="50" x2="200" y2="50" stroke="currentColor" strokeDasharray="3 4" />
        <line x1={150 + (index % 3) * 8} y1="0" x2={150 + (index % 3) * 8} y2="100" stroke="currentColor" strokeDasharray="3 4" />
      </svg>
      <span className="absolute bottom-3 left-4 font-display text-3xl font-semibold tracking-tight text-white">
        {initials || "PLM"}
      </span>
      <span className="absolute bottom-3 right-3 border border-white/30 px-1.5 py-0.5 font-mono text-[10px] text-white/70">
        PLM-{String(index + 1).padStart(3, "0")}
      </span>
    </div>
  );
}
