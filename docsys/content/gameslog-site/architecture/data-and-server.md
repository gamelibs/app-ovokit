---
status: 编写中
owner: zhanghongqin
version: v0.1
updated: 2026-11-01
---
# 数据层与后端 · content 读取层与 Fastify 服务

> 本文说明两条数据主线：站点内容的存储与读取（文件即数据库），以及独立 Fastify 算法/Demo 后端的契约。

## 1. 原则：本地内容文件是唯一数据源

站点不依赖外部 CMS 或数据库渲染内容。`content/` 下的本地文件即唯一真相源，构建期由读取层解析为类型化对象。内容由 ovo_system 内容生产线发布物化写入（流程见《内容生产与发布流程》篇），本仓内只改不产。

## 2. 内容存储结构

每篇案例帖一个目录，两个文件：

```
content/plays/{slug}/
├── meta.json      # PlayMeta：slug/title/subtitle/cover/coverWide/tags/difficulty/
│                  #   techStack/corePoints/pattern(archetype)/stats/breakdown/
│                  #   codeSnippets/demo{iframeSrc,note}/published（字段口径见《案例帖编写规范》）
└── article.mdx    # 正文（推荐五段结构，见编写规范）
```

支柱层实体（archetypes/patterns/features/implementation-traits）同构：`{key}/meta.json + article.mdx`，但按 6 语言分目录（`archetypes/`、`archetypes-en/`、`archetypes-es/`…）。全站术语表集中在 `content/glossary.json`。

## 3. 读取层 `src/lib/content/`

| 模块 | 职责 |
|---|---|
| `plays.ts` | 案例帖读取：`getPlayBySlug` / `listPlays` / `listPlaySlugs`，`ContentLocale` 语言解析与回退（en → zh-CN） |
| `glossary.ts` | 术语表加载（`loadGlossary`），正文渲染时链接化 |
| `play-tags.ts` | tag/difficulty 的本地化显示（`localizeTag` / `localizeDifficulty`） |
| `views.ts` | 浏览数视图聚合（与 Redis 统计对齐） |

支撑库：`src/lib/taxonomy/taxonomy.json`（封闭分类词表）、`src/lib/archetypes/`（tag→母型推断 `tag-map`、母型规格 `spec`）、`src/lib/sketch-svg/`（手绘 SVG 程序化生成器，封面与说明图的唯一产出方式）。

## 4. Fastify 算法/Demo 后端（`server/`）

独立进程（`pnpm algo:dev` 启动，tsx 直跑），与 Next.js 前端解耦，Swagger UI 挂在 `/docs`。

**两类注册表定义，同一套契约：**

- `server/algos/registry.ts`：纯算法定义（`AlgoDefinition`：id/name/description/tags + `inputSchema` + `run`）。
- `server/demos/registry.ts`：交互 Demo 定义（`DemoDefinition`：+ `initSchema`/`init`/`stepSchema`/`step`），实现按领域分文件：`demos/archetypes/`、`demos/patterns/`（action/management/merge/spatial/strategy）、`demos/match3/`。

**HTTP 契约**（`server/index.ts`）：

| 端点 | 行为 |
|---|---|
| `GET /health` | 存活探针 |
| `GET /api/algos[/:id]` | 算法元信息清单/详情 |
| `POST /api/algos/:id/run` | 执行：zod 校验输入（失败 400 带 issues）→ `def.run` → `{output, durationMs}` |
| `GET /api/demos[/:id]` | Demo 元信息（含 init/action 的 help 与示例） |
| `POST /api/demos/:id/init` | 初始化：校验 → `def.init` → 初始状态 |
| `POST /api/demos/:id/step` | 步进：校验 → `def.step` → 新状态（客户端据此渲染） |

**关键设计**：所有输入一律 zod schema 校验，错误统一 `{error, issues}` 结构；定义即文档（swagger 自动生成）；算法与 demo 纯函数化（`run`/`step` 无副作用），便于测试与复刻。

生产运行：`pnpm algo:pm2`（`ecosystem.algo.config.js`），宿主 Nginx 反代（部署细节见《部署与运维》篇）。

## 5. 统计双通道

- **view/like**：`@upstash/redis` 为主，文件系统 fallback；写路径带频率限制（`src/lib/rate-limit.ts`）。
- **访问统计自研口径**：前端埋点 → `src/app/api/ovo-track/collect` → 本地 SQLite（`data/ovo-analytics.sqlite`，不入 git）→ `pull` 端点按水位被中心库拉取。与 CF 请求口径、GA cookie 口径并列第三口径（架构归属 ovo_system，本节只述本仓侧采集端）。
