import type { Metadata } from "next";
import Link from "next/link";
import { Award, Download } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { getCatalog } from "@/lib/learning";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/container";
import { ProgressBar } from "@/components/learn/progress-bar";
import { CourseCover } from "@/components/learn/course-cover";

export const metadata: Metadata = { title: "My courses" };

export default async function DashboardPage() {
  const user = await requireUser();
  const [courses, certificates] = await Promise.all([
    getCatalog(user),
    prisma.certificate.findMany({
      where: { userId: user.id },
      orderBy: { issuedAt: "desc" },
      select: { code: true, issuedAt: true, course: { select: { id: true, title: true } } },
    }),
  ]);

  const inProgress = courses.filter((c) => c.progress.done > 0 && c.progress.percent < 100);
  const completed = courses.filter((c) => c.progress.total > 0 && c.progress.percent === 100).length;
  const current = inProgress.sort((a, b) => b.progress.percent - a.progress.percent)[0];
  const firstName = user.name.split(" ")[0];

  const stats = [
    { label: "Available courses", value: courses.length },
    { label: "In progress", value: inProgress.length },
    { label: "Completed", value: completed },
    { label: "Certificates", value: certificates.length },
  ];

  return (
    <>
      <section className="border-b bg-card">
        <Container className="flex flex-col gap-6 py-10 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-4xl font-semibold">Hello, {firstName}</h1>
            <p className="mt-2 text-muted-foreground">
              {current
                ? "Pick up where you left off, or start something new."
                : courses.length > 0 && completed === courses.length
                  ? "You've completed every course available to you."
                  : "Choose a course to get started."}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="border-l-2 border-line pl-3">
                <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                <dd className="font-display text-3xl font-semibold">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      <Container className="flex flex-col gap-12 py-10">
        {current && (
          <section className="blueprint flex flex-col gap-6 rounded-lg p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="flex-1">
              <p className="text-sm text-white/70">Continue learning</p>
              <h2 className="mt-1 font-display text-2xl font-semibold">{current.title}</h2>
              <ProgressBar progress={current.progress} tone="dark" className="mt-4 max-w-md" />
            </div>
            <Button asChild size="lg" className="bg-white text-ink hover:bg-white/90">
              <Link href={`/courses/${current.id}`}>Continue course</Link>
            </Button>
          </section>
        )}

        <section className="flex flex-col gap-5">
          <h2 className="font-display text-2xl font-semibold">Courses</h2>
          {courses.length === 0 ? (
            <div className="rounded-lg border border-dashed bg-card px-6 py-12 text-center">
              <p className="font-medium">No courses are open to you yet.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                When an admin publishes a course for you, it will appear here.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((course, i) => (
                <Link
                  key={course.id}
                  href={`/courses/${course.id}`}
                  className="flex flex-col overflow-hidden rounded-lg border bg-card transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <CourseCover title={course.title} index={i} />
                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <h3 className="font-display text-lg font-semibold leading-snug">{course.title}</h3>
                    {course.description && (
                      <p className="line-clamp-2 text-sm text-muted-foreground">{course.description}</p>
                    )}
                    <ProgressBar progress={course.progress} className="mt-auto pt-2" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {certificates.length > 0 && (
          <section className="flex flex-col gap-5">
            <h2 className="font-display text-2xl font-semibold">My certificates</h2>
            <ul className="divide-y rounded-lg border bg-card">
              {certificates.map((certificate) => (
                <li key={certificate.code} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <span className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-full bg-signal/15">
                      <Award className="size-5 text-signal" />
                    </span>
                    <span className="flex flex-col">
                      <span className="font-medium">{certificate.course.title}</span>
                      <span className="text-sm text-muted-foreground">
                        Issued {certificate.issuedAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
                        , ID {certificate.code}
                      </span>
                    </span>
                  </span>
                  <Button asChild variant="outline" size="sm">
                    <a href={`/api/certificates/${certificate.course.id}`} target="_blank" rel="noopener">
                      <Download className="size-4" /> Download
                    </a>
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </Container>
    </>
  );
}
