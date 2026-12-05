import { LifecycleDiagram } from "@/components/brand/lifecycle-diagram";

/** Split layout for sign-in pages: blueprint panel on the left, form on the right. */
export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-[calc(100vh-4rem-4.5rem)] lg:grid-cols-2">
      <aside className="blueprint hidden flex-col justify-between p-12 lg:flex">
        <p className="max-w-sm font-display text-3xl font-semibold leading-tight">
          From concept to end of life, one course at a time.
        </p>
        <LifecycleDiagram className="max-w-sm text-white/90" highlight={1} />
      </aside>
      <div className="flex items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-sm">
          <h1 className="font-display text-3xl font-semibold">{title}</h1>
          {description && <p className="mt-2 text-muted-foreground">{description}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function FormMessage({ kind, children }: { kind: "error" | "info"; children: React.ReactNode }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={
        kind === "error"
          ? "rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
          : "text-sm text-muted-foreground"
      }
    >
      {children}
    </p>
  );
}
