export type JournalLink = {
  label: string;
  url: string;
};

const MAX_LINKS = 24;

function safeHttpUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return;
  const input = value.trim();
  if (!input) return;

  try {
    const url = new URL(input);
    if ((url.protocol === 'http:' || url.protocol === 'https:') && !url.username && !url.password) {
      return url.href;
    }
  } catch {
    // Ignore incomplete or invalid links. Settings may contain a partially typed URL.
  }
}

function labelFor(url: string, label: unknown) {
  if (typeof label === 'string' && label.trim()) return label.trim();
  try {
    return new URL(url).hostname.replace(/^www\./, '') || url;
  } catch {
    return url;
  }
}

export function readJournalLinkDrafts(value: unknown): JournalLink[] {
  let input = value;
  if (typeof input === 'string') {
    const text = input.trim();
    if (!text) return [];
    try {
      input = JSON.parse(text);
    } catch {
      return [];
    }
  }

  if (!Array.isArray(input)) return [];

  return input.slice(0, MAX_LINKS).flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const label = typeof (item as { label?: unknown }).label === 'string' ? (item as { label: string }).label : '';
    const url = typeof (item as { url?: unknown }).url === 'string' ? (item as { url: string }).url : '';
    return [{ label, url }];
  });
}

export function parseJournalLinks(value: unknown): JournalLink[] {
  let input = value;
  if (typeof input === 'string') {
    const text = input.trim();
    if (!text) return [];
    try {
      input = JSON.parse(text);
    } catch {
      return [];
    }
  }

  if (!Array.isArray(input)) return [];

  const links: JournalLink[] = [];
  const seen = new Set<string>();
  for (const item of input) {
    if (!item || typeof item !== 'object') continue;
    const url = safeHttpUrl((item as { url?: unknown }).url);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    links.push({ label: labelFor(url, (item as { label?: unknown }).label), url });
    if (links.length >= MAX_LINKS) break;
  }
  return links;
}

export function parseJournalSkills(value: unknown): string[] {
  if (typeof value !== 'string') return [];
  const seen = new Set<string>();
  return value
    .split(/[,，\n]/)
    .map((item) => item.trim())
    .filter((item) => {
      if (!item || seen.has(item)) return false;
      seen.add(item);
      return true;
    })
    .slice(0, 32);
}
