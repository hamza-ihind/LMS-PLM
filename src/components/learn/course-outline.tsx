import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LearnerCourse } from "@/lib/learning";

const TYPE_LABEL: Record<string, string> = {
  DOCUMENT: "Document",
  TEXT: "Reading",
  VIDEO: "Video",
  QUIZ: "Quiz",
};

/** Chapters, sections and elements with done marks. `compact` is the sidebar version. */
export function CourseOutline({
  data,
  currentId,
  compact = false,
}: {
  data: LearnerCourse;
  currentId?: string;
  compact?: boolean;
}) {
  const { course, doneIds } = data;
  return (
    <nav className={cn("flex flex-col", compact ? "gap-5" : "gap-8")} aria-label="Course outline">
      {course.chapters.map((chapter, chapterIndex) => {
        const chapterElements = chapter.sections.flatMap((s) => s.elements);
        const chapterDone = chapterElements.filter((e) => doneIds.has(e.id)).length;
        return (
          <div key={chapter.id} className={cn("flex flex-col", compact ? "gap-2" : "gap-4")}>
            <div className={cn("flex items-baseline justify-between gap-3", !compact && "border-b-2 border-foreground pb-2")}>
              <h2 className={cn("font-display font-semibold", compact ? "text-sm" : "text-xl")}>
                <span className="text-muted-foreground">Chapter {chapterIndex + 1}.</span> {chapter.title}
              </h2>
              {!compact && chapterElements.length > 0 && (
                <span className="shrink-0 text-sm text-muted-foreground">
                  {chapterDone} of {chapterElements.length} done
                </span>
              )}
            </div>
            {chapter.sections.map((section) => (
              <div key={section.id} className="flex flex-col gap-0.5">
                <p className={cn("font-medium", compact ? "px-2 text-xs text-muted-foreground" : "text-sm")}>
                  {section.title}
                </p>
                <div className={cn(!compact && "mt-1 overflow-hidden rounded-md border bg-card")}>
                  {section.elements.map((element) => {
                    const done = doneIds.has(element.id);
                    const current = element.id === currentId;
                    return (
                      <Link
                        key={element.id}
                        href={`/courses/${course.id}/${element.id}`}
                        aria-current={current ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-3 text-sm hover:bg-accent",
                          compact ? "rounded-md px-2 py-1.5" : "border-b px-4 py-3 last:border-0",
                          current && "bg-accent font-medium text-primary",
                        )}
                      >
                        {done ? (
                          <CheckCircle2 className="size-4 shrink-0 text-done" aria-label="Done" />
                        ) : (
                          <Circle className="size-4 shrink-0 text-muted-foreground/60" aria-label="Not done" />
                        )}
                        <span className="truncate">{element.title}</span>
                        {!compact && (
                          <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                            {TYPE_LABEL[element.type]}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                  {section.elements.length === 0 && (
                    <p className="px-4 py-3 text-xs text-muted-foreground">Nothing here yet.</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        );
      })}
    </nav>
  );
}
