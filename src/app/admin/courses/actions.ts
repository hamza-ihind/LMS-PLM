"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/session";
import { deleteFile, isAllowedDocumentType, MAX_DOCUMENT_BYTES } from "@/lib/storage";

const title = z.string().trim().min(1, "Title is required.").max(200);
type Direction = "up" | "down";

function refresh(courseId: string) {
  revalidatePath("/admin/courses");
  revalidatePath(`/admin/courses/${courseId}`);
}

async function courseIdOfChapter(chapterId: string) {
  const chapter = await prisma.chapter.findUniqueOrThrow({ where: { id: chapterId }, select: { courseId: true } });
  return chapter.courseId;
}

async function courseIdOfSection(sectionId: string) {
  const section = await prisma.section.findUniqueOrThrow({
    where: { id: sectionId },
    select: { chapter: { select: { courseId: true } } },
  });
  return section.chapter.courseId;
}

async function fileKeys(where: Prisma.ElementWhereInput) {
  const elements = await prisma.element.findMany({ where, select: { fileUrl: true } });
  return elements.map((element) => element.fileUrl);
}

/** Swap an item with its neighbour. `siblings` must be ordered by position. */
async function swapWithNeighbour(
  siblings: { id: string; position: number }[],
  id: string,
  direction: Direction,
  update: (id: string, position: number) => Prisma.PrismaPromise<unknown>,
) {
  const index = siblings.findIndex((item) => item.id === id);
  const neighbour = siblings[direction === "up" ? index - 1 : index + 1];
  if (index < 0 || !neighbour) return;
  const current = siblings[index];
  await prisma.$transaction([
    update(current.id, neighbour.position),
    update(neighbour.id, current.position),
  ]);
}

// ---------------------------------------------------------------------------
// Courses
// ---------------------------------------------------------------------------

export async function createCourse(formData: FormData) {
  await requireAdmin();
  const parsed = title.safeParse(formData.get("title"));
  if (!parsed.success) return;
  const course = await prisma.course.create({ data: { title: parsed.data } });
  revalidatePath("/admin/courses");
  redirect(`/admin/courses/${course.id}`);
}

const courseDetails = z.object({
  title,
  description: z.string().trim().max(2000),
  visibility: z.enum(["PUBLIC", "PRIVATE"]),
  groupIds: z.array(z.string()),
});

export type CourseFormState = { error?: string; saved?: boolean } | undefined;

export async function updateCourse(
  courseId: string,
  _prev: CourseFormState,
  formData: FormData,
): Promise<CourseFormState> {
  await requireAdmin();
  const parsed = courseDetails.safeParse({
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    visibility: formData.get("visibility"),
    groupIds: formData.getAll("groupIds"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid data." };
  const { groupIds, description, ...rest } = parsed.data;

  await prisma.$transaction([
    prisma.course.update({
      where: { id: courseId },
      data: { ...rest, description: description || null },
    }),
    prisma.courseGroup.deleteMany({ where: { courseId } }),
    prisma.courseGroup.createMany({
      data: rest.visibility === "PRIVATE" ? groupIds.map((groupId) => ({ courseId, groupId })) : [],
    }),
  ]);
  refresh(courseId);
  return { saved: true };
}

export async function setCoursePublished(courseId: string, published: boolean) {
  await requireAdmin();
  await prisma.course.update({ where: { id: courseId }, data: { published } });
  refresh(courseId);
}

export async function deleteCourse(courseId: string) {
  await requireAdmin();
  const keys = await fileKeys({ section: { chapter: { courseId } } });
  await prisma.course.delete({ where: { id: courseId } });
  await Promise.all(keys.map(deleteFile));
  revalidatePath("/admin/courses");
  redirect("/admin/courses");
}

// ---------------------------------------------------------------------------
// Chapters
// ---------------------------------------------------------------------------

export async function addChapter(courseId: string, formData: FormData) {
  await requireAdmin();
  const parsed = title.safeParse(formData.get("title"));
  if (!parsed.success) return;
  const last = await prisma.chapter.aggregate({ where: { courseId }, _max: { position: true } });
  await prisma.chapter.create({
    data: { courseId, title: parsed.data, position: (last._max.position ?? -1) + 1 },
  });
  refresh(courseId);
}

export async function renameChapter(chapterId: string, formData: FormData) {
  await requireAdmin();
  const parsed = title.safeParse(formData.get("title"));
  if (!parsed.success) return;
  const chapter = await prisma.chapter.update({ where: { id: chapterId }, data: { title: parsed.data } });
  refresh(chapter.courseId);
}

export async function deleteChapter(chapterId: string) {
  await requireAdmin();
  const courseId = await courseIdOfChapter(chapterId);
  const keys = await fileKeys({ section: { chapterId } });
  await prisma.chapter.delete({ where: { id: chapterId } });
  await Promise.all(keys.map(deleteFile));
  refresh(courseId);
}

export async function moveChapter(chapterId: string, direction: Direction) {
  await requireAdmin();
  const courseId = await courseIdOfChapter(chapterId);
  const siblings = await prisma.chapter.findMany({
    where: { courseId },
    orderBy: { position: "asc" },
    select: { id: true, position: true },
  });
  await swapWithNeighbour(siblings, chapterId, direction, (id, position) =>
    prisma.chapter.update({ where: { id }, data: { position } }),
  );
  refresh(courseId);
}

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------

export async function addSection(chapterId: string, formData: FormData) {
  await requireAdmin();
  const parsed = title.safeParse(formData.get("title"));
  if (!parsed.success) return;
  const last = await prisma.section.aggregate({ where: { chapterId }, _max: { position: true } });
  await prisma.section.create({
    data: { chapterId, title: parsed.data, position: (last._max.position ?? -1) + 1 },
  });
  refresh(await courseIdOfChapter(chapterId));
}

export async function renameSection(sectionId: string, formData: FormData) {
  await requireAdmin();
  const parsed = title.safeParse(formData.get("title"));
  if (!parsed.success) return;
  await prisma.section.update({ where: { id: sectionId }, data: { title: parsed.data } });
  refresh(await courseIdOfSection(sectionId));
}

export async function deleteSection(sectionId: string) {
  await requireAdmin();
  const courseId = await courseIdOfSection(sectionId);
  const keys = await fileKeys({ sectionId });
  await prisma.section.delete({ where: { id: sectionId } });
  await Promise.all(keys.map(deleteFile));
  refresh(courseId);
}

export async function moveSection(sectionId: string, direction: Direction) {
  await requireAdmin();
  const section = await prisma.section.findUniqueOrThrow({ where: { id: sectionId } });
  const siblings = await prisma.section.findMany({
    where: { chapterId: section.chapterId },
    orderBy: { position: "asc" },
    select: { id: true, position: true },
  });
  await swapWithNeighbour(siblings, sectionId, direction, (id, position) =>
    prisma.section.update({ where: { id }, data: { position } }),
  );
  refresh(await courseIdOfSection(sectionId));
}

// ---------------------------------------------------------------------------
// Elements (documents)
// ---------------------------------------------------------------------------

const newDocument = z.object({
  sectionId: z.string().min(1),
  title,
  key: z.string().min(1),
  fileName: z.string().min(1).max(255),
  mimeType: z.string().refine(isAllowedDocumentType, "Only PDF, Word and PowerPoint files are allowed."),
  fileSize: z.number().int().positive().max(MAX_DOCUMENT_BYTES),
});

export async function createDocumentElement(input: z.input<typeof newDocument>): Promise<{ error?: string }> {
  await requireAdmin();
  const parsed = newDocument.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid data." };
  const { key, ...data } = parsed.data;
  const last = await prisma.element.aggregate({
    where: { sectionId: data.sectionId },
    _max: { position: true },
  });
  await prisma.element.create({
    data: { ...data, type: "DOCUMENT", fileUrl: key, position: (last._max.position ?? -1) + 1 },
  });
  refresh(await courseIdOfSection(data.sectionId));
  return {};
}

export async function renameElement(elementId: string, formData: FormData) {
  await requireAdmin();
  const parsed = title.safeParse(formData.get("title"));
  if (!parsed.success) return;
  const element = await prisma.element.update({ where: { id: elementId }, data: { title: parsed.data } });
  refresh(await courseIdOfSection(element.sectionId));
}

export async function deleteElement(elementId: string) {
  await requireAdmin();
  const element = await prisma.element.delete({ where: { id: elementId } });
  await deleteFile(element.fileUrl);
  refresh(await courseIdOfSection(element.sectionId));
}

export async function moveElement(elementId: string, direction: Direction) {
  await requireAdmin();
  const element = await prisma.element.findUniqueOrThrow({ where: { id: elementId } });
  const siblings = await prisma.element.findMany({
    where: { sectionId: element.sectionId },
    orderBy: { position: "asc" },
    select: { id: true, position: true },
  });
  await swapWithNeighbour(siblings, elementId, direction, (id, position) =>
    prisma.element.update({ where: { id }, data: { position } }),
  );
  refresh(await courseIdOfSection(element.sectionId));
}

// ---------------------------------------------------------------------------
// Text pages, videos and quizzes
// ---------------------------------------------------------------------------

export async function addElement(sectionId: string, type: "TEXT" | "VIDEO" | "QUIZ", formData: FormData) {
  await requireAdmin();
  const parsed = title.safeParse(formData.get("title"));
  if (!parsed.success) return;
  const last = await prisma.element.aggregate({ where: { sectionId }, _max: { position: true } });
  const element = await prisma.element.create({
    data: {
      sectionId,
      type,
      title: parsed.data,
      position: (last._max.position ?? -1) + 1,
      passMark: type === "QUIZ" ? 70 : null,
    },
  });
  const courseId = await courseIdOfSection(sectionId);
  refresh(courseId);
  redirect(`/admin/courses/${courseId}/elements/${element.id}`);
}

export type ElementFormState = { error?: string; saved?: boolean } | undefined;

const textPage = z.object({ title, body: z.string().max(100_000) });

export async function saveTextElement(
  elementId: string,
  _prev: ElementFormState,
  formData: FormData,
): Promise<ElementFormState> {
  await requireAdmin();
  const parsed = textPage.safeParse({ title: formData.get("title"), body: formData.get("body") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid data." };
  const element = await prisma.element.update({ where: { id: elementId, type: "TEXT" }, data: parsed.data });
  refresh(await courseIdOfSection(element.sectionId));
  return { saved: true };
}

const video = z.object({
  title,
  videoUrl: z.string().trim().url("Enter a full link, starting with https://"),
  body: z.string().max(20_000),
});

export async function saveVideoElement(
  elementId: string,
  _prev: ElementFormState,
  formData: FormData,
): Promise<ElementFormState> {
  await requireAdmin();
  const parsed = video.safeParse({
    title: formData.get("title"),
    videoUrl: formData.get("videoUrl"),
    body: formData.get("body") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid data." };
  const element = await prisma.element.update({
    where: { id: elementId, type: "VIDEO" },
    data: { ...parsed.data, body: parsed.data.body || null },
  });
  refresh(await courseIdOfSection(element.sectionId));
  return { saved: true };
}

const quiz = z.object({
  title,
  passMark: z.number().int().min(1).max(100),
  questions: z
    .array(
      z.object({
        prompt: z.string().trim().min(1, "Every question needs a question text."),
        options: z
          .array(z.object({ text: z.string().trim().min(1, "Every answer needs text."), correct: z.boolean() }))
          .min(2, "Every question needs at least two answers.")
          .refine((options) => options.some((o) => o.correct), "Every question needs at least one correct answer."),
      }),
    )
    .min(1, "Add at least one question."),
});

export type QuizInput = z.input<typeof quiz>;

/** Replaces the quiz's questions with the given ones. Past attempts are kept. */
export async function saveQuiz(elementId: string, input: QuizInput): Promise<ElementFormState> {
  await requireAdmin();
  const parsed = quiz.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid quiz." };
  const { title: quizTitle, passMark, questions } = parsed.data;

  const element = await prisma.$transaction(async (tx) => {
    const updated = await tx.element.update({
      where: { id: elementId, type: "QUIZ" },
      data: { title: quizTitle, passMark },
    });
    await tx.quizQuestion.deleteMany({ where: { elementId } });
    for (const [qi, question] of questions.entries()) {
      await tx.quizQuestion.create({
        data: {
          elementId,
          prompt: question.prompt,
          position: qi,
          options: {
            create: question.options.map((option, oi) => ({ text: option.text, correct: option.correct, position: oi })),
          },
        },
      });
    }
    return updated;
  });
  refresh(await courseIdOfSection(element.sectionId));
  return { saved: true };
}
