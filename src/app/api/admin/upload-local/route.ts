import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { isAdminRole } from "@/lib/roles";
import { isAllowedDocumentType, MAX_DOCUMENT_BYTES, saveLocalFile, storageMode } from "@/lib/storage";

/** Development-only upload used when no Vercel Blob token is configured. */
export async function POST(request: Request) {
  if (storageMode() !== "local") return new Response("Not found", { status: 404 });
  const user = await getCurrentUser();
  if (!user || !isAdminRole(user.role)) return new Response("Forbidden", { status: 403 });

  const file = (await request.formData()).get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file." }, { status: 400 });
  if (!isAllowedDocumentType(file.type)) {
    return NextResponse.json({ error: "Only PDF, Word and PowerPoint files are allowed." }, { status: 400 });
  }
  if (file.size > MAX_DOCUMENT_BYTES) {
    return NextResponse.json({ error: "The file is larger than 100 MB." }, { status: 400 });
  }
  return NextResponse.json({ key: await saveLocalFile(file) });
}
