import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { PendingButton } from "@/components/admin/pending-button";
import { deleteGroup, removeGroupMember } from "../actions";
import { AddMemberForm, GroupDetailsForm } from "./group-forms";

export const metadata: Metadata = { title: "Edit group" };

export default async function EditGroupPage({ params }: PageProps<"/admin/groups/[groupId]">) {
  await requireAdmin();
  const { groupId } = await params;
  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: {
        orderBy: { user: { name: "asc" } },
        select: { user: { select: { id: true, name: true, email: true } } },
      },
      courses: { select: { course: { select: { id: true, title: true } } } },
    },
  });
  if (!group) notFound();

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/admin/groups" className="text-sm text-muted-foreground hover:underline">
            ← All groups
          </Link>
          <h1 className="mt-1 font-display text-3xl font-semibold">{group.name}</h1>
        </div>
        <form action={deleteGroup.bind(null, group.id)}>
          <ConfirmButton
            variant="outline"
            message={`Delete group "${group.name}"? Its members lose access to its private courses.`}
          >
            Delete group
          </ConfirmButton>
        </form>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent>
          <GroupDetailsForm group={group} />
        </CardContent>
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Members ({group.members.length})</h2>
        <AddMemberForm groupId={group.id} />
        {group.members.length > 0 && (
          <ul className="divide-y rounded-lg border bg-card">
            {group.members.map(({ user }) => (
              <li key={user.id} className="flex items-center justify-between gap-4 px-4 py-2 text-sm">
                <span>
                  {user.name} <span className="text-muted-foreground">· {user.email}</span>
                </span>
                <form action={removeGroupMember.bind(null, group.id, user.id)}>
                  <PendingButton variant="ghost" size="sm">
                    Remove
                  </PendingButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Private courses</h2>
        {group.courses.length > 0 ? (
          <ul className="list-inside list-disc text-sm">
            {group.courses.map(({ course }) => (
              <li key={course.id}>
                <Link href={`/admin/courses/${course.id}`} className="hover:underline">
                  {course.title}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            None yet. Open a private course and tick this group to give its members access.
          </p>
        )}
      </section>
    </div>
  );
}
