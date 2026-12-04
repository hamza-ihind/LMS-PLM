import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, get } from "@vercel/blob";

/**
 * Document storage.
 * - "blob": Vercel Blob with private access (used whenever BLOB_READ_WRITE_TOKEN is set).
 * - "local": files in ./.uploads, for local development without a Blob store.
 * Files are never served directly: /api/files/[elementId] checks access first.
 */
export type StorageMode = "blob" | "local";

export function storageMode(): StorageMode {
  return process.env.BLOB_READ_WRITE_TOKEN ? "blob" : "local";
}

const LOCAL_DIR = path.join(process.cwd(), ".uploads");
const LOCAL_PREFIX = "local:";

export const ALLOWED_DOCUMENT_TYPES = {
  "application/pdf": "PDF",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "Word",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "PowerPoint",
} as const;

export const MAX_DOCUMENT_BYTES = 100 * 1024 * 1024; // 100 MB

export function isAllowedDocumentType(type: string): type is keyof typeof ALLOWED_DOCUMENT_TYPES {
  return type in ALLOWED_DOCUMENT_TYPES;
}

function safeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(-120) || "file";
}

/** Save an uploaded file locally. Returns the storage key to keep on the element. */
export async function saveLocalFile(file: File): Promise<string> {
  await mkdir(LOCAL_DIR, { recursive: true });
  const name = `${randomUUID()}-${safeFileName(file.name)}`;
  await writeFile(path.join(LOCAL_DIR, name), Buffer.from(await file.arrayBuffer()));
  return `${LOCAL_PREFIX}${name}`;
}

function localPath(key: string) {
  const name = path.basename(key.slice(LOCAL_PREFIX.length));
  return path.join(LOCAL_DIR, name);
}

export async function openFile(
  key: string,
): Promise<{ body: ReadableStream<Uint8Array> | Uint8Array; size: number } | null> {
  if (key.startsWith(LOCAL_PREFIX)) {
    try {
      const file = localPath(key);
      const [data, info] = await Promise.all([readFile(file), stat(file)]);
      return { body: new Uint8Array(data), size: info.size };
    } catch {
      return null;
    }
  }
  const result = await get(key, { access: "private" });
  if (!result || result.statusCode !== 200) return null;
  return { body: result.stream, size: result.blob.size };
}

export async function deleteFile(key: string | null | undefined) {
  if (!key) return;
  try {
    if (key.startsWith(LOCAL_PREFIX)) await rm(localPath(key), { force: true });
    else await del(key);
  } catch (error) {
    // A leftover file is harmless; never block the delete in the database.
    console.error("[storage] could not delete", key, error);
  }
}
