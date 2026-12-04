import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/session";
import { getCatalog } from "@/lib/learning";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressBar } from "@/components/learn/progress-bar";

export const metadata: Metadata = { title: "My courses" };

export default async function DashboardPage() {
  const user = await requireUser();
  const courses = await getCatalog(user);

  const inProgress = courses.filter((c) => c.progress.done > 0 && c.progress.percent < 100).length;
  const completed = courses.filter((c) => c.progress.total > 0 && c.progress.percent === 100).length;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Welcome, {user.name}</h1>
        <p className="text-sm text-muted-foreground">
          {courses.length} courses available · {inProgress} in progress · {completed} completed
        </p>
      </div>

      {courses.length === 0 ? (
        <p className="text-muted-foreground">
          No courses are available to you yet. Check back soon.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {courses.map((course) => (
            <Link key={course.id} href={`/courses/${course.id}`} className="group">
              <Card className="h-full transition-colors group-hover:bg-accent/50">
                <CardHeader>
                  <CardTitle>{course.title}</CardTitle>
                  {course.description && (
                    <CardDescription className="line-clamp-2">{course.description}</CardDescription>
                  )}
                </CardHeader>
                <CardContent>
                  <ProgressBar progress={course.progress} />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
