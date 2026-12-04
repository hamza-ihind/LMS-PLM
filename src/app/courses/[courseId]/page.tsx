import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Award } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getCourseForLearner } from "@/lib/learning";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/container";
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

  const complete = progress.total > 0 && progress.percent === 100;
  const next = elements.find((element) => !doneIds.has(element.id)) ?? elements[0];
  const label = progress.done === 0 ? "Start course" : complete ? "Review course" : "Continue course";

  return (
    <>
      <section className="blueprint">
        <Container className="flex flex-col gap-5 py-12">
          <Link href="/dashboard" className="text-sm text-white/70 hover:text-white hover:underline">
            ← My courses
          </Link>
          {!course.published && (
            <p className="w-fit rounded border border-signal/60 px-2 py-0.5 text-xs text-signal">
              Draft: only admins can see this course
            </p>
          )}
          <h1 className="max-w-3xl font-display text-4xl font-semibold leading-tight sm:text-5xl">{course.title}</h1>
          {course.description && <p className="max-w-2xl text-lg text-white/75">{course.description}</p>}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <ProgressBar progress={progress} tone="dark" className="w-full max-w-sm" />
            <div className="flex flex-wrap gap-2">
              {complete && (
                <Button asChild size="lg" className="bg-signal text-ink hover:bg-signal/90">
                  <a href={`/api/certificates/${course.id}`} target="_blank" rel="noopener">
                    <Award className="size-5" /> Download certificate
                  </a>
                </Button>
              )}
              {next && (
                <Button
                  asChild
                  size="lg"
                  className={complete ? "border border-white/40 bg-transparent text-white hover:bg-white/10" : "bg-white text-ink hover:bg-white/90"}
                >
                  <Link href={`/courses/${course.id}/${next.id}`}>{label}</Link>
                </Button>
              )}
            </div>
          </div>
        </Container>
      </section>

      <Container className="max-w-4xl py-12">
        {elements.length === 0 ? (
          <p className="text-muted-foreground">This course has no documents yet.</p>
        ) : (
          <CourseOutline data={data} />
        )}
      </Container>
    </>
  );
}
