import type { Metadata } from "next";
import Link from "next/link";
import { Award, BookOpen, ShieldCheck, Users, UsersRound } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminOverviewPage() {
  await requireAdmin();
  const [users, admins, courses, published, groups, certificates, recentUsers] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: { in: ["ADMIN", "SUPER_ADMIN"] } } }),
    prisma.course.count(),
    prisma.course.count({ where: { published: true } }),
    prisma.group.count(),
    prisma.certificate.count(),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, name: true, email: true, createdAt: true },
    }),
  ]);

  const stats = [
    { label: "Users", value: users, note: `${admins} admins`, icon: Users, href: "/admin/users" },
    { label: "Courses", value: courses, note: `${published} published`, icon: BookOpen, href: "/admin/courses" },
    { label: "Groups", value: groups, note: "for private courses", icon: UsersRound, href: "/admin/groups" },
    { label: "Certificates", value: certificates, note: "issued so far", icon: Award, href: "/admin" },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-3xl font-semibold">Overview</h1>
        <p className="mt-1 text-muted-foreground">The state of PLM Academy today.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="flex flex-col gap-3 rounded-lg border bg-card p-5 hover:border-primary"
          >
            <span className="flex items-center justify-between text-sm text-muted-foreground">
              {stat.label}
              <stat.icon className="size-4 text-primary" />
            </span>
            <span className="font-display text-4xl font-semibold">{stat.value}</span>
            <span className="text-xs text-muted-foreground">{stat.note}</span>
          </Link>
        ))}
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-semibold">Newest accounts</h2>
        <ul className="divide-y rounded-lg border bg-card">
          {recentUsers.map((user) => (
            <li key={user.id} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
              <span>
                <span className="font-medium">{user.name}</span>{" "}
                <span className="text-muted-foreground">{user.email}</span>
              </span>
              <span className="text-muted-foreground">{user.createdAt.toLocaleDateString("en-GB")}</span>
            </li>
          ))}
        </ul>
      </section>

      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <ShieldCheck className="size-4" /> Only admins can see this area.
      </p>
    </div>
  );
}
