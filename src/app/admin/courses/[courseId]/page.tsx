import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, FileText, ListChecks, Pencil, PlayCircle, Type } from "lucide-react";
import { Input } from "@/components/ui/input";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { storageMode } from "@/lib/storage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AddForm, ItemControls, RenameForm } from "@/components/admin/item-controls";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { PendingButton } from "@/components/admin/pending-button";
import { CourseDetailsForm } from "./course-details-form";
import { UploadDocumentForm } from "./upload-document-form";
import {
  addElement,
  addChapter,
  addSection,
  deleteChapter,
  deleteCourse,
  deleteElement,
  deleteSection,
  moveChapter,
  moveElement,
  moveSection,
  renameChapter,
  renameElement,
  renameSection,
  setCoursePublished,
} from "../actions";

export const metadata: Metadata = { title: "Edit course" };

const ELEMENT_LABEL = { DOCUMENT: "Document", TEXT: "Text page", VIDEO: "Video", QUIZ: "Quiz" } as const;

function ElementIcon({ type }: { type: keyof typeof ELEMENT_LABEL }) {
  const Icon = { DOCUMENT: FileText, TEXT: Type, VIDEO: PlayCircle, QUIZ: ListChecks }[type];
  return <Icon className="size-4 shrink-0 text-muted-foreground" aria-label={ELEMENT_LABEL[type]} />;
}

function formatSize(bytes: number | null) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function EditCoursePage({ params }: PageProps<"/admin/courses/[courseId]">) {
  await requireAdmin();
  const { courseId } = await params;

  const [course, groups] = await Promise.all([
    prisma.course.findUnique({
      where: { id: courseId },
      include: {
        groups: { select: { groupId: true } },
        chapters: {
          orderBy: { position: "asc" },
          include: {
            sections: {
              orderBy: { position: "asc" },
              include: { elements: { orderBy: { position: "asc" } } },
            },
          },
        },
      },
    }),
    prisma.group.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!course) notFound();
  const storage = storageMode();

  // Learner progress: everyone who has finished at least one document in this course.
  const totalElements = course.chapters.reduce(
    (sum, chapter) => sum + chapter.sections.reduce((n, section) => n + section.elements.length, 0),
    0,
  );
  const progressRows = await prisma.elementProgress.groupBy({
    by: ["userId"],
    where: { element: { section: { chapter: { courseId } } } },
    _count: { _all: true },
    _max: { completedAt: true },
  });
  const learners = await prisma.user.findMany({
    where: { id: { in: progressRows.map((row) => row.userId) } },
    select: { id: true, name: true, email: true },
  });
  const learnerById = new Map(learners.map((learner) => [learner.id, learner]));
  const learnerProgress = progressRows
    .map((row) => ({
      user: learnerById.get(row.userId),
      done: row._count._all,
      lastActivity: row._max.completedAt,
    }))
    .filter((row) => row.user)
    .sort((a, b) => b.done - a.done);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/admin/courses" className="text-sm text-muted-foreground hover:underline">
            ← All courses
          </Link>
          <h1 className="mt-1 font-display text-3xl font-semibold">{course.title}</h1>
          <p className="text-sm text-muted-foreground">
            {course.published ? "Published: visible to learners." : "Draft: only admins can see it."}
          </p>
        </div>
        <div className="flex gap-2">
          <form action={setCoursePublished.bind(null, course.id, !course.published)}>
            <PendingButton variant={course.published ? "outline" : "default"}>
              {course.published ? "Unpublish" : "Publish"}
            </PendingButton>
          </form>
          <form action={deleteCourse.bind(null, course.id)}>
            <ConfirmButton
              variant="outline"
              message={`Delete "${course.title}" with all its chapters and documents? This can't be undone.`}
            >
              Delete course
            </ConfirmButton>
          </form>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent>
          <CourseDetailsForm
            course={{
              id: course.id,
              title: course.title,
              description: course.description,
              visibility: course.visibility,
              groupIds: course.groups.map((g) => g.groupId),
            }}
            groups={groups}
          />
        </CardContent>
      </Card>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Content</h2>

        {course.chapters.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Start by adding a chapter, then add sections and upload documents into them.
          </p>
        )}

        {course.chapters.map((chapter, chapterIndex) => (
          <div key={chapter.id} className="rounded-lg border bg-card">
            <div className="flex items-center gap-2 border-b bg-muted/40 px-3 py-2">
              <span className="w-20 shrink-0 text-xs font-medium uppercase text-muted-foreground">
                Chapter {chapterIndex + 1}
              </span>
              <RenameForm
                action={renameChapter.bind(null, chapter.id)}
                defaultValue={chapter.title}
                label="Chapter title"
              />
              <ItemControls
                onUp={moveChapter.bind(null, chapter.id, "up")}
                onDown={moveChapter.bind(null, chapter.id, "down")}
                onDelete={deleteChapter.bind(null, chapter.id)}
                isFirst={chapterIndex === 0}
                isLast={chapterIndex === course.chapters.length - 1}
                deleteMessage={`Delete chapter "${chapter.title}" with all its sections and documents?`}
              />
            </div>

            <div className="flex flex-col gap-3 p-3">
              {chapter.sections.map((section, sectionIndex) => (
                <div key={section.id} className="rounded-md border">
                  <div className="flex items-center gap-2 px-3 py-2">
                    <span className="w-20 shrink-0 text-xs text-muted-foreground">
                      Section {chapterIndex + 1}.{sectionIndex + 1}
                    </span>
                    <RenameForm
                      action={renameSection.bind(null, section.id)}
                      defaultValue={section.title}
                      label="Section title"
                    />
                    <ItemControls
                      onUp={moveSection.bind(null, section.id, "up")}
                      onDown={moveSection.bind(null, section.id, "down")}
                      onDelete={deleteSection.bind(null, section.id)}
                      isFirst={sectionIndex === 0}
                      isLast={sectionIndex === chapter.sections.length - 1}
                      deleteMessage={`Delete section "${section.title}" with all its documents?`}
                    />
                  </div>

                  <div className="flex flex-col gap-1 border-t px-3 py-2">
                    {section.elements.map((element, elementIndex) => (
                      <div key={element.id} className="flex items-center gap-2">
                        <ElementIcon type={element.type} />
                        <RenameForm
                          action={renameElement.bind(null, element.id)}
                          defaultValue={element.title}
                          label="Item title"
                        />
                        <div className="flex shrink-0 items-center justify-end gap-1 md:w-56">
                        {element.type === "DOCUMENT" ? (
                          <>
                            <span className="hidden min-w-0 truncate text-xs text-muted-foreground md:inline">
                              {element.fileName} · {formatSize(element.fileSize)}
                            </span>
                            <a
                              href={`/api/files/${element.id}?download`}
                              className="shrink-0 rounded-md p-2 hover:bg-accent"
                              aria-label="Download"
                            >
                              <Download className="size-4" />
                            </a>
                          </>
                        ) : (
                          <Link
                            href={`/admin/courses/${course.id}/elements/${element.id}`}
                            className="flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-sm font-medium hover:bg-accent"
                          >
                            <Pencil className="size-4" /> Edit {ELEMENT_LABEL[element.type].toLowerCase()}
                          </Link>
                        )}
                        </div>
                        <ItemControls
                          onUp={moveElement.bind(null, element.id, "up")}
                          onDown={moveElement.bind(null, element.id, "down")}
                          onDelete={deleteElement.bind(null, element.id)}
                          isFirst={elementIndex === 0}
                          isLast={elementIndex === section.elements.length - 1}
                          deleteMessage={`Delete ${ELEMENT_LABEL[element.type].toLowerCase()} "${element.title}"?`}
                        />
                      </div>
                    ))}
                    <div className="flex flex-col gap-2 pt-2">
                      <UploadDocumentForm sectionId={section.id} storage={storage} />
                      <form className="flex flex-wrap items-center gap-2">
                        <Input
                          name="title"
                          placeholder="Title for a text page, video or quiz"
                          aria-label="New item title"
                          required
                          className="h-8 w-72"
                        />
                        <PendingButton formAction={addElement.bind(null, section.id, "TEXT")} variant="outline" size="sm">
                          <Type className="size-4" /> Add text page
                        </PendingButton>
                        <PendingButton formAction={addElement.bind(null, section.id, "VIDEO")} variant="outline" size="sm">
                          <PlayCircle className="size-4" /> Add video
                        </PendingButton>
                        <PendingButton formAction={addElement.bind(null, section.id, "QUIZ")} variant="outline" size="sm">
                          <ListChecks className="size-4" /> Add quiz
                        </PendingButton>
                      </form>
                    </div>
                  </div>
                </div>
              ))}

              <div className="max-w-md">
                <AddForm
                  action={addSection.bind(null, chapter.id)}
                  placeholder="New section title"
                  button="Add section"
                />
              </div>
            </div>
          </div>
        ))}

        <div className="max-w-md">
          <AddForm
            action={addChapter.bind(null, course.id)}
            placeholder="New chapter title"
            button="Add chapter"
          />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Learner progress</h2>
        {learnerProgress.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nobody has started this course yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border bg-card">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/50 text-left text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">Learner</th>
                  <th className="px-4 py-2 font-medium">Done</th>
                  <th className="px-4 py-2 font-medium">Last activity</th>
                </tr>
              </thead>
              <tbody>
                {learnerProgress.map(({ user, done, lastActivity }) => (
                  <tr key={user!.id} className="border-b last:border-0">
                    <td className="px-4 py-2">
                      {user!.name} <span className="text-muted-foreground">· {user!.email}</span>
                    </td>
                    <td className="px-4 py-2">
                      {done} of {totalElements} ({totalElements ? Math.round((done / totalElements) * 100) : 0}%)
                    </td>
                    <td className="px-4 py-2 text-muted-foreground">
                      {lastActivity?.toLocaleDateString("en-GB") ?? ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
