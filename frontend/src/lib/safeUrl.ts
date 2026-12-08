/** Only local previews, https media and same-site paths may be rendered (no javascript:/data: URLs). */
export function safeMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url, window.location.origin);
    const ok =
      u.protocol === "blob:" || u.protocol === "https:" || u.origin === window.location.origin;
    return ok ? u.href : null;
  } catch {
    return null;
  }
}
