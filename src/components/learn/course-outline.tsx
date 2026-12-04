import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LearnerCourse } from "@/lib/learning";

/** Chapters, sections and documents with done marks. Highlights `currentId`. */
export function CourseOutline({ data, currentId }: { data: LearnerCourse; currentId?: string }) {
  const { course, doneIds } = data;
  return (
    <nav className="flex flex-col gap-5" aria-label="Course outline">
      {course.chapters.map((chapter, chapterIndex) => (
        <div key={chapter.id} className="flex flex-col gap-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Chapter {chapterIndex + 1} · {chapter.title}
          </p>
          {chapter.sections.map((section) => (
            <div key={section.id} className="flex flex-col gap-0.5">
              <p className="text-sm font-medium">{section.title}</p>
              {section.elements.map((element) => {
                const done = doneIds.has(element.id);
                return (
                  <Link
                    key={element.id}
                    href={`/courses/${course.id}/${element.id}`}
                    aria-current={element.id === currentId ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent",
                      element.id === currentId && "bg-accent font-medium",
                    )}
                  >
                    {done ? (
                      <CheckCircle2 className="size-4 shrink-0 text-primary" aria-label="Done" />
                    ) : (
                      <Circle className="size-4 shrink-0 text-muted-foreground" aria-label="Not done" />
                    )}
                    <span className="truncate">{element.title}</span>
                  </Link>
                );
              })}
              {section.elements.length === 0 && (
                <p className="px-2 text-xs text-muted-foreground">No documents yet.</p>
              )}
            </div>
          ))}
        </div>
      ))}
    </nav>
  );
}
