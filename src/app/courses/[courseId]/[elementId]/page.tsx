import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, ChevronLeft, ChevronRight, Download, FileText } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getCourseForLearner } from "@/lib/learning";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/learn/progress-bar";
import { CourseOutline } from "@/components/learn/course-outline";
import { Container } from "@/components/container";
import { DoneButton } from "./done-button";

const KIND: Record<string, string> = {
  "application/pdf": "PDF",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "Word document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "PowerPoint presentation",
};

export async function generateMetadata({
  params,
}: PageProps<"/courses/[courseId]/[elementId]">): Promise<Metadata> {
  const user = await requireUser();
  const { courseId, elementId } = await params;
  const data = await getCourseForLearner(user, courseId);
  return { title: data?.elements.find((e) => e.id === elementId)?.title ?? "Document" };
}

export default async function ElementPage({ params }: PageProps<"/courses/[courseId]/[elementId]">) {
  const user = await requireUser();
  const { courseId, elementId } = await params;
  const data = await getCourseForLearner(user, courseId);
  if (!data) notFound();

  const index = data.elements.findIndex((element) => element.id === elementId);
  if (index < 0) notFound();
  const element = data.elements[index];
  const previous = data.elements[index - 1];
  const next = data.elements[index + 1];
  const done = data.doneIds.has(element.id);
  const isPdf = element.mimeType === "application/pdf";
  const fileUrl = `/api/files/${element.id}`;

  return (
    <Container className="flex flex-col gap-8 py-8 lg:flex-row">
      <aside className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:w-72 lg:shrink-0 lg:overflow-y-auto">
        <Link
          href={`/courses/${data.course.id}`}
          className="font-display text-lg font-semibold leading-snug hover:underline"
        >
          {data.course.title}
        </Link>
        <ProgressBar progress={data.progress} className="mb-6 mt-2" />
        {data.progress.total > 0 && data.progress.percent === 100 && (
          <Button asChild size="sm" className="mb-6 w-full bg-signal text-ink hover:bg-signal/90">
            <a href={`/api/certificates/${data.course.id}`} target="_blank" rel="noopener">
              <Award className="size-4" /> Download certificate
            </a>
          </Button>
        )}
        <div className="hidden lg:block">
          <CourseOutline data={data} currentId={element.id} compact />
        </div>
      </aside>

      <article className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-semibold">{element.title}</h1>
            <p className="text-sm text-muted-foreground">
              {KIND[element.mimeType ?? ""] ?? "Document"} · {element.fileName}
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <a href={`${fileUrl}?download`}>
                <Download className="size-4" /> Download
              </a>
            </Button>
            <DoneButton elementId={element.id} done={done} />
          </div>
        </div>

        {isPdf ? (
          <iframe
            src={fileUrl}
            title={element.title}
            className="h-[75vh] w-full rounded-lg border bg-card"
          />
        ) : null}
        {isPdf && (
          <p className="text-xs text-muted-foreground">
            PDF not showing (some phones don&apos;t display PDFs inside a page)?{" "}
            <a href={fileUrl} target="_blank" rel="noopener" className="underline">
              Open it in a new tab
            </a>
            .
          </p>
        )}
        {!isPdf && (
          <div className="flex flex-col items-center gap-3 rounded-lg border bg-card px-6 py-16 text-center">
            <FileText className="size-10 text-muted-foreground" />
            <p className="max-w-sm text-sm text-muted-foreground">
              This {KIND[element.mimeType ?? ""]?.toLowerCase() ?? "file"} can&apos;t be shown in the
              browser. Download it to open it, then come back and mark it as done.
            </p>
            <Button asChild>
              <a href={`${fileUrl}?download`}>
                <Download className="size-4" /> Download {element.fileName}
              </a>
            </Button>
          </div>
        )}

        <div className="flex justify-between gap-4 border-t pt-4">
          {previous ? (
            <Button asChild variant="ghost">
              <Link href={`/courses/${data.course.id}/${previous.id}`}>
                <ChevronLeft className="size-4" /> {previous.title}
              </Link>
            </Button>
          ) : (
            <span />
          )}
          {next ? (
            <Button asChild variant="ghost">
              <Link href={`/courses/${data.course.id}/${next.id}`}>
                {next.title} <ChevronRight className="size-4" />
              </Link>
            </Button>
          ) : (
            <Button asChild variant="ghost">
              <Link href={`/courses/${data.course.id}`}>Back to course overview</Link>
            </Button>
          )}
        </div>
      </article>
    </Container>
  );
}
