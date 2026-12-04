import "server-only";
import { prisma } from "@/lib/prisma";
import { isAdminRole } from "@/lib/roles";
import type { CurrentUser } from "@/lib/session";

/**
 * Who can see a course:
 * - admins: every course, published or not
 * - users: published PUBLIC courses, and published PRIVATE courses assigned to one of their groups
 */
export function visibleCoursesWhere(user: CurrentUser) {
  if (isAdminRole(user.role)) return {};
  return {
    published: true,
    OR: [
      { visibility: "PUBLIC" as const },
      { groups: { some: { group: { members: { some: { userId: user.id } } } } } },
    ],
  };
}

export async function canViewCourse(user: CurrentUser, courseId: string) {
  const count = await prisma.course.count({
    where: { id: courseId, ...visibleCoursesWhere(user) },
  });
  return count > 0;
}
