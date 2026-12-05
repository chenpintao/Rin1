# Rin 技术博客改造 TODO

> 基线：`F:\TBlog\Rin1-main`（原地改造，不新建 Next.js）
> 目标：经典技术博客布局 + 深空玻璃拟态视觉 + Framer Motion 动效 + 高级 Markdown 渲染
> 2026-12-05：六个主要页面已实现并推送（main / 9631c28）。下方已勾选有记录支持的完成项；未勾选项可能部分实现或尚待验收。

## 当前验收记录（9631c28）

- 已验证：验证副本类型检查、32 项客户端测试、客户端生产构建；5 篇示例通过 API 写入本地 D1。
- 浏览器：分类筛选、文章跳转、表格与图片；首页 390/768px 单栏、1440px 双栏，无整页横向溢出。
- 实现差异：页面复用 Journal；阅读进度和返回顶部在 ReadingControls；种子脚本为 scripts/seed-journal.ts，图片随仓库提供。按最新要求卡片圆角为 10px。
- 优先回归：无别名旧文、密码文章、草稿与未列出文章；核对与 blog/archive/tags/about 同名的旧短链接。
- 待补：侧栏年份直达、标签页计数、筛选过渡；全项目构建、1024px、浅色、减少动效和键盘验收。

## 已确定方案

- [x] 改造现有 Rin1-main，不新建站点
- [x] 深色为主，保留 light / system 切换
- [x] 分类使用“标签约定”，不新增数据库字段
- [x] 新增 `/blog`、`/blog/:slug`、`/archive`、`/tags`、`/about`，保留旧路由兼容
- [x] 使用 Framer Motion 实现页面、列表、导航、按钮、返回顶部等动效
- [x] 写入 5 篇覆盖不同年份、分类、标签的示例文章
- [x] 文章正文最大宽度 760–800px，页面容器最大 1200px，侧栏 300px
- [x] 分类标签约定：`前端`、`后端`、`工程化`、`设计`、`随笔`
- [x] 文章链接优先使用 `alias`，没有 alias 时回退 `id`

---

## Phase 0：环境与本地数据

- [x] Bun 1.3.13 已用于本地验证（临时工具目录）
  - 推荐：`powershell -c "irm bun.sh/install.ps1 | iex"`
  - 备选：`cmd /c npm i -g bun`
  - 安装后重开终端，确认 `bun --version`
- [ ] 安装依赖：`bun install`
- [ ] 复制环境模板：`Copy-Item .env.example .env.local`
- [ ] 编辑 `.env.local`：
  - `NAME`、`DESCRIPTION`、`AVATAR` 使用博客演示信息
  - `ADMIN_USERNAME=admin`、`ADMIN_PASSWORD=admin123`
  - `JWT_SECRET` 填本地开发值
  - `S3_*` 填 dummy 值即可，本地设计不需要真实上传
  - `DB_NAME=rin`、`CACHE_STORAGE_MODE=database`
- [ ] 生成开发配置：`bun run dev:setup`
  - 生成 `wrangler.toml`、`client/.env`、`.dev.vars`
- [ ] 执行本地迁移：`bun run db:migrate`
- [ ] 启动开发环境：`bun run dev`
  - 确认前端与 Worker 均可访问
  - 确认 admin/admin123 可登录

---

## Phase 1：基础依赖与数据契约

- [x] 在 client 安装 Framer Motion
  - `cd client && bun add framer-motion@^11`
- [x] 扩展共享类型 `packages/api/src/types.ts`
  - `FeedListResponse.data[]` 增加 `alias?: string | null`
  - `AdjacentFeed` 增加 `alias?: string | null`
  - 如有必要，`TimelineItem` 增加 `alias`
- [x] 服务端补齐 adjacent / timeline 返回的 `alias`（若当前未返回）
  - `server/src/services/feed.ts`
  - 不改数据库结构
- [x] 新增文章元信息工具 `client/src/utils/post-meta.ts`
  - `CATEGORY_TAGS`
  - `getPostCategory(hashtags)`
  - `getPostTags(hashtags)`
  - `getPostHref({ alias, id })`
  - `formatPostDate`
  - `estimateReadingTime(content)`
- [ ] 新增 `client/src/hooks/use-post-feed.ts`
  - 拉取 `client.feed.list({ page, limit: 50, type: "normal" })`
  - `hasNext` 时继续拉取，最多 10 页，合并去重
  - 返回 `{ posts, loading, error, total }`
  - 供首页、`/blog`、`/archive`、`/tags` 复用

---

## Phase 2：公共视觉系统

- [ ] 新增 `client/src/styles/public.css`，并在 `client/src/index.css` 引入
  - `.public-shell` 深空背景令牌
  - 固定径向光晕：低饱和 cyan / blue / violet
  - Hero 网格背景：低透明度 + mask 边缘渐隐
  - 噪点纹理：SVG data URI，透明度约 2%
  - `.glass-card`：半透明、`backdrop-blur`、1px 半透明边框、12–16px 圆角、柔和阴影
  - `.glass-panel`：导航/侧栏/TOC 使用
  - `.gradient-border`：关键卡片渐变描边，hover 提亮
  - `.prose-blog`：正文 760px、行高、标题、链接、列表样式
  - 代码块、引用、表格、图片、分割线、行内代码样式
  - 自定义滚动条
  - light 模式覆盖：`[data-color-mode="light"] .public-shell`
  - `@media (prefers-reduced-motion: reduce)` 全局降级
  - 所有样式尽量限定在 `.public-shell`，避免影响 admin/editor
- [ ] 新增 `client/src/components/blog/public-shell.tsx`
  - 背景层：渐变、网格、噪点
  - 内容层：`relative z-10 min-h-screen`
- [ ] 新增 `client/src/components/blog/blog-container.tsx`
  - 最大宽度 1200px，响应式 padding
  - 桌面两栏：`lg:grid-cols-[minmax(0,1fr)_300px]`
  - 移动端单栏，侧栏在主内容之后
- [ ] 新增 `client/src/components/blog/section-heading.tsx`
  - 小标题、渐变标题、右侧“查看全部”链接
- [ ] 新增 `client/src/components/blog/tag-pill.tsx`
  - 普通 / 选中 / 分类三种状态
  - hover 背景与边框变化
- [ ] 新增 `client/src/components/blog/post-card.tsx`
  - 玻璃卡片、封面图、分类徽章、标题、摘要、日期、标签
  - hover 上浮 4px、边框提亮、标题变色
  - 使用 `motion.article`，支持 `whileHover`
  - 链接 `/blog/${alias ?? id}`
- [ ] 新增 `client/src/components/blog/reading-progress.tsx`
  - `useScroll` + `scaleX`
  - 固定在顶部导航下方
- [ ] 新增 `client/src/components/blog/back-to-top.tsx`
  - 滚动超过 600px 显示
  - `AnimatePresence` 淡入/上移
  - 平滑滚动到顶部
- [ ] 新增 motion 基础组件
  - `client/src/components/motion/motion-variants.ts`
    - `fadeUp`
    - `fadeIn`
    - `staggerContainer`
    - `revealViewport = { once: true, amount: 0.15 }`
  - `client/src/components/motion/reveal.tsx`
    - `whileInView`，只播放一次
    - `useReducedMotion()` 自动降级

---

## Phase 3：主题与全局壳

- [ ] 默认主题改为深色
  - `client/index.html` 增加首屏 inline script：
    - 若 localStorage 无 `theme`，写入 `dark`
    - 立即设置 `data-color-mode`
    - 设置 `meta[name="theme-color"]`
  - `/` 首屏背景改为 `#070b14`，避免白闪
- [x] `packages/config/src/index.ts`
  - `theme.color` 默认改为 `#22d3ee`
- [x] `client/src/hooks/useSiteConfig.ts`
  - 主题色 fallback 改为 `#22d3ee`
- [ ] `client/src/components/footer.tsx`
  - 默认模式由 `system` 改为 `dark`
  - footer 增加玻璃分隔线
  - 保留 light / system 切换
  - 增加 RSS、GitHub、邮箱入口
- [ ] `client/src/app/routes.tsx`
  - 用 `PublicShell` 包裹 `layoutDefinition.renderRouteShell(...)`
  - 仅公共路由使用，AdminRoute 不受影响
  - 新静态路由必须放在 `/:alias` 之前

---

## Phase 4：导航与头部

- [ ] 重做 `client/src/components/site-header/layouts/classic-layout.tsx`
  - 桌面：1200px 浮动玻璃条
  - 左侧品牌、中央导航、右侧操作区
  - 圆角 16px、半透明、`backdrop-blur`、细边框
  - 滚动后加深背景、增强阴影、轻微收紧
  - 移动端：玻璃胶囊 + 菜单按钮
- [ ] `client/src/components/header.tsx`
  - 增加 `data-scrolled` 状态，供 CSS 控制滚动样式
  - 保留 `--header-scroll-offset` 逻辑
  - 导航高度与页面锚点继续保持兼容
- [ ] 重做 `client/src/components/site-header/primitives/nav-bar.tsx`
  - 主导航：首页 `/`、文章 `/blog`、归档 `/archive`、标签 `/tags`、关于 `/about`
  - 动态 `/moments`、友链 `/friends` 保留在侧栏/页脚入口
  - active 判断：
    - `/` 精确匹配
    - `/blog` 包含 `/blog/:slug`
    - `/archive`、`/tags`、`/about` 精确匹配
  - 使用 `motion.span layoutId="nav-active"` 做活动胶囊
  - 移动端菜单项使用同一套 NavBar
- [ ] 新增/重写移动端菜单
  - `client/src/components/site-header/primitives/menu.tsx`
  - 使用 `AnimatePresence` + `motion.div`
  - 全屏遮罩 + 底部/右上滑入面板
  - 打开时锁定 body 滚动
  - 路由变化自动关闭
  - 包含搜索、语言切换、用户头像、导航
- [ ] 导航图标与品牌
  - 头像增加细光晕环
  - 搜索按钮、语言切换、用户头像统一玻璃按钮样式
- [ ] 搜索入口保持 `/search/:keyword`，结果卡片链接改为 `/blog/...`

---

## Phase 5：首页 `/`

- [ ] 新增 `client/src/page/home.tsx`
- [ ] Hero 区
  - 左侧：状态徽章、渐变主标题、副标题、主/次按钮
  - 主按钮“开始阅读” → `/blog`
  - 次按钮“关于我” → `/about`
  - 统计：文章数、标签数、最近更新时间
  - 右侧：终端风格玻璃卡片
    - `$ whoami`
    - 技术栈 / 当前专注方向
    - 模拟命令输出 + 闪烁光标
  - 使用 `staggerContainer` + `fadeUp` 顺序入场
  - Hero 网格与光晕只做低对比装饰
- [ ] 最新文章区
  - 取 `usePostFeed` 前 5 篇
  - `PostCard` 列表
  - “查看全部文章” → `/blog`
  - 滚动进入时 `Reveal` 淡入上移
- [ ] 侧栏 `client/src/components/blog/blog-sidebar.tsx`
  - 个人资料卡：头像、名称、简介、状态点
  - 分类列表：从文章标签中统计
  - 标签云：top 20，按数量调整字号
  - 最近文章：5 篇
  - 归档：按年份链接到 `/archive#year-2026`
  - 快捷链接：动态、友链、RSS、GitHub、邮箱
  - 桌面 sticky `top-24`，移动端排在主内容后
- [x] 保留管理员 draft / unlisted 入口
  - 首页读取 `?type=draft|unlisted` 时渲染原 `FeedsPage` 管理列表
  - 或在侧栏提供仅管理员可见的“草稿/未列出”链接
  - 不破坏原有发布流程

---

## Phase 6：文章列表 `/blog`

- [ ] 新增 `client/src/page/blog.tsx`
- [ ] 数据
  - 使用 `usePostFeed` 拉取全部 normal 文章
  - 过滤在前端完成，适合当前 5 篇规模
  - 后续文章变多时再增加服务端 category/tag 查询参数
- [ ] 筛选
  - 分类 chips：全部 + 5 个分类，显示数量
  - 标签筛选：从文章 hashtags 汇总
  - 关键词搜索：标题、摘要、标签，使用 `useDeferredValue` 防抖
  - 筛选状态写入 URL：`/blog?category=前端&tag=React&q=xxx`
  - 从侧栏标签点击进入时自动应用筛选
- [ ] 列表
  - 每页 6 篇，使用“加载更多”
  - `AnimatePresence mode="popLayout"` 切换筛选时淡出/淡入
  - 卡片 stagger 入场
  - 空状态：提示 + 清除筛选按钮
- [ ] 加载态
  - 玻璃骨架屏，避免白屏
- [ ] 响应式
  - 桌面两栏；移动端单栏
  - 筛选栏横向滚动不溢出
- [ ] 更新旧列表入口
  - `client/src/components/feed_card.tsx` 增加 `alias` 可选属性
  - 旧 `/search/:keyword`、`/hashtag/:name`、`/moments` 的结果链接改为 `/blog/${alias ?? id}`
  - 保留 `target="_blank"` 的地方按现有行为处理

---

## Phase 7：文章详情 `/blog/:slug`

- [x] 路由
  - 新增 `<TocRoute path="/blog/:slug">`，传入 `params.slug`
  - 放在 `/feed/:id` 与 `/:alias` 之前
  - 保留 `/feed/:id` 兼容旧链接
- [ ] `client/src/page/feed.tsx` 结构改造
  - 页面容器改为 `BlogContainer` / 1200px
  - 正文最大 780px
  - 右侧 TOC 300px，`lg` 以下隐藏
  - 文章主体使用玻璃卡片，但正文保持高对比可读
- [ ] 标题与元信息
  - 标题、发布时间、更新时间、分类、标签、阅读时长
  - `staggerContainer` 顺序淡入
  - 分类徽章与标签可点击回到 `/blog?category=` / `?tag=`
- [ ] 阅读进度
  - 顶部渐变进度条
  - 使用 `ReadingProgress`
- [ ] 返回顶部
  - `BackToTop` 固定右下角
  - 滚动 600px 后出现
- [ ] TOC
  - 玻璃面板、sticky、最大高度滚动
  - 当前标题高亮（若现有 hook 支持）
  - 移动端保留 TOC 弹窗按钮
- [ ] 上一篇 / 下一篇
  - 重做 `client/src/components/adjacent_feed.tsx`
  - 玻璃卡片、hover 边框提亮
  - 链接 `/blog/${alias ?? id}`
- [ ] Markdown 渲染样式
  - 代码块：深色背景、12px 圆角、横向滚动、语言标签、复制按钮
  - 引用：主色左边框 + 半透明背景 + 稍亮文字
  - 表格：半透明边框、表头加深、移动端横向滚动
  - 图片：圆角、加载淡入、hover 轻微放大、保留 lightbox
  - 标题锚点保持 scroll-margin
- [ ] 其他模块
  - AI 摘要、密码解锁、评论、mermaid、katex 保留现有逻辑
  - 仅调整外层玻璃卡片与间距
  - 文章宽度拖拽功能保留，移动端隐藏
- [ ] Helmet
  - 标题、描述、og:image、og:type、canonical 保持/补齐

---

## Phase 8：归档 `/archive`

- [ ] 新增 `client/src/page/archive.tsx`
- [ ] 数据
  - 使用 `usePostFeed` 或 `client.feed.list({ limit: 50 })`
  - 按年 → 月分组
  - 使用 `alias` 生成链接
- [ ] 布局
  - 年份大标题 + 年份文章数
  - 左侧时间线竖线 + 节点
  - 月份小标题
  - 每条：日期、标题、分类徽章、标签
  - 移动端日期与标题换行，不横向溢出
- [ ] 动效
  - 年份分组 `Reveal` 依次淡入
  - 节点 hover 主色发光
- [ ] 旧路由 `/timeline`
  - 渲染新版 ArchivePage，或保留旧 TimelinePage 但套用新壳
  - 导航“归档”指向 `/archive`
- [ ] 支持锚点 `/archive#year-2026` 自动滚动

---

## Phase 9：标签 `/tags`

- [ ] 新增 `client/src/page/tags.tsx`
- [ ] 标签云
  - `client.tag.list()` 获取数量
  - 按文章数排序，字号 `clamp(0.9rem, 1.2vw, 1.6rem)`
  - 玻璃标签、hover 提亮、选中主色
  - 显示标签文章数
- [ ] 点击筛选
  - 点击标签后在下方显示该标签文章
  - URL 同步 `?tag=xxx`
  - 再次点击取消筛选
  - 使用 `AnimatePresence` 切换文章列表
- [ ] 空状态与加载态
- [ ] 旧路由 `/hashtags`
  - 渲染新版 TagsPage，或保留并套用新壳
  - 导航“标签”指向 `/tags`
- [x] 文章卡片链接 `/blog/...`

---

## Phase 10：关于 `/about`

- [ ] 新增 `client/src/page/about.tsx`
- [ ] 布局
  - 左侧终端卡片：`$ whoami`、个人简介、技术栈
  - 右侧信息卡：联系方式、社交链接、当前状态
  - 移动端单栏
- [ ] 内容
  - 简介、技能分组（前端 / 后端 / 工程化 / 设计）
  - GitHub、Email、掘金、知乎、RSS
  - 链接使用占位地址，集中放在页面常量中，方便替换
- [ ] 视觉
  - 终端窗口红黄绿圆点
  - 等宽字体、命令行前缀、闪烁光标
  - 技能 chips 玻璃样式
  - 卡片 hover 边框提亮
- [ ] 动效
  - 终端逐行 fade-up
  - 技能 chips stagger
- [x] 路由放在 `/:alias` 之前，避免被文章别名捕获

---

## Phase 11：示例文章与种子数据

- [ ] 新增 `scripts/seed-demo.ts`
  - 使用 `bun scripts/seed-demo.ts` 执行
  - 先 `POST /api/auth/login`（admin/admin123）拿 cookie
  - 再 `POST /api/feed` 创建 5 篇文章
  - 已存在同标题/同内容时跳过并继续
  - 支持 `BASE_URL` 环境变量，默认 `http://localhost:11498`
- [ ] 5 篇示例文章
  - [ ] `react-reading-experience` — 前端 — 2026-11-18
    - 代码块、引用、列表
  - [ ] `glass-design-system` — 设计 — 2026-09-06
    - 图片、表格、渐变/玻璃说明
  - [ ] `edge-cache-workers` — 后端 — 2025-06-21
    - 代码块、表格、性能数据
  - [ ] `monorepo-engineering` — 工程化 — 2024-12-02
    - 表格、目录结构代码块
  - [ ] `deep-writing` — 随笔 — 2024-03-15
    - 长引用、图片、段落
- [x] 每篇包含
  - `title`、`alias`、`summary`、`content`、`tags`、`createdAt`
  - `draft: false`、`listed: true`
  - 分类标签放在 tags 第一位
- [ ] 图片使用稳定的远程 Unsplash URL，避免本地资源依赖
- [ ] 验证首页、`/blog`、`/archive`、`/tags`、详情页均有数据
- [ ] 验证代码复制、表格横向滚动、图片 lightbox、TOC 正常

---

## Phase 12：i18n 与文案

- [ ] 新增 UI 文案 key
  - 导航：`nav.home`、`nav.blog`、`nav.archive`、`nav.tags`、`nav.about`
  - 首页：`home.hero.*`、`home.latest.*`
  - 列表：`blog.*`、`blog.filter.*`、`blog.empty.*`
  - 归档：`archive.*`
  - 标签：`tags.*`
  - 关于：`about.*`
  - 侧栏：`sidebar.*`
  - 文章：`post.*`（阅读时长、分类、上一篇/下一篇、返回顶部）
- [x] 更新四个语言文件
  - `client/public/locales/zh-CN/translation.json`
  - `client/public/locales/en/translation.json`
  - `client/public/locales/ja/translation.json`
  - `client/public/locales/zh-TW/translation.json`
- [ ] 所有新组件使用 `useTranslation()`
- [ ] 运行 `bun run i18n:extract`，检查是否有遗漏 key

---

## Phase 13：验证与收尾

### 代码检查

- [x] `bun run check`
- [ ] `bun run build`
- [x] `bun run test:client`
- [ ] 检查控制台无 React key / hydration / Framer Motion 警告
- [ ] 检查移动端无横向滚动

### 浏览器验收

- [ ] 1440px：两栏布局、侧栏 sticky、Hero 正常
- [ ] 1024px：两栏不拥挤，TOC 正常
- [ ] 768px：单栏，侧栏在主内容后
- [ ] 390px：导航/菜单/筛选/表格/代码块均可用
- [ ] 深色默认，light 模式文字与卡片仍可读
- [ ] `prefers-reduced-motion: reduce` 下无大幅位移动画
- [ ] 导航滚动后玻璃效果增强
- [ ] 移动端菜单打开/关闭平滑，body 不滚动
- [ ] 首页 Hero 顺序入场，滚动区块只播放一次
- [ ] 文章卡片 hover 上浮、边框提亮
- [ ] `/blog` 分类、标签、搜索、加载更多正常
- [ ] 筛选切换时列表动画正常，无闪烁
- [ ] `/archive` 年/月分组正确，锚点可跳转
- [ ] `/tags` 标签云点击可筛选文章
- [ ] `/about` 终端卡片与社交链接正常
- [ ] 详情页标题/元信息/TOC 顺序淡入
- [ ] 阅读进度条、返回顶部正常
- [ ] 上一篇/下一篇链接使用 alias
- [ ] 代码块复制按钮、语言标签正常
- [ ] 引用、表格、图片样式符合要求
- [ ] 图片 lightbox 正常
- [ ] 旧路由 `/feed/:id`、`/timeline`、`/hashtags`、`/hashtag/:name`、`/search/:keyword` 不报错
- [ ] 管理员 draft/unlisted 入口仍可用
- [ ] Admin 设置/写作页面样式未被公共样式污染

### 性能与可访问性

- [ ] Framer Motion 按需引入，避免整包体积失控
- [ ] 移动端降低背景动画/模糊强度
- [ ] 所有图标按钮有 `aria-label`
- [ ] 键盘可操作菜单、筛选、返回顶部
- [ ] 焦点样式可见
- [ ] 图片有 alt（示例文章补全）
- [ ] 颜色对比度满足正文阅读

---

## 交付顺序建议

1. 环境 + 依赖 + 类型 + 种子数据
2. 公共壳、主题、CSS 令牌、motion 基础
3. 导航/头部/页脚
4. 首页 + 侧栏
5. `/blog` 列表
6. 详情页改造
7. `/archive`、`/tags`、`/about`
8. i18n、旧路由兼容、全量验收

## 风险与备注

- 验证副本已运行 Bun 1.3.13、Worker 和本地 D1；完整构建仍待验证。
- API 列表与相邻文章类型已支持可空 alias；仍需无别名旧数据回归。
- 旧缓存可能没有 alias；所有链接使用 `alias ?? id` 回退。
- 分类是标签约定，不新增数据库字段；后续需要真正分类时再加迁移。
- 公共样式必须限定在 `.public-shell`，避免影响 admin/editor。
- `/:alias` 是兜底路由，所有新静态路由必须放在它前面。
- 5 篇示例文章足够展示所有 Markdown 样式；文章增多后再考虑服务端筛选。
