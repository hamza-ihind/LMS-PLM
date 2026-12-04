import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { safeRedirect } from "@/lib/safe-redirect";
import { AuthCard } from "@/components/auth-card";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const next = safeRedirect((await searchParams).next);
  if (await getCurrentUser()) redirect(next);

  return (
    <AuthCard title="Log in" description="Welcome back. Enter your email and password.">
      <LoginForm next={next} />
    </AuthCard>
  );
}
