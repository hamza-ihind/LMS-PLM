"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { canViewCourse } from "@/lib/access";

/** Mark a document as done (or not done) for the signed-in user. */
export async function setElementDone(elementId: string, done: boolean) {
  const user = await requireUser();
  const element = await prisma.element.findUnique({
    where: { id: elementId },
    select: { type: true, section: { select: { chapter: { select: { courseId: true } } } } },
  });
  // Quizzes are only marked done by passing them (see quiz-actions.ts).
  if (!element || element.type === "QUIZ") return;
  const courseId = element.section.chapter.courseId;
  if (!(await canViewCourse(user, courseId))) return;

  if (done) {
    await prisma.elementProgress.upsert({
      where: { userId_elementId: { userId: user.id, elementId } },
      create: { userId: user.id, elementId },
      update: {},
    });
  } else {
    await prisma.elementProgress.deleteMany({ where: { userId: user.id, elementId } });
  }
  revalidatePath(`/courses/${courseId}`, "layout");
  revalidatePath("/dashboard");
}
