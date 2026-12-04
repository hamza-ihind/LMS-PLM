import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Award } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getCourseForLearner } from "@/lib/learning";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/learn/progress-bar";
import { CourseOutline } from "@/components/learn/course-outline";

export async function generateMetadata({ params }: PageProps<"/courses/[courseId]">): Promise<Metadata> {
  const user = await requireUser();
  const data = await getCourseForLearner(user, (await params).courseId);
  return { title: data?.course.title ?? "Course" };
}

export default async function CoursePage({ params }: PageProps<"/courses/[courseId]">) {
  const user = await requireUser();
  const data = await getCourseForLearner(user, (await params).courseId);
  if (!data) notFound();
  const { course, elements, doneIds, progress } = data;

  const next = elements.find((element) => !doneIds.has(element.id)) ?? elements[0];
  const label = progress.done === 0 ? "Start course" : progress.percent === 100 ? "Review course" : "Continue";

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-3">
        <Link href="/dashboard" className="text-sm text-muted-foreground hover:underline">
          ← My courses
        </Link>
        {!course.published && (
          <p className="w-fit rounded border px-2 py-0.5 text-xs text-muted-foreground">
            Draft: only admins can see this course
          </p>
        )}
        <h1 className="text-3xl font-semibold tracking-tight">{course.title}</h1>
        {course.description && <p className="text-muted-foreground">{course.description}</p>}
        <ProgressBar progress={progress} className="max-w-sm" />
        {progress.percent === 100 && progress.total > 0 && (
          <p className="text-sm font-medium">You completed this course.</p>
        )}
        <div className="flex flex-wrap gap-2">
          {progress.percent === 100 && progress.total > 0 && (
            <Button asChild>
              <a href={`/api/certificates/${course.id}`} target="_blank" rel="noopener">
                <Award className="size-4" /> Download certificate
              </a>
            </Button>
          )}
          {next && (
            <Button asChild variant={progress.percent === 100 ? "outline" : "default"}>
              <Link href={`/courses/${course.id}/${next.id}`}>{label}</Link>
            </Button>
          )}
        </div>
      </div>

      {elements.length === 0 ? (
        <p className="text-muted-foreground">This course has no content yet.</p>
      ) : (
        <CourseOutline data={data} />
      )}
    </div>
  );
}
