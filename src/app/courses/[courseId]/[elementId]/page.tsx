import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, ChevronLeft, ChevronRight, Download, ExternalLink, FileText } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { videoSource } from "@/lib/video";
import { Markdown } from "@/components/learn/markdown";
import { QuizRunner } from "./quiz-runner";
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
  const isDocument = element.type === "DOCUMENT";
  const isPdf = isDocument && element.mimeType === "application/pdf";
  const fileUrl = `/api/files/${element.id}`;

  let quiz: { questions: QuizQuestionView[]; bestScore: number | null } | null = null;
  if (element.type === "QUIZ") {
    const [questions, best] = await Promise.all([
      prisma.quizQuestion.findMany({
        where: { elementId: element.id },
        orderBy: { position: "asc" },
        select: {
          id: true,
          prompt: true,
          options: { orderBy: { position: "asc" }, select: { id: true, text: true, correct: true } },
        },
      }),
      prisma.quizAttempt.aggregate({
        where: { elementId: element.id, userId: user.id },
        _max: { score: true },
      }),
    ]);
    quiz = {
      // The correct flags stay on the server: only the shape (single or multiple answers) is sent.
      questions: questions.map((q) => ({
        id: q.id,
        prompt: q.prompt,
        multiple: q.options.filter((o) => o.correct).length > 1,
        options: q.options.map((o) => ({ id: o.id, text: o.text })),
      })),
      bestScore: best._max.score,
    };
  }

  const subtitle =
    element.type === "TEXT"
      ? "Reading"
      : element.type === "VIDEO"
        ? "Video"
        : element.type === "QUIZ"
          ? `Quiz · pass mark ${element.passMark ?? 70}%`
          : `${KIND[element.mimeType ?? ""] ?? "Document"} · ${element.fileName}`;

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
              {subtitle}
            </p>
          </div>
          <div className="flex gap-2">
            {isDocument && (
              <Button asChild variant="outline">
                <a href={`${fileUrl}?download`}>
                  <Download className="size-4" /> Download
                </a>
              </Button>
            )}
            {element.type !== "QUIZ" && <DoneButton elementId={element.id} done={done} />}
          </div>
        </div>

        {element.type === "TEXT" && (
          <div className="rounded-lg border bg-card px-6 py-8 sm:px-10">
            <Markdown>{element.body ?? ""}</Markdown>
          </div>
        )}

        {element.type === "VIDEO" && element.videoUrl && <VideoPlayer url={element.videoUrl} title={element.title} />}
        {element.type === "VIDEO" && element.body && (
          <div className="rounded-lg border bg-card px-6 py-6 sm:px-10">
            <Markdown>{element.body}</Markdown>
          </div>
        )}

        {quiz &&
          (quiz.questions.length > 0 ? (
            <QuizRunner
              elementId={element.id}
              passMark={element.passMark ?? 70}
              questions={quiz.questions}
              bestScore={quiz.bestScore}
            />
          ) : (
            <p className="rounded-lg border bg-card px-6 py-10 text-center text-sm text-muted-foreground">
              This quiz has no questions yet.
            </p>
          ))}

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
        {isDocument && !isPdf && (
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

type QuizQuestionView = {
  id: string;
  prompt: string;
  multiple: boolean;
  options: { id: string; text: string }[];
};

function VideoPlayer({ url, title }: { url: string; title: string }) {
  const source = videoSource(url);
  if (source.kind === "iframe") {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-lg border bg-ink">
        <iframe
          src={source.src}
          title={title}
          className="size-full"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    );
  }
  if (source.kind === "file") {
    return <video src={source.src} controls className="aspect-video w-full rounded-lg border bg-ink" />;
  }
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border bg-card px-6 py-16 text-center">
      <p className="max-w-sm text-sm text-muted-foreground">This video is hosted on another site.</p>
      <Button asChild>
        <a href={source.src} target="_blank" rel="noopener noreferrer">
          <ExternalLink className="size-4" /> Watch the video
        </a>
      </Button>
    </div>
  );
}
