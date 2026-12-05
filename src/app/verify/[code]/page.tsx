import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, XCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { normalizeCode } from "@/lib/certificates";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Certificate verification" };

/** Public page: anyone with the ID can confirm a certificate is genuine. */
export default async function VerifyCodePage({ params }: PageProps<"/verify/[code]">) {
  const code = normalizeCode(decodeURIComponent((await params).code));
  const certificate = code
    ? await prisma.certificate.findUnique({
        where: { code },
        select: {
          code: true,
          issuedAt: true,
          user: { select: { name: true } },
          course: { select: { title: true } },
        },
      })
    : null;

  return (
    <div className="mx-auto w-full max-w-md px-4 py-16">
      <Card>
        <CardContent className="flex flex-col items-center gap-3 pt-6 text-center">
          {certificate ? (
            <>
              <BadgeCheck className="size-10 text-done" />
              <h1 className="font-display text-2xl font-semibold">Valid certificate</h1>
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{certificate.user.name}</span> completed{" "}
                <span className="font-medium text-foreground">{certificate.course.title}</span> on{" "}
                {certificate.issuedAt.toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
                .
              </p>
              <p className="font-mono text-xs text-muted-foreground">{certificate.code}</p>
            </>
          ) : (
            <>
              <XCircle className="size-10 text-destructive" />
              <h1 className="font-display text-2xl font-semibold">Certificate not found</h1>
              <p className="text-sm text-muted-foreground">
                No certificate matches this ID. Check it was typed exactly as printed.
              </p>
            </>
          )}
          <Link href="/verify" className="text-sm hover:underline">
            Verify another certificate
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
