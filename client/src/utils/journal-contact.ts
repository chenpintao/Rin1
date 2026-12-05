export const contactFields = [
  ['github', 'GitHub', 'https://github.com/…'],
  ['email', 'Email', 'name@example.com'],
  ['juejin', '掘金', 'https://juejin.cn/user/…'],
  ['zhihu', '知乎', 'https://www.zhihu.com/people/…'],
] as const;

export function contactHref(kind: string, value: unknown): string | undefined {
  if (typeof value !== 'string') return;
  const input = value.trim();
  if (kind === 'email') return /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(input) ? `mailto:${input}` : undefined;
  try {
    const url = new URL(input);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch { /* Ignore empty or incomplete settings. */ }
}
