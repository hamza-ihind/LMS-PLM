import { cn } from "@/lib/utils";

const STAGES = ["Concept", "Design", "Validate", "Manufacture", "Service", "End of life"];

/**
 * The product lifecycle drawn as a loop, like a sketch on a drafting sheet.
 * `animated` draws the loop and places the stages once, on page load.
 */
export function LifecycleDiagram({
  animated = false,
  highlight = 0,
  className,
}: {
  animated?: boolean;
  highlight?: number;
  className?: string;
}) {
  const cx = 200;
  const cy = 170;
  const rx = 150;
  const ry = 120;
  const points = STAGES.map((_, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / STAGES.length;
    return { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle), angle };
  });

  return (
    <svg
      viewBox="-70 0 540 340"
      role="img"
      aria-label={`Product lifecycle: ${STAGES.join(", ")}, then back to concept`}
      className={cn("h-auto w-full", className)}
    >
      {/* Construction lines */}
      <line x1={cx - rx - 20} y1={cy} x2={cx + rx + 20} y2={cy} stroke="currentColor" strokeOpacity="0.18" strokeDasharray="4 6" />
      <line x1={cx} y1={cy - ry - 20} x2={cx} y2={cy + ry + 20} stroke="currentColor" strokeOpacity="0.18" strokeDasharray="4 6" />

      <ellipse
        cx={cx}
        cy={cy}
        rx={rx}
        ry={ry}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        pathLength={1}
        className={animated ? "lifecycle-loop" : undefined}
      />
      {points.map((p, i) => {
        const right = Math.cos(p.angle) > 0.2;
        const left = Math.cos(p.angle) < -0.2;
        const labelX = p.x + (right ? 16 : left ? -16 : 0);
        const labelY = p.y + (Math.sin(p.angle) < -0.9 ? -16 : Math.sin(p.angle) > 0.9 ? 26 : 5);
        const active = i === highlight;
        return (
          <g
            key={STAGES[i]}
            className={animated ? "lifecycle-stage" : undefined}
            style={animated ? { animationDelay: `${0.25 + i * 0.22}s` } : undefined}
          >
            <circle cx={p.x} cy={p.y} r={active ? 9 : 6} fill={active ? "var(--signal)" : "var(--ink)"} stroke="currentColor" strokeWidth="2" />
            <text
              x={labelX}
              y={labelY}
              textAnchor={right ? "start" : left ? "end" : "middle"}
              fill="currentColor"
              fontSize="14"
              fontWeight={active ? 600 : 500}
              style={{ fontFamily: "var(--font-display)" }}
            >
              {STAGES[i]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
