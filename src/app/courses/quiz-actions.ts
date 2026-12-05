"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { canViewCourse } from "@/lib/access";

export type QuizResult = {
  score: number;
  passed: boolean;
  passMark: number;
  /** questionId -> answered correctly */
  correct: Record<string, boolean>;
  error?: string;
};

/**
 * Grades a quiz on the server (correct answers never reach the browser).
 * A question counts as correct only if the chosen answers exactly match the correct ones.
 * Passing marks the quiz as done for the course.
 */
export async function submitQuiz(elementId: string, answers: Record<string, string[]>): Promise<QuizResult> {
  const user = await requireUser();
  const element = await prisma.element.findUnique({
    where: { id: elementId, type: "QUIZ" },
    select: {
      passMark: true,
      section: { select: { chapter: { select: { courseId: true } } } },
      questions: { select: { id: true, options: { select: { id: true, correct: true } } } },
    },
  });
  const passMark = element?.passMark ?? 70;
  if (!element || !(await canViewCourse(user, element.section.chapter.courseId))) {
    return { score: 0, passed: false, passMark, correct: {}, error: "This quiz isn't available." };
  }
  if (element.questions.length === 0) {
    return { score: 0, passed: false, passMark, correct: {}, error: "This quiz has no questions yet." };
  }

  const correct: Record<string, boolean> = {};
  for (const question of element.questions) {
    const expected = new Set(question.options.filter((o) => o.correct).map((o) => o.id));
    const given = new Set((answers[question.id] ?? []).filter((id) => question.options.some((o) => o.id === id)));
    correct[question.id] = expected.size === given.size && [...expected].every((id) => given.has(id));
  }
  const right = Object.values(correct).filter(Boolean).length;
  const score = Math.round((right / element.questions.length) * 100);
  const passed = score >= passMark;

  await prisma.quizAttempt.create({ data: { userId: user.id, elementId, score, passed } });
  if (passed) {
    await prisma.elementProgress.upsert({
      where: { userId_elementId: { userId: user.id, elementId } },
      create: { userId: user.id, elementId },
      update: {},
    });
  }
  revalidatePath(`/courses/${element.section.chapter.courseId}`, "layout");
  revalidatePath("/dashboard");
  return { score, passed, passMark, correct };
}
