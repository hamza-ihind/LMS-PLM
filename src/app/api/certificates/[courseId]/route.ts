import { getCurrentUser } from "@/lib/session";
import { getOrIssueCertificate, renderCertificatePdf } from "@/lib/certificates";

/** Downloads the signed-in user's certificate for a course, issuing it if the course is complete. */
export async function GET(_request: Request, ctx: RouteContext<"/api/certificates/[courseId]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { courseId } = await ctx.params;
  const certificate = await getOrIssueCertificate(user, courseId);
  if (!certificate) return new Response("Complete every document in the course first.", { status: 403 });

  const bytes = await renderCertificatePdf({
    name: user.name,
    courseTitle: certificate.course.title,
    issuedAt: certificate.issuedAt,
    code: certificate.code,
  });
  const fileName = `certificate-${certificate.code}.pdf`;
  return new Response(bytes as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${fileName}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
