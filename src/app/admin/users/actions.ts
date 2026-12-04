"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

const schema = z.object({
  userId: z.string().min(1),
  role: z.enum(["USER", "ADMIN"]),
});

export type RoleActionState = { error?: string } | undefined;

/**
 * Promote a user to admin or demote an admin to user.
 * Rules: only admins can call it, nobody changes their own role, and the
 * super admin's role can never be changed (or granted) from the app.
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
  if (target.role === "SUPER_ADMIN") return { error: "The super admin's role can't be changed." };

  await prisma.user.update({ where: { id: userId }, data: { role } });
  revalidatePath("/admin/users");
  return undefined;
}
