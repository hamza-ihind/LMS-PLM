import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { Button } from "@/components/ui/button";

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <section className="mx-auto flex max-w-2xl flex-col items-start gap-6 py-16">
      <h1 className="text-4xl font-semibold tracking-tight">Learn Product Lifecycle Management</h1>
      <p className="text-lg text-muted-foreground">
        Short, structured courses on PLM, from concept and design to manufacturing, service and
        end of life.
      </p>
      <div className="flex gap-3">
        {user ? (
          <Button asChild size="lg">
            <Link href="/dashboard">Go to my courses</Link>
          </Button>
        ) : (
          <>
            <Button asChild size="lg">
              <Link href="/signup">Get started</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/login">Log in</Link>
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
