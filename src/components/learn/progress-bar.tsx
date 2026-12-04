import type { CourseProgress } from "@/lib/learning";

export function ProgressBar({ progress, className }: { progress: CourseProgress; className?: string }) {
  return (
    <div className={className}>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.percent}
        aria-label="Course progress"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${progress.percent}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">
        {progress.total === 0
          ? "No documents yet"
          : `${progress.done} of ${progress.total} done · ${progress.percent}%`}
      </p>
    </div>
  );
}
