/** Decode the original URL segment exactly once, preserving literal percent escapes. */
export function legacyTagName(pathname: string, fallback: string): string {
  const prefix = '/hashtag/';
  if (!pathname.startsWith(prefix)) return fallback;
  try {
    return decodeURIComponent(pathname.slice(prefix.length));
  } catch {
    return fallback;
  }
}
