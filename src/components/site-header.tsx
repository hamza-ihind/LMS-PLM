import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { isAdminRole, ROLE_LABELS } from "@/lib/roles";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/container";
import { Logo } from "@/components/brand/logo";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link href={user ? "/dashboard" : "/"} aria-label="PLM Academy home">
          <Logo />
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <ThemeToggle />
          {user ? (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard">My courses</Link>
              </Button>
              {isAdminRole(user.role) && (
                <Button asChild variant="ghost" size="sm">
                  <Link href="/admin">Admin</Link>
                </Button>
              )}
              <span className="ml-2 hidden items-center gap-2 border-l pl-4 sm:flex">
                <span
                  aria-hidden="true"
                  className="flex size-8 items-center justify-center rounded-full bg-ink font-display text-sm font-semibold text-white"
                >
                  {user.name.trim().charAt(0).toUpperCase()}
                </span>
                <span className="flex flex-col leading-tight">
                  <span className="font-medium">{user.name}</span>
                  <span className="text-xs text-muted-foreground">{ROLE_LABELS[user.role]}</span>
                </span>
              </span>
              <SignOutButton />
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/signup">Create account</Link>
              </Button>
            </>
          )}
        </nav>
      </Container>
    </header>
  );
}
