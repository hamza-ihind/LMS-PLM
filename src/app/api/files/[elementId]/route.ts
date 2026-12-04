import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { canViewCourse } from "@/lib/access";
import { openFile } from "@/lib/storage";

/** Streams a document after checking the signed-in user can see its course. */
export async function GET(request: Request, ctx: RouteContext<"/api/files/[elementId]">) {
  const { elementId } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const element = await prisma.element.findUnique({
    where: { id: elementId },
    select: {
      fileUrl: true,
      fileName: true,
      mimeType: true,
      section: { select: { chapter: { select: { courseId: true } } } },
    },
  });
  if (!element?.fileUrl || !(await canViewCourse(user, element.section.chapter.courseId))) {
    return new Response("Not found", { status: 404 });
  }

  const file = await openFile(element.fileUrl);
  if (!file) return new Response("Not found", { status: 404 });

  const download = new URL(request.url).searchParams.has("download");
  const fileName = element.fileName ?? "document";
  return new Response(file.body as BodyInit, {
    headers: {
      "Content-Type": element.mimeType ?? "application/octet-stream",
      "Content-Length": String(file.size),
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
