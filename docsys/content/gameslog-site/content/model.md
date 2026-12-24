---
status: 编写中
owner: zhanghongqin
version: v0.1
updated: 2026-11-02
---
# 内容数据模型 · 帖子、标签与 Demo 的存放和管理

> 本文回答三个具体问题：游戏案例帖放在哪、由哪些字段构成；游戏标签由谁约束、怎么取值；游戏 Demo 放在哪、页面怎么找到它。三者的管理操作面集中在末节。

## 1. 资产地图

| 资产 | 存放位置 | 真相源 |
|---|---|---|
| 案例帖（40 篇） | `content/plays/{slug}/meta.json + article.mdx` | 本地文件 |
| 案例帖英文镜像 | `content/plays-en/{slug}/` | 本地文件（缺稿回退中文并标未翻译） |
| 支柱页（母型/模式/特征/实现特征） | `content/{archetypes,patterns,features,implementation-traits}[-{locale}]/` | 本地文件，6 语言分目录 |
| 帖子封面 | `public/plays/{slug}/cover.*`（webp/png/jpg/jpeg/svg 自动探测） | 生成管线产物 |
| 帖子级 Demo 包 | `public/embed/plays/{slug}/` 自包含静态包 | ovo_system v2-studio 导出品 |
| 母型/模式级 Demo | `public/demos/atomic/{key}/` + 服务端兜底 | 注册表登记 |
| 标签词表 | `src/lib/taxonomy/taxonomy.json` | ovo-taxonomy 协议同步副本 |

## 2. 案例帖：目录与字段

### 2.1 目录契约

每帖一目录、两文件：`content/plays/{slug}/meta.json`（元数据）+ `article.mdx`（正文）。slug 规则：小写英文连字符（版主接口有 `^[a-z0-9]+(?:-[a-z0-9]+)*$` 硬校验）。英文版放 `content/plays-en/{slug}/`；**语言回退链 ja → en → zh**，回退时页面显示「暂未翻译」标记（`untranslated` 由读取层写入）。

### 2.2 PlayMeta 字段全表

权威类型定义在 `src/lib/content/plays.ts`（`PlayMeta`，第 49–83 行），下表逐字段对齐：

| 字段 | 类型/取值 | 口径 |
|---|---|---|
| `slug` | string | 全局唯一，URL 与目录名 |
| `title` / `subtitle` | string | 标题 / 一句话钩子 |
| `cover` / `coverWide` | `{src, alt}` | 封面资产地址；文件缺失时读取层按扩展名探测 `public/plays/{slug}/`，兜底占位图 |
| `tags` | string[] | **zh 显示名**，词表见 §3；旧标签显示层自动映射 |
| `difficulty` | `"入门" \| "进阶" \| "硬核"`（英文内容可用 `Beginner/Advanced/Hardcore`） | 三档分档 |
| `techStack` | string[] | 引擎/语言/配置表等真实值 |
| `corePoints` | string[] | 3-5 条机制要点 |
| `pattern` | CorePatternKey（如 `spatial`） | 核心玩法原型键，支柱页聚合用 |
| `archetype` | taxonomy archetype key（如 `match-clear`） | 显式母型归属；详情页回链**优先**用它，tag 推断退为兜底 |
| `archetypeSecondary` | archetype key | 第二母型（组合玩法） |
| `lang` | 如 `zh-CN` | 内容语言，缺省 zh-CN |
| `stats` | `{views, likes}` | 浏览/点赞计数（Redis 通道写入，见《数据层与后端》） |
| `breakdown` | `{title, bullets[]}[]` | 机制拆解小节（对应 corePoints 展开） |
| `codeSnippets` | `{title, language, code}[]` | 技术片段，须来自真实实现 |
| `demo` | `{iframeSrc?, note?}` | 见 §4；空对象 = 无 demo，页面不渲染嵌入 |
| `published` | boolean | false 为草稿，不进列表与 sitemap |

### 2.3 读取 API

`getPlayBySlug` / `listPlays` / `listPlaySlugs`（`src/lib/content/plays.ts`）。页面一律经此层取数，禁止组件直读文件系统；`listPlays` 支持按母型/pattern/难度过滤（母型过滤优先用显式 `archetype` 键）。

## 3. 标签体系：谁约束、怎么取值

### 3.1 词表唯一真相源

`src/lib/taxonomy/taxonomy.json`（ovo-taxonomy 协议副本，由 `scripts/sync-taxonomy.mjs` 从分类协议同步，**禁止手改**）。站点侧使用层在 `src/lib/content/play-tags.ts`：

- **行为母型标签（14）**：消除、合成、解谜、行进 / 跑酷、躲避、射击、战斗对抗、策略决策、回合博弈、建造布局、物理、时机 / 反应、成长 / 数值、模拟
- **玩法特征标签（8）**：点击、放置产出、网格、关卡、合成机制、数值成长、Roguelike、限时
- **运营标记（2，非玩法分类）**：推荐、热门
- `availablePlayTags` = 三者合并，是版主后台标签下拉的完整可选项。

### 3.2 取值与兼容规则

1. meta.json 的 `tags` 存 **zh 显示名**（如 `"消除"`），不存 key。
2. 旧标签不改原数据，由 `LEGACY_TAG_MAP` 在显示层映射（如 `塔防→建造布局`、`数值→数值成长`），映射规则依据 `taxonomy/mappings/site-tags.v1.json`。
3. 母型回链优先级：显式 `archetype` 键 > `inferArchetypeFromTags`（`src/lib/archetypes/tag-map.ts`）从 tags 推断。
4. 新增/变更词表：改 ovo_system 的 taxonomy 协议 → 跑 `sync-taxonomy.mjs` → 全站生效；本仓只同步不编辑。

## 4. Demo：三层寻址

### 4.1 帖子级 Demo（案例帖附带的可玩包）

- meta.demo.iframeSrc 形如 `/embed/plays/{slug}/index.html`，物理包在 `public/embed/plays/{slug}/`：v2-studio 静态导出的**自包含包**（`index.html + kernel/ + modules/ + resources/ + ui/ + export-manifest.json`），可整目录挪到任意静态托管。
- `demo: {}`（无 iframeSrc）= 该帖无 demo，页面不渲染嵌入区。
- `demo.note` = 一句话试玩引导，展示在 demo 区域。

### 4.2 母型/模式级 Demo（支柱页的教学 demo）

唯一真相源 = `src/lib/demos/registry.ts` 的 `DEMO_REGISTRY`。每条登记 `{key, kind, src, source}`，`source` 三分层：

| source | 含义 | 位置 |
|---|---|---|
| `atomic` | 手写策展的原子教学 demo | `public/demos/atomic/{key}/index.html`（共用 `core.js` 引擎；母型 6 个 + 模式 2 个有静态包） |
| `server` | 服务端 `ServerDemoPlayer` 兜底渲染（无静态包时降级） | Fastify 后端 step 契约驱动 |
| `platform` | 平台产物包（ovo_system 1022 链路导出的真实游戏包） | 登记进注册表后按 src 寻址 |

**硬规则：页面一律经 `getDemoSrc(kind, key)` 取地址，禁止写死 `/embed/demos/...` 路径**（注册表文件头注释明确的治理规则）。未登记的 key 返回 null，由调用方决定兜底或隐藏。

### 4.3 装载层

`(embed)/embed/*` 路由组只做装载与参数透传：无站点框架、无 Cookie 横幅，供帖子 iframe 与站外引用。`/embed/plays/[slug]` 装载帖子级包，`/embed/demos/{archetype|pattern}/{key}` 按注册表 source 分流 atomic/server 渲染。

## 5. 管理操作面

| 操作 | 入口 | 说明 |
|---|---|---|
| 帖子创建/改稿（含封面上传） | 版主后台 `/mod` → `src/app/api/mod/plays/route.ts` | POST 创建/覆盖（`overwrite`），封面走 dataUrl 上传落 `public/plays/{slug}/`；HMAC-SHA256 签名 Cookie 鉴权 |
| 发布 / 下线 | `src/app/api/mod/plays/publish` · `.../delete` | published 切换 / 删除帖子目录 |
| 封面重生成 | `src/app/api/mod/regen-cover`、`scripts/regen-covers.ts` | 手绘 SVG 封面管线重跑 |
| 平台游戏导入 | `src/app/api/mod/import-platform-games` | 从 ovo_system 游戏管理平台拉取导入 |
| 词表同步 | `scripts/sync-taxonomy.mjs` | taxonomy.json 从协议仓同步 |
| 封面/实体图批量生成 | `scripts/generate-play-covers.ts`、`scripts/generate-entity-assets.ts` | 程序化手绘风资产 |
| 生产线物化 | ovo_system 内容生产线发布 | 写入 `content/plays` + demo 包拷入 `public/embed/plays/`（全流程见《内容生产与发布流程》篇） |

## 6. 改动守则（最小操作集）

- **加一篇帖子**：生产线物化或版主后台创建 → 补 `public/plays/{slug}/` 封面（或跑封面管线）→ `pnpm test:smoke` 全绿。
- **改标签**：优先改 `archetype` 显式键；词表级变更走 sync-taxonomy，不动 meta 旧数据。
- **换/补 demo**：静态包放 `public/embed/plays/{slug}/` 并在 meta.demo 写 iframeSrc；母型级 demo 必须先登记注册表再引用。
- **下架**：published=false 即可，不要删目录（保留反悔空间）。
