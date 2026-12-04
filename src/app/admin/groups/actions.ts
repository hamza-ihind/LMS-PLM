"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

const name = z.string().trim().min(1, "Name is required.").max(100);

export type GroupFormState = { error?: string; saved?: boolean } | undefined;

export async function createGroup(formData: FormData) {
  await requireAdmin();
  const parsed = name.safeParse(formData.get("title"));
  if (!parsed.success) return;
  const existing = await prisma.group.findUnique({ where: { name: parsed.data } });
  const group = existing ?? (await prisma.group.create({ data: { name: parsed.data } }));
  revalidatePath("/admin/groups");
  redirect(`/admin/groups/${group.id}`);
}

export async function updateGroup(
  groupId: string,
  _prev: GroupFormState,
  formData: FormData,
): Promise<GroupFormState> {
  await requireAdmin();
  const parsed = z
    .object({ name, description: z.string().trim().max(500) })
    .safeParse({ name: formData.get("name"), description: formData.get("description") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid data." };

  const clash = await prisma.group.findFirst({
    where: { name: parsed.data.name, id: { not: groupId } },
  });
  if (clash) return { error: "Another group already has that name." };

  await prisma.group.update({
    where: { id: groupId },
    data: { name: parsed.data.name, description: parsed.data.description || null },
  });
  revalidatePath("/admin/groups");
  revalidatePath(`/admin/groups/${groupId}`);
  return { saved: true };
}

export async function deleteGroup(groupId: string) {
  await requireAdmin();
  await prisma.group.delete({ where: { id: groupId } });
  revalidatePath("/admin/groups");
  redirect("/admin/groups");
}

export async function addGroupMember(
  groupId: string,
  _prev: GroupFormState,
  formData: FormData,
): Promise<GroupFormState> {
  await requireAdmin();
  const email = z.string().trim().toLowerCase().email().safeParse(formData.get("email"));
  if (!email.success) return { error: "Enter a valid email." };

  const user = await prisma.user.findUnique({ where: { email: email.data }, select: { id: true } });
  if (!user) return { error: "No account uses that email. The person needs to sign up first." };

  await prisma.groupMember.upsert({
    where: { groupId_userId: { groupId, userId: user.id } },
    create: { groupId, userId: user.id },
    update: {},
  });
  revalidatePath(`/admin/groups/${groupId}`);
  revalidatePath("/admin/groups");
  return { saved: true };
}

export async function removeGroupMember(groupId: string, userId: string) {
  await requireAdmin();
  await prisma.groupMember.deleteMany({ where: { groupId, userId } });
  revalidatePath(`/admin/groups/${groupId}`);
  revalidatePath("/admin/groups");
}
