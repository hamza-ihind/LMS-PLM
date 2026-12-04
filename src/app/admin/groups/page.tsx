import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { AddForm } from "@/components/admin/item-controls";
import { createGroup } from "./actions";

export const metadata: Metadata = { title: "Groups" };

export default async function AdminGroupsPage() {
  await requireAdmin();
  const groups = await prisma.group.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, _count: { select: { members: true, courses: true } } },
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">Groups</h1>
        <p className="text-sm text-muted-foreground">
          Put users in groups, then give groups access to private courses.
        </p>
      </div>

      <div className="max-w-md">
        <AddForm action={createGroup} placeholder="New group name" button="Create group" />
      </div>

      {groups.length > 0 ? (
        <ul className="divide-y rounded-lg border bg-card">
          {groups.map((group) => (
            <li key={group.id}>
              <Link
                href={`/admin/groups/${group.id}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-accent"
              >
                <span className="font-medium">{group.name}</span>
                <span className="text-xs text-muted-foreground">
                  {group._count.members} members · {group._count.courses} private courses
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No groups yet.</p>
      )}
    </div>
  );
}
