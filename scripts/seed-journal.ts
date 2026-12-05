// Run against the local dev Worker: bun scripts/seed-journal.ts
import type { CreateFeedRequest } from '@rin/api';

const base = new URL(process.env.BASE_URL || 'http://localhost:11498');
if (!['localhost','127.0.0.1','[::1]'].includes(base.hostname)) throw new Error('This seed is for a local development database.');
const entries = [
  ['react-reading-experience','让长文章里的搜索框保持流畅','2026-11-18',['前端','React'],'输入和列表渲染可以使用不同的更新优先级。','## 先看输入延迟\n逐字输入时，昂贵的列表计算会和按键争用主线程。先让输入框回显，再用延迟值驱动结果列表。\n\n```tsx\nconst query = useDeferredValue(input);\nconst matches = useMemo(() => find(posts, query), [posts, query]);\n```\n\n> 延迟渲染不等于减少请求。远程搜索仍需单独处理取消和缓存。'],
  ['glass-design-system','玻璃卡片：先检查文字，再调整模糊','2026-09-06',['设计','CSS'],'用同一段文字检查亮部和暗部，避免把模糊误当作对比度。','## 从实色面板开始\n逐步降低面板的不透明度，在光晕最亮的位置检查小字号文字。\n\n| 元素 | 检查方法 |\n|---|---|\n| 正文 | 在明暗两种背景朗读一段 |\n| 链接 | 键盘聚焦时轮廓清晰 |\n\n![青色网格与面板示意](/journal-grid.svg)'],
  ['edge-cache-workers','边缘缓存里的两种时间','2025-06-21',['后端','Workers'],'浏览器和共享缓存不必以同一频率重新验证文章。','## 分开设置有效期\n允许共享缓存短暂复用公开文章，但让浏览器每次验证自己的副本。\n\n```http\nCache-Control: public, max-age=0, s-maxage=60\n```\n\n## 个性化内容\n登录态页面和草稿走单独路径，不能和公开文章共用缓存。'],
  ['monorepo-engineering','一次接口变更应该改几个包？','2024-12-02',['工程化','TypeScript'],'从文章别名字段追踪数据库、公共契约和页面之间的边界。','## 从消费者倒推\n文章列表只需要标题、摘要与链接。详情页才需要正文，不要因为共享类型方便就把正文塞进列表。\n\n| 层 | 职责 |\n|---|---|\n| API 包 | 描述可为空的别名 |\n| 服务端 | 返回列表字段 |\n| 客户端 | 无别名时使用数字 ID |'],
  ['deep-writing','把一次排查写成别人能用的笔记','2024-03-15',['随笔','写作'],'留下判断依据，比只留下最终命令更有用。','## 从一个问题开始\n记录预期结果和实际结果。删掉不影响结论的步骤，但留下曾经推翻猜测的那条证据。\n\n> 如果三个月后重新遇到这个问题，哪一行能让我少绕一次路？\n\n## 收尾\n为笔记加上版本和日期，标明结论在哪些条件下成立。'],
] as const;
const login = await fetch(new URL('/api/auth/login',base),{ method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({username:process.env.ADMIN_USERNAME || 'admin',password:process.env.ADMIN_PASSWORD || 'admin123'}) });
if (!login.ok) throw new Error(`Local admin login failed (${login.status})`);
const cookie = login.headers.getSetCookie().map(v => v.split(';')[0]).join('; ');
for (const [alias,title,date,tags,summary,content] of entries) {
  const existing = await fetch(new URL('/api/feed/'+alias,base),{headers:{cookie}});
  if (existing.ok) { console.log(`Skipping ${alias}`); continue; }
  if (existing.status !== 404) throw new Error(`${alias}: lookup ${existing.status}`);
  const payload: CreateFeedRequest = {alias,title,createdAt:date+'T08:00:00Z',tags:[...tags],summary,content,draft:false,listed:true};
  const response = await fetch(new URL('/api/feed',base),{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(payload)});
  if (!response.ok) throw new Error(`${alias}: ${response.status} ${await response.text()}`);
  console.log(`Created ${alias}`);
}
