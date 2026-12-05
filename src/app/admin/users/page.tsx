import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { ROLE_LABELS } from "@/lib/roles";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { PendingButton } from "@/components/admin/pending-button";
import { RoleButton } from "./role-button";
import { deleteUser, setUserBanned } from "./actions";

export const metadata: Metadata = { title: "Users" };

export default async function AdminUsersPage() {
  const actor = await requireAdmin();
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, email: true, role: true, emailVerified: true, banned: true, createdAt: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">Users</h1>
        <p className="text-sm text-muted-foreground">{users.length} accounts</p>
      </div>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50 text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-4 py-2 font-medium">Email</th>
              <th className="px-4 py-2 font-medium">Role</th>
              <th className="px-4 py-2 font-medium">Joined</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b last:border-0">
                <td className="px-4 py-2">{user.name}</td>
                <td className="px-4 py-2">
                  {user.email}
                  {!user.emailVerified && (
                    <span className="ml-2 text-xs text-muted-foreground">(unconfirmed)</span>
                  )}
                </td>
                <td className="px-4 py-2">
                  {ROLE_LABELS[user.role]}
                  {user.banned && <span className="ml-2 text-xs text-destructive">Deactivated</span>}
                </td>
                <td className="px-4 py-2 text-muted-foreground">
                  {user.createdAt.toLocaleDateString("en-GB")}
                </td>
                <td className="px-4 py-2">
                  {user.role !== "SUPER_ADMIN" && user.id !== actor.id && (
                    <div className="flex items-center justify-end gap-1">
                      <RoleButton userId={user.id} isAdmin={user.role === "ADMIN"} />
                      <form action={setUserBanned.bind(null, user.id, !user.banned)}>
                        <PendingButton variant="ghost" size="sm">
                          {user.banned ? "Reactivate" : "Deactivate"}
                        </PendingButton>
                      </form>
                      <form action={deleteUser.bind(null, user.id)}>
                        <ConfirmButton
                          variant="ghost"
                          size="sm"
                          className="text-destructive"
                          message={`Delete ${user.name}'s account and all their progress? This can't be undone.`}
                        >
                          Delete
                        </ConfirmButton>
                      </form>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
