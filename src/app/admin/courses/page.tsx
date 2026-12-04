import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { AddForm } from "@/components/admin/item-controls";
import { createCourse } from "./actions";

export const metadata: Metadata = { title: "Courses" };

export default async function AdminCoursesPage() {
  await requireAdmin();
  const courses = await prisma.course.findMany({
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      published: true,
      visibility: true,
      updatedAt: true,
      _count: { select: { chapters: true } },
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">Courses</h1>
        <p className="text-sm text-muted-foreground">{courses.length} courses</p>
      </div>

      <div className="max-w-md">
        <AddForm action={createCourse} placeholder="New course title" button="Create course" />
      </div>

      {courses.length > 0 ? (
        <ul className="divide-y rounded-lg border bg-card">
          {courses.map((course) => (
            <li key={course.id}>
              <Link
                href={`/admin/courses/${course.id}`}
                className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-accent"
              >
                <span className="font-medium">{course.title}</span>
                <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                  <span>{course._count.chapters} chapters</span>
                  <span>{course.visibility === "PRIVATE" ? "Private" : "Public"}</span>
                  <span
                    className={
                      course.published
                        ? "rounded bg-primary px-1.5 py-0.5 text-primary-foreground"
                        : "rounded border px-1.5 py-0.5"
                    }
                  >
                    {course.published ? "Published" : "Draft"}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No courses yet. Create the first one above.</p>
      )}
    </div>
  );
}
