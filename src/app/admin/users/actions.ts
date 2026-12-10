"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

const schema = z.object({
  userId: z.string().min(1),
  role: z.enum(["USER", "ADMIN", "SUPER_ADMIN"]),
});

export type RoleActionState = { error?: string } | undefined;

/**
 * Change a user's role.
 * Rules: only admins can call it, nobody changes their own role, only a super
 * admin can make someone a super admin, and a super admin's role can never be
 * taken away from the app (so a promoted admin can't remove a super admin).
 */
export async function setUserRole(_prev: RoleActionState, formData: FormData): Promise<RoleActionState> {
  const actor = await requireAdmin();
  const parsed = schema.safeParse({
    userId: formData.get("userId"),
    role: formData.get("role"),
  });
  if (!parsed.success) return { error: "Invalid request." };
  const { userId, role } = parsed.data;

  if (userId === actor.id) return { error: "You can't change your own role." };

  const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!target) return { error: "User not found." };
  if (target.role === "SUPER_ADMIN") return { error: "A super admin's role can't be changed." };
  if (role === "SUPER_ADMIN" && actor.role !== "SUPER_ADMIN") {
    return { error: "Only a super admin can make someone a super admin." };
  }

  await prisma.user.update({ where: { id: userId }, data: { role } });
  revalidatePath("/admin/users");
  return undefined;
}

/** Shared guard: admins can't act on themselves or on the super admin. */
async function loadManageableUser(userId: string) {
  const actor = await requireAdmin();
  if (userId === actor.id) throw new Error("You can't do this to your own account.");
  const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!target) throw new Error("User not found.");
  if (target.role === "SUPER_ADMIN") throw new Error("A super admin can't be changed.");
  return target;
}

/** Deactivate (ban) or reactivate an account. Deactivating signs the user out everywhere. */
export async function setUserBanned(userId: string, banned: boolean) {
  await loadManageableUser(userId);
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { banned } }),
    ...(banned ? [prisma.session.deleteMany({ where: { userId } })] : []),
  ]);
  revalidatePath("/admin/users");
}

export async function deleteUser(userId: string) {
  await loadManageableUser(userId);
  await prisma.user.delete({ where: { id: userId } });
  revalidatePath("/admin/users");
}

/**
 * Mark an account's email as confirmed, for when the person can't receive the
 * confirmation email (for example while real email sending isn't set up).
 */
export async function confirmUserEmail(userId: string) {
  await requireAdmin();
  await prisma.user.update({ where: { id: userId }, data: { emailVerified: true } });
  revalidatePath("/admin/users");
}
