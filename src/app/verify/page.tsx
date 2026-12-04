import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { normalizeCode } from "@/lib/certificates";
import { AuthCard } from "@/components/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const metadata: Metadata = { title: "Verify a certificate" };

export default async function VerifyPage({ searchParams }: PageProps<"/verify">) {
  const { code } = await searchParams;
  const normalized = typeof code === "string" ? normalizeCode(code) : null;
  if (normalized) redirect(`/verify/${normalized}`);

  return (
    <AuthCard title="Verify a certificate" description="Enter the certificate ID printed on the certificate.">
      <form className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="code">Certificate ID</Label>
          <Input id="code" name="code" placeholder="ABCD-EFGH-JKMN" required />
        </div>
        {typeof code === "string" && (
          <p className="text-sm text-destructive">That doesn&apos;t look like a certificate ID.</p>
        )}
        <Button type="submit">Verify</Button>
      </form>
    </AuthCard>
  );
}
