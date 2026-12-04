/** Only allow same-site relative paths as post-login destinations. */
export function safeRedirect(next: string | string[] | undefined, fallback = "/dashboard") {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}
