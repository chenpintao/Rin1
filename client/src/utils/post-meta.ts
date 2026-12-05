type Tag = { name: string };
export const CATEGORY_TAGS = ['前端', '后端', '工程化', '设计', '随笔'];

export const getPostCategory = (tags: readonly Tag[]) => CATEGORY_TAGS.find(c => tags.some(tag => tag.name === c));
export const getPostTags = <T extends Tag>(tags: readonly T[]) => tags.filter(tag => !CATEGORY_TAGS.includes(tag.name));
export const getPostHref = (post: { id: number; alias?: string | null }) => '/blog/' + encodeURIComponent(post.alias || String(post.id));
export const formatPostDate = (value: string) => value.slice(0, 10);

export function estimateReadingTime(content: string) {
  const ideographs = content.match(/[\u3400-\u9fff\u3040-\u30ff]/g)?.length ?? 0;
  const words = content.replace(/[\u3400-\u9fff\u3040-\u30ff]/g, ' ').match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
  return Math.max(1, Math.ceil(ideographs / 350 + words / 220));
}
