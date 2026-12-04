import { cn } from "@/lib/utils";
import type { CourseProgress } from "@/lib/learning";

export function ProgressBar({
  progress,
  className,
  tone = "light",
}: {
  progress: CourseProgress;
  className?: string;
  tone?: "light" | "dark";
}) {
  const complete = progress.total > 0 && progress.percent === 100;
  return (
    <div className={className}>
      <div
        className={cn("h-2 w-full overflow-hidden rounded-full", tone === "dark" ? "bg-white/15" : "bg-muted")}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.percent}
        aria-label="Course progress"
      >
        <div
          className={cn("h-full rounded-full", complete ? "bg-signal" : tone === "dark" ? "bg-white" : "bg-primary")}
          style={{ width: `${progress.percent}%` }}
        />
      </div>
      <p className={cn("mt-2 text-xs", tone === "dark" ? "text-white/70" : "text-muted-foreground")}>
        {progress.total === 0
          ? "No documents yet"
          : complete
            ? `Completed, all ${progress.total} documents`
            : `${progress.done} of ${progress.total} documents done`}
      </p>
    </div>
  );
}
