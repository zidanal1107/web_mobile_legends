export interface MediaObject {
  id: string;
  fileName: string;
  filePath: string;
  mimeType: string;
  fileSize: number;
  altText?: string | null;
  createdAt: string;
}

export function resolveMediaUrl(
  input?: { filePath?: string | null } | string | null,
  fallback = "/images/placeholder.png"
): string {
  const path = typeof input === "string" ? input : input?.filePath;
  if (!path) return fallback;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return path.startsWith("/") ? path : `/${path}`;
}