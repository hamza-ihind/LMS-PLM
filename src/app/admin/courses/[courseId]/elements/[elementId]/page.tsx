import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { QuizElementForm, TextElementForm, VideoElementForm } from "./element-forms";

export const metadata: Metadata = { title: "Edit content" };

const KIND = { TEXT: "Text page", VIDEO: "Video", QUIZ: "Quiz", DOCUMENT: "Document" } as const;

export default async function EditElementPage({
  params,
}: PageProps<"/admin/courses/[courseId]/elements/[elementId]">) {
  await requireAdmin();
  const { courseId, elementId } = await params;
  const element = await prisma.element.findUnique({
    where: { id: elementId },
    include: {
      section: { select: { title: true, chapter: { select: { courseId: true, course: { select: { title: true } } } } } },
      questions: {
        orderBy: { position: "asc" },
        include: { options: { orderBy: { position: "asc" } } },
      },
    },
  });
  if (!element || element.section.chapter.courseId !== courseId) notFound();
  if (element.type === "DOCUMENT") redirect(`/admin/courses/${courseId}`);

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div>
        <Link href={`/admin/courses/${courseId}`} className="text-sm text-muted-foreground hover:underline">
          ← {element.section.chapter.course.title}
        </Link>
        <h1 className="mt-1 font-display text-3xl font-semibold">{element.title}</h1>
        <p className="text-sm text-muted-foreground">
          {KIND[element.type]} in section “{element.section.title}”
        </p>
      </div>

      {element.type === "TEXT" && <TextElementForm element={element} />}
      {element.type === "VIDEO" && <VideoElementForm element={element} />}
      {element.type === "QUIZ" && (
        <QuizElementForm
          element={{
            id: element.id,
            title: element.title,
            passMark: element.passMark,
            questions: element.questions.map((q) => ({
              prompt: q.prompt,
              options: q.options.map((o) => ({ text: o.text, correct: o.correct })),
            })),
          }}
        />
      )}
    </div>
  );
}
