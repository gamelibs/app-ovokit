---
status: 编写中
owner: zhanghongqin
version: v0.1
updated: 2026-11-01
---
# 总览 · 站点定位、技术栈与全景

> 本文是 gameslog-site 仓库的全局入口说明：这个站点是什么、由什么构成、代码与数据如何流转。读完本篇应能回答「改动落在哪一层」。

## 1. 站点定位

gameslog（仓库名 `app-gameslog`）是一个**玩法技术实现分享站**：每篇案例帖（`/play/{slug}`）拆解一个具体游戏的机制实现——用哪些母型、怎么组合、参数怎么调——并附可自包含运行的试玩 Demo。内容组织为双层模型：

- **实例层**：案例帖（`content/plays/{slug}/`，40 篇；英文镜像 `plays-en/`，缺稿回退中文并标未翻译）。
- **支柱层**：母型页（`content/archetypes/`）、玩法模式页（`patterns/`）、实现特征页（`implementation-traits/`）、特性页（`features/`），为案例帖提供分类聚合与内链权重回路。

对外出口：`gameslog.top`（生产）。风格为统一的手绘风（详见《手绘风格契约》篇）。

## 2. 技术栈与运行要求

| 层 | 选型 | 说明 |
|---|---|---|
| 前端框架 | Next.js 16（App Router）+ React 19 | `dev`/`build` 使用 `--webpack` |
| 样式 | Tailwind CSS v4（`@tailwindcss/postcss`） | 设计令牌见手绘风格契约 |
| 国际化 | next-intl 4 | zh-CN 默认无前缀，en/ja/ko/es/pt 前缀路径 |
| 算法/Demo 后端 | Fastify 4 + zod + @fastify/swagger | 独立进程，见《数据层与后端》篇 |
| 统计 | @upstash/redis（view/like）+ 自研 ovo-track 采集 | 频率限制 `src/lib/rate-limit.ts` |
| 手绘渲染 | roughjs + 自研 sketch-svg 生成器 | `src/lib/sketch-svg/` |
| 运行要求 | Node ≥ 20，pnpm ≥ 9 | `package.json` engines 声明 |

## 3. 仓库结构总览

```
gameslog-site/
├── src/
│   ├── app/                  # App Router 页面与 API 路由（详见《前端架构》篇）
│   │   ├── [locale]/(site)/  # 主站页面（play、archetypes、mod 等）
│   │   ├── (embed)/embed/    # iframe 嵌入页（demos/games/plays，无站点框架）
│   │   └── api/              # 前端 BFF 路由（ai/*、mod/*、ovo-track 等）
│   ├── components/           # 16 组 UI 组件（sketch/plays/demos/mod/search/ui…）
│   ├── features/             # 页面级业务聚合（当前仅 archetypes）
│   ├── lib/                  # 读取层与工具（content/taxonomy/sketch-svg/ai…）
│   └── i18n/                 # next-intl 路由与导航封装 + middleware.ts
├── server/                   # Fastify 算法/Demo 后端（独立进程）
│   ├── index.ts              # 入口：cors + swagger(/docs) + 路由注册
│   ├── algos/                # 算法定义注册表（registry + types）
│   └── demos/                # Demo 定义（archetypes/ patterns/ match3）
├── content/                  # 全部站点内容（本地文件即数据源，见《内容数据模型》篇）
│   ├── plays/{slug}/         # 案例帖：meta.json + article.mdx（40 篇）
│   ├── plays-en/ …           # 各语言镜像（缺稿回退 zh-CN 并标未翻译）
│   ├── archetypes/ patterns/ features/ implementation-traits/（各 6 语言）
│   ├── glossary.json         # 术语表
│   └── contact-messages/     # 联系表单落盘
├── public/                   # 静态资源（demo 包、embed、SVG 资产）
├── scripts/                  # 工具脚本（smoke-test、封面/实体图生成、压缩、release）
├── doc/                      # 仓内既有文档（部署说明、风格契约、开发说明…）
├── memory/                   # 项目记忆（STATUS/BACKLOG/DECISIONS/daily）
└── deploy.sh / Dockerfile / ecosystem.*.config.js   # 部署三通道（见《部署与运维》篇）
```

## 4. 常用命令

| 命令 | 用途 |
|---|---|
| `pnpm dev` | 前端开发服务器（Next.js） |
| `pnpm algo:dev` | Fastify 后端开发（swagger UI 在 `/docs`） |
| `pnpm typecheck` / `pnpm lint` | 类型检查 / ESLint |
| `pnpm test:smoke` | 全站 smoke test（68 页面） |
| `pnpm build && pnpm start` | 生产构建与运行 |
| `pnpm release` / `release:push` | 发布脚本（提交 + 推送 + deploy 分支） |
| `pnpm generate:covers` | 程序化生成玩法封面（手绘 SVG 管线） |
| `pnpm agent:next` / `agent:run` | 任务看板自动推进（dry / execute 两种模式） |

## 5. 权威入口文件（改代码前先读）

- `doc/AGENT_CONTEXT.md`：最小协作上下文、目录地图、流量优化约定。
- `doc/手绘风格契约.md`：视觉唯一真相源。
- `doc/deploy-运行说明.md`：部署与排障。
- `memory/STATUS.md` + `memory/BACKLOG.md`：当前状态与任务看板。

## 6. 全景数据流

```
内容文件 content/*  ──(src/lib/content 读取层)──▶ 页面 SSG/ISR(revalidate=60) ──▶ 站点
ovo_system 内容生产线 ──(发布物化)──▶ content/plays + 静态 demo 包(public/embed/plays)
浏览器 demo iframe ──▶ (embed)/embed/* 自包含页（可脱离主站运行）
采集 /api/ovo-track/collect ──▶ data/ovo-analytics.sqlite ──(pull)──▶ 中心汇聚
view/like ──▶ Upstash Redis（含文件系统 fallback）
```
