import Link from "next/link";
import { BookOpenCheck, FileText, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/container";
import { LifecycleDiagram } from "@/components/brand/lifecycle-diagram";

const steps = [
  {
    icon: FileText,
    title: "Read the course documents",
    text: "Each course is split into chapters and short sections. Open the PDFs in your browser or download the Word and PowerPoint files.",
  },
  {
    icon: BookOpenCheck,
    title: "Track what you've finished",
    text: "Mark each document as done. Your progress is saved, so you can stop and pick up where you left off.",
  },
  {
    icon: ShieldCheck,
    title: "Earn a certificate",
    text: "Finish every document in a course to download a certificate with an ID anyone can verify.",
  },
];

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <>
      <section className="blueprint">
        <Container className="grid items-center gap-10 py-16 md:grid-cols-[1.1fr_1fr] md:py-24">
          <div className="flex flex-col items-start gap-6">
            <h1 className="font-display text-4xl font-semibold leading-[1.05] sm:text-6xl">
              Every product has a lifecycle. Learn to manage all of it.
            </h1>
            <p className="max-w-xl text-lg text-white/75">
              Courses on Product Lifecycle Management for Segula Technologies teams, from the first
              concept to end of life.
            </p>
            <div className="flex flex-wrap gap-3">
              {user ? (
                <Button asChild size="lg" className="bg-white text-ink hover:bg-white/90">
                  <Link href="/dashboard">Go to my courses</Link>
                </Button>
              ) : (
                <>
                  <Button asChild size="lg" className="bg-white text-ink hover:bg-white/90">
                    <Link href="/signup">Create your account</Link>
                  </Button>
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
                  >
                    <Link href="/login">Log in</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
          <LifecycleDiagram animated className="mx-auto max-w-md text-white" />
        </Container>
      </section>

      <section>
        <Container className="py-16">
          <h2 className="font-display text-2xl font-semibold">How it works</h2>
          <ol className="mt-8 grid gap-10 md:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step.title} className="flex flex-col gap-3 border-t-2 border-ink pt-5">
                <span className="flex items-center gap-3">
                  <span className="font-display text-sm font-semibold text-muted-foreground">Step {i + 1}</span>
                  <step.icon className="size-5 text-primary" />
                </span>
                <h3 className="font-display text-xl font-semibold">{step.title}</h3>
                <p className="text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>
    </>
  );
}
