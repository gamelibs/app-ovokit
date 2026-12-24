---
status: 编写中
owner: zhanghongqin
version: v0.1
updated: 2026-11-01
---
# 前端架构 · App Router、路由组与页面渲染

> 本文说明 `src/app/` 的组织方式、两条路由组的职责边界，以及核心页面的渲染与数据装配链路。代码引用以 `src/` 为根。

## 1. 顶层结构

```
src/app/
├── [locale]/           # 带语言前缀的动态段（zh-CN 默认无前缀，由 localePrefix: as-needed 决定）
│   ├── (site)/         # 路由组：主站页面（有站点框架：页头/页脚/导航）
│   └── [...rest]/      # 404 兜底
├── (embed)/embed/      # 路由组：iframe 嵌入页（无站点框架，供外部 iframe / demo 引用）
└── api/                # BFF 路由（同一 Next 进程内的服务端接口）
```

路由组 `(site)` 与 `(embed)` 不改变 URL，只组织代码：同一段 `[locale]` 下两组页面共享 i18n，但布局与 chrome 完全独立。

## 2. 国际化机制（next-intl）

- 定义在 `src/i18n/routing.ts`：locales = zh-CN（默认）/ en / ja / ko / es / pt；`localeDetection` 首访按 Accept-Language 302 并写持久 Cookie（一年）；`localePrefix: as-needed` 使默认语言 URL 无前缀。
- `src/middleware.ts` 做语言协商；`src/i18n/request.ts` 按请求解析 locale；页面内导航统一用 `src/i18n/navigation` 导出的 `Link`（自动带前缀）。
- **新增语言的四步**（routing.ts 注释已写明）：locales 追加 → 补 `messages/{locale}.json` → 内容目录 `content/*-{locale}` → 缺失自动回退 en → zh-CN 并标「暂未翻译」。

## 3. 主站路由组 `(site)`

| 路由 | 职责 |
|---|---|
| `/play/[slug]` | 案例帖详情：正文 MDX 渲染 + 数据卡 + 相关推荐 + 收藏 + demo 嵌入。**全站核心价值页** |
| `/archetypes` + `/[key]` | 母型支柱页列表与详情（聚合该母型下案例帖） |
| `/patterns` `/features` `/implementation-traits` | 支柱层其余三类的列表/详情 |
| `/demo/match3` | 三消 demo 页（/demo 无索引页，直达具体 demo） |
| `/favorites` | 用户收藏列表页 |
| `/about` `/contact` `/privacy` `/terms` | 站点页（联系表单走 `src/app/api/contact` + Gmail） |
| `/mod` | 版主后台（HMAC-SHA256 签名 Cookie 鉴权，见 `src/app/api/mod/*`） |

## 4. 嵌入路由组 `(embed)`

`/embed/demos/{archetype|match3|pattern}` 与 `/embed/plays/[slug]`、`/embed/games/*`：渲染自包含 demo 页，无站点导航与 Cookie 横幅，可被案例帖 iframe 或站外引用。demo 产物本身放在 `public/`，嵌入页只做装载与参数透传。

## 5. API 路由（BFF）

集中在 `src/app/api/`，按职责分四簇：

- **AI 生成簇** `ai/`：`analyze-game`、`generate-cover`、`generate-flowchart`、`generate-sketch`、`test`——站点内容配图/分析的生产接口。
- **版主簇** `mod/`：登录/登出/鉴权（`me`）、plays/patterns/features/archetypes/implementation-traits 的稿件操作、`import-platform-games`、`regen-cover`。
- **统计簇** `ovo-track/collect|pull`：边缘采集入库（本地 SQLite）与水位拉取。
- **其余**：`contact`（联系表单）、`demos/[id]`、`plays/[slug]`、`generate-article`。

## 6. 核心页面走查：`/play/[slug]`

以 `src/app/[locale]/(site)/play/[slug]/page.tsx` 为样板，全站页面的标准范式：

1. **静态参数 + ISR**：`generateStaticParams()` 预渲染全部 slug；`export const revalidate = 60` 允许增量再验证。
2. **locale 感知**：`setRequestLocale` + `hasLocale` 保证 SSG 按语言分页；`getTranslations` 取文案。
3. **数据装配**：`getPlayBySlug` / `listPlays`（`src/lib/content/plays.ts`）→ `loadGlossary` 术语表 → `inferArchetypeFromTags`（`src/lib/archetypes/tag-map`）补显式母型 → `getDemoSrc`（`src/lib/demos/registry`）解析 demo 地址 → `readArchetypeSpec` 读母型规格。
4. **组件组合**：`ArticleMarkdown`（MDX 正文）、`CodeBlock`、`TagPill`、`PlayDetailStats`、`DemoEmbed`、`RelatedPlays`、`FavoriteButton`——页面只做装配，不重写交互。
5. **图片策略**：`next/image` 全站迁移中；SVG 封面走 `isSvg` 特例分支。

## 7. 组件与分层约定

- `src/components/` 按领域分 16 组（`sketch` 手绘、`plays` 案例帖、`demos` 嵌入、`mod` 版主、`search` 搜索、`ui` 基础件…）；跨领域复用优先下沉到 `ui`。
- `src/features/` 放页面级业务聚合（当前仅 `archetypes`），是 components 与 lib 之间的编排层。
- `src/lib/` 只放无 UI 的逻辑：内容读取、taxonomy、sketch-svg 生成、AI 调用、限流（`rate-limit.ts`）、Redis（`redis.ts`）等。组件不直接读文件系统，一律经 `lib/content`。
