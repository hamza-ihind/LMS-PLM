"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { Upload } from "lucide-react";
import { createDocumentElement } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const ACCEPT = ".pdf,.docx,.pptx";
const MAX_BYTES = 100 * 1024 * 1024;

export function UploadDocumentForm({
  sectionId,
  storage,
}: {
  sectionId: string;
  storage: "blob" | "local";
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function uploadFile(file: File): Promise<string> {
    if (storage === "blob") {
      const blob = await upload(`courses/${file.name}`, file, {
        access: "private",
        handleUploadUrl: "/api/admin/upload",
        multipart: file.size > 10 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => setStatus(`Uploading… ${Math.round(percentage)}%`),
      });
      return blob.url;
    }
    const body = new FormData();
    body.append("file", file);
    const response = await fetch("/api/admin/upload-local", { method: "POST", body });
    const json = (await response.json()) as { key?: string; error?: string };
    if (!response.ok || !json.key) throw new Error(json.error ?? "Upload failed.");
    return json.key;
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return;
    if (file.size > MAX_BYTES) {
      setError("The file is larger than 100 MB.");
      return;
    }
    const title = String(form.get("title") || "").trim() || file.name.replace(/\.[^.]+$/, "");

    setBusy(true);
    setError(null);
    setStatus("Uploading…");
    try {
      const key = await uploadFile(file);
      setStatus("Saving…");
      const result = await createDocumentElement({
        sectionId,
        title,
        key,
        fileName: file.name,
        mimeType: file.type,
        fileSize: file.size,
      });
      if (result.error) throw new Error(result.error);
      formRef.current?.reset();
      router.refresh();
    } catch (err) {
      setError((err as Error).message || "Upload failed.");
    } finally {
      setBusy(false);
      setStatus(null);
    }
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-wrap items-center gap-2">
      <Input name="title" placeholder="Document title (optional)" className="h-8 w-56" />
      <Input
        name="file"
        type="file"
        accept={ACCEPT}
        required
        aria-label="Document file"
        className="h-8 w-64 py-1 text-xs"
      />
      <Button type="submit" variant="outline" size="sm" disabled={busy}>
        <Upload className="size-4" />
        {status ?? "Upload document"}
      </Button>
      {error && <span className="text-xs text-destructive">{error}</span>}
    </form>
  );
}
