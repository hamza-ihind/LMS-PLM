import { requireAdmin } from "@/lib/session";
import { Container } from "@/components/container";
import { AdminNav } from "@/components/admin/admin-nav";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();

  return (
    <Container className="flex flex-col gap-8 py-8 md:flex-row">
      <aside className="md:sticky md:top-24 md:h-fit md:w-52 md:shrink-0">
        <p className="mb-3 px-3 font-display text-sm font-semibold text-muted-foreground">Administration</p>
        <AdminNav />
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </Container>
  );
}
