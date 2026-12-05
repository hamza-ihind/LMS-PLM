import "server-only";
import { prisma } from "@/lib/prisma";
import { visibleCoursesWhere } from "@/lib/access";
import type { CurrentUser } from "@/lib/session";

export type CourseProgress = { done: number; total: number; percent: number };

function progress(done: number, total: number): CourseProgress {
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

/** Published courses the user can see, with their progress in each. */
export async function getCatalog(user: CurrentUser) {
  const courses = await prisma.course.findMany({
    where: { ...visibleCoursesWhere(user), published: true },
    orderBy: { title: "asc" },
    select: { id: true, title: true, description: true },
  });
  const ids = courses.map((course) => course.id);

  const [elements, completed] = await Promise.all([
    prisma.element.findMany({
      where: { section: { chapter: { courseId: { in: ids } } } },
      select: { section: { select: { chapter: { select: { courseId: true } } } } },
    }),
    prisma.elementProgress.findMany({
      where: { userId: user.id, element: { section: { chapter: { courseId: { in: ids } } } } },
      select: { element: { select: { section: { select: { chapter: { select: { courseId: true } } } } } } },
    }),
  ]);

  const totals = new Map<string, number>();
  for (const e of elements) {
    const id = e.section.chapter.courseId;
    totals.set(id, (totals.get(id) ?? 0) + 1);
  }
  const dones = new Map<string, number>();
  for (const p of completed) {
    const id = p.element.section.chapter.courseId;
    dones.set(id, (dones.get(id) ?? 0) + 1);
  }

  return courses.map((course) => ({
    ...course,
    progress: progress(dones.get(course.id) ?? 0, totals.get(course.id) ?? 0),
  }));
}

/** A course's full outline plus which elements this user has finished. Null if not visible. */
export async function getCourseForLearner(user: CurrentUser, courseId: string) {
  const course = await prisma.course.findFirst({
    where: { id: courseId, ...visibleCoursesWhere(user) },
    select: {
      id: true,
      title: true,
      description: true,
      published: true,
      chapters: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          title: true,
          sections: {
            orderBy: { position: "asc" },
            select: {
              id: true,
              title: true,
              elements: {
                orderBy: { position: "asc" },
                select: {
                  id: true,
                  title: true,
                  type: true,
                  fileName: true,
                  mimeType: true,
                  fileSize: true,
                  body: true,
                  videoUrl: true,
                  passMark: true,
                },
              },
            },
          },
        },
      },
    },
  });
  if (!course) return null;

  const elements = course.chapters.flatMap((chapter) =>
    chapter.sections.flatMap((section) => section.elements),
  );
  const doneRows = await prisma.elementProgress.findMany({
    where: { userId: user.id, elementId: { in: elements.map((e) => e.id) } },
    select: { elementId: true },
  });
  const doneIds = new Set(doneRows.map((row) => row.elementId));

  return {
    course,
    /** Every element in reading order. */
    elements,
    doneIds,
    progress: progress(doneIds.size, elements.length),
  };
}

export type LearnerCourse = NonNullable<Awaited<ReturnType<typeof getCourseForLearner>>>;
