---
status: 编写中
owner: zhanghongqin
version: v1.0
updated: 2026-11-02
---
# 对外对接规范 · 接口契约与事件契约（v1.0）

> **本文是 gameslog 站点对外对接的唯一权威规范**。机读索引 = `doc/integration-ledger.v1.json`；两者不一致时以本文为准，变更必须 bump version 并同步 JSON。
> 定位：站点是可脱离管理系统独立运营的发布主体；外部系统（ovo_system 内容生产线编排端 / 未来第三方）按本文对接。核心铁律：**外部系统永不直接写站点内容；对接 = 委派深链（进站点操作）+ 事件回写（出站点状态）**。

## 0. 术语与角色

| 术语 | 含义 |
|---|---|
| 站点/执行端 | 本仓库（app-gameslog），内容与发布的唯一事实持有者 |
| 编排端 | ovo_system 内容生产线；管理选题/门禁/渠道/审计，不持有内容 |
| 对账 | 以站点侧台账（本文 + JSON）为准，两端逐条对齐的过程 |
| slug | 帖子唯一标识，`^[a-z0-9]+(?:-[a-z0-9]+)*$`（小写字母/数字/连字符） |

站点身份：`siteRef = becf127c-e6b3-44c1-9ea2-2939ad5583a1`；生产域名 `gameslog.top`；本地 `http://127.0.0.1:19600`。

---

## 1. 鉴权总约

### 1.1 版主会话（Cookie）

- **登录**：`POST /api/mod/login`，body `{ "password": string }`（= 环境变量 `MOD_PASSWORD`）。
  - 成功 `200 {ok:true}`，写 httpOnly Cookie：`gameslog_mod=<hex>`（sameSite=lax，path=/，7 天，生产环境加 secure）。
  - Cookie 值 = `HMAC-SHA256( HMAC-SHA256(MOD_PASSWORD, "gameslog-mod-signer") , "gameslog_mod" )` 的 hex；校验用 `timingSafeEqual`。
  - 错误：`401 Invalid password`（口令错）；`429 Too many requests`（IP 限流，`Retry-After` 头，秒）；`500 MOD_PASSWORD not configured`。
- **使用**：所有 `/api/mod/*` 写接口与 `/mod/*` 页面均校验此 Cookie，无Bearer/ApiKey等第二通道。
- **对外部系统的含义**：外部系统**不持有、不代持**版主凭据。集成方式只有两种——① 委派深链引导版主在站点内操作（§4）；② 订阅站点事件（§5）。给第三方系统开 MOD_PASSWORD 属违规行为。

### 1.2 事件推送密钥（HMAC）

事件出口用独立共享密钥 `OVO_PIPELINE_EVENTS_SECRET`（与 MOD_PASSWORD 无关），仅用于"站点→编排端"方向，存于双方配置；编排端对应其渠道 `capabilities.eventSecret`。

---

## 2. 写接口契约（站点内向，版主操作）

所有接口 Base = 站点源站地址；响应体除注明外为 JSON。**接口错误统一为纯文本 body**（NextResponse 字符串），成功为 JSON。

### 2.1 创建/覆盖帖子 `POST /api/mod/plays`

| 项 | 约定 |
|---|---|
| Content-Type | `multipart/form-data`（`payload` 字段 = JSON 字符串 + 可选文件 `cover`/`coverWide`/`demoVideo`）或 `application/json` |
| 鉴权 | Cookie `gameslog_mod` |

**body.payload / JSON 体字段**（`CreatePayload`）：

| 字段 | 类型 | 必填 | 约束 |
|---|---|---|---|
| `meta` | PlayMeta 对象 | ✅ | 见《内容数据模型》§2.2 字段全表；`meta.slug` 必须符合 slug 正则，`meta.title`/`meta.subtitle` 非空 |
| `overwrite` | boolean | — | `true` = 覆盖已存在目录；目录已存在且缺省/false → `409` |
| `cover.dataUrl` | string | — | `data:image/{png\|jpeg\|webp\|svg+xml};base64,`，解码 ≤2MB |
| `cover.alt` | string | — | 无障碍文本 |
| `coverWide.alt` | string | — | 同 cover；宽封面文件走 multipart `coverWide` 字段 |
| `articleMdx` | string | — | 正文 MDX；缺省不写文件（保留旧文） |

**multipart 文件字段**：`cover`（image/png\|jpeg\|webp\|svg+xml，≤5MB）、`coverWide`（同）、`demoVideo`（mp4\|webm，≤50MB，落 `/plays/{slug}/demo.{ext}` 并把 `demo.videoSrc` 写入 meta、`demo.iframeSrc` 置空）。

**响应**：`200 {ok:true, slug}`。**错误码**：`401` 未鉴权；`400 Invalid slug…`（正则不过）；`400 Missing title/subtitle`；`400 Missing meta`；`400 Missing payload`（multipart 无 payload 字段）；`400 Invalid cover/wide cover/demo video…`（类型或尺寸）；`409 Slug already exists`。

**边界语义**：创建与覆盖同一入口，由"目录是否已存在"区分（存在 → 必须 overwrite=true，事件分型见 §5.2）；封面缺省时保留 meta 里已有 cover 字段；`stats`/`breakdown`/`codeSnippets` 缺省补 `{views:0,likes:0}`/`[]`/`[]`。

### 2.2 发布/下架 `POST /api/mod/plays/publish`

body：`{ "slug": string, "published": boolean }`。行为：只改写 `content/plays/{slug}/meta.json` 的 `published` 字段。
响应：`200 {ok:true, slug, published}`。错误：`400 Missing slug` / `400 Missing published flag`（published 非 boolean）/ `401` / `404 Play not found`（meta.json 读不到）。
语义：重复发布（published 已是目标值）**不报错**，事件照常发出（接收端幂等吸收）。

### 2.3 删除帖子 `POST /api/mod/plays/delete`

body：`{ "slug": string }`。行为：递归删除 `content/plays/{slug}/` 与 `public/plays/{slug}/`（不存在静默跳过），并清浏览统计记录。
响应：`200 {ok:true}`。错误：`400 Missing slug` / `401`。**删后同 slug 可再创建**（新事件流，接收端以新 eventId 视为新生命周期的开始）。

### 2.4 封面重生成 `POST /api/mod/regen-cover`

（当前站点内部路由，事件 `cover.regenerated` 待接 v1.1；对接前以 JSON 对账表为准。）

### 2.5 平台游戏导入 `POST /api/mod/import-platform-games`

（同上，事件 `post.imported` 待接 v1.1。）

---

## 3. 只读状态面（当前缺口，v1.1 评估）

站点**暂无**对外内容查询 JSON API（无 `GET /api/mod/plays` 列表）。外部系统当前只能通过 §5 事件 + 文件系统物化目录对账获知状态。v1.1 评估补列表接口（返回 slug/title/published/updatedAt 摘要级字段，仍需 Cookie 或专用只读密钥，届时先改本文 bump）。

---

## 4. 委派深链契约（编排端 → 版主浏览器）

| 页面 | 用途 | 参数 |
|---|---|---|
| `/mod/new` | 新建帖子表单 | 无 |
| `/mod/edit/{slug}` | 编辑帖子 | `?from={returnUrl}`（可选） |
| `/mod/cases` | 案例管理视图 | — |
| `/mod/tools` | 工具面板 | — |

**模板化**：编排端在渠道 `capabilities.editorUrlTemplate` 声明模板（如 `http://127.0.0.1:19600/mod/edit/{slug}?from={returnUrl}`），占位符 `{slug}`、`{returnUrl}`（须 URL-encode）。
**from 校验**：仅 `^https?://` 开头生效；生效时编辑页页头渲染「返回内容生产 →」（`<a href>`），否则显示默认「← 返回内容管理」。不自动跳转、不携带任何凭据。
**多语言**：默认语言 zh-CN 无前缀；其余语言前缀 `/en` `/ja`… 编排端种子模板用无前缀形式即可。

---

## 5. 事件契约（站点 → 编排端）

### 5.1 信封（每事件必含）

| 字段 | 类型 | 约束 |
|---|---|---|
| `eventId` | string | UUID v4，**幂等去重键**，生成后不可变，同事件重发必须同 id |
| `type` | string | 白名单，见 §5.2 |
| `occurredAt` | string | ISO-8601 UTC（`new Date().toISOString()`，毫秒） |
| `source` | string | = 站点 siteRef |
| `ref` | string | = slug（事件对象引用） |
| `payload` | object | 摘要级，**禁止正文/封面二进制**；允许键见 §5.2 |

### 5.2 事件类型 × 触发条件 × payload

| type | 触发点（代码路径） | 触发条件 | payload 允许键 |
|---|---|---|---|
| `post.created` | `api/mod/plays` POST 成功返回前 | 目录事先不存在（`exists=false`） | `slug` `title` `url` `published` |
| `post.updated` | 同上 | 目录已存在且 overwrite=true | 同上 |
| `post.published` | `api/mod/plays/publish` 写文件成功后 | `published=true` | `slug` `title` `url` `published` |
| `post.unpublished` | 同上 | `published=false` | 同上 |
| `post.deleted` | `api/mod/plays/delete` 删除完成后 | 无（slug 不存在也发） | `slug` |

payload 取值约定：`url = "/play/{slug}"`（站内路径，非完整域名）；`title = meta.title`；`published = meta.published`（创建/覆盖时取归一化后的值）；`channelId` 键保留（单渠道站点缺省不填，接收端按 siteRef 匹配渠道）。

### 5.3 签名

- 头：`x-ovo-signature: sha256=<hex>`
- 原文：`${eventId}.${type}.${ref}.${occurredAt}`（四段以 `.` 连接，无额外空白，UTF-8）
- 算法：`HMAC-SHA256(key=OVO_PIPELINE_EVENTS_SECRET, msg=原文)`，hex 小写
- **测试向量**（自测必须复现此值）：
  - secret=`gameslog-site-events-v1-9f3a2c71d8e54b6a`
  - eventId=`evt-test-0001`，type=`post.published`，ref=`demo-slug`，occurredAt=`2026-11-02T00:00:00.000Z`
  - 期望签名 = `sha256=81c3fc32eaa506352249a1f6b4ec294b14f62896c51a6af1c67d980b2be74714`

### 5.4 送达与顺序语义（诚实口径）

- **at-most-once**：fire-and-forget 单次尝试，3s 超时仅 warn，不重试、不缓冲。丢事件 = 编排端状态延迟，站点功能不受影响。
- **顺序不保证**：同一 slug 事件可能乱序到达；接收端 v1.0 按到达顺序应用（当前 ovo_system 实现如此），可选增强：按 `occurredAt` 单调守卫（收到早于已应用时间戳的事件则跳过）。
- **重放安全**：重复送达由接收端 eventId 幂等吸收（`{applied:false}`）。
- **时钟**：双方 UTC；签名覆盖 occurredAt 原文但**无时间窗**，防重放完全依赖 eventId 幂等；接收端可选 24h 时效校验。

### 5.5 接收端（编排端）实现规范

- 端点：`POST {gateway}/api/content-pipeline/site-events`。
- 校验顺序：信封必填 → type 白名单 → 渠道匹配（payload.channelId 优先，否则 siteRef）→ HMAC（恒时比较）→ 幂等落库 → 状态回写。
- 状态转换表：created/updated → upsert 草稿（无则建 `channelMeta.siteManaged=true` 托管草稿）；published → 草稿 published + 发布记录（action=`site-event:publish`）；unpublished → 回 approved；deleted → 归档。全程 `audit_log`（actor=siteRef）。
- 错误码：`400` 信封缺字段/类型越白名单；`401` 签名失败；`404` 无匹配启用渠道；`200 {applied:boolean, draftId?}`。

---

## 6. 错误码统一表

| code | 场景 | body 形态 |
|---|---|---|
| 200 | 成功 | JSON |
| 400 | 参数/校验失败（slug 正则、缺字段、文件类型尺寸、payload 缺失误等） | 纯文本原因 |
| 401 | 未鉴权 / 口令错 / 事件签名失败 | 纯文本 |
| 404 | 对象不存在（publish/delete/play not found、无匹配渠道） | 纯文本 |
| 409 | slug 已存在且未 overwrite | 纯文本 |
| 429 | 登录限流（带 Retry-After） | 纯文本 |
| 500 | MOD_PASSWORD 未配置等环境错误 | 纯文本 |

---

## 7. 端到端示例：一个帖子的完整事件流水

```
T0 版主 POST /api/mod/plays {meta:{slug:"water-pour-demo",...}}
    → 200 {ok:true} ；发出 post.created {payload:{slug,title,url:"/play/water-pour-demo",published:false}}
T1 版主 POST /api/mod/plays {overwrite:true, articleMdx:"..."}
    → post.updated {...}
T2 版主 POST /api/mod/plays/publish {slug, published:true}
    → post.published {...} ；编排端草稿转 published + 发布记录
T3 版主 POST /api/mod/plays/publish {slug, published:false}
    → post.unpublished {...} ；编排端回 approved
T4 版主 POST /api/mod/plays/delete {slug}
    → post.deleted {payload:{slug}} ；编排端归档
接收端把 5 条按 occurredAt 排序回放，即还原该帖全生命周期账。
```

## 8. 对接自测清单（新接入方逐项过）

- [ ] 签名向量复现（§5.3 期望 hex 一致）
- [ ] 错签名 → 401；未知 type → 400；重复 eventId → `{applied:false}`
- [ ] 站点 `.env.local` 三变量任一缺省时功能静默关闭
- [ ] 深链 `?from=https://...` 显示回跳按钮；`?from=javascript:...` 不生效
- [ ] 创建 409 → 覆盖 200 → publish/unpublish/delete 事件各一条且字段符合 §5.2
- [ ] 乱序重放后状态与 occurredAt 序一致（或符合接收端声明语义）

## 9. 版本演进

- 变更本文任何字段/事件/接口语义 = bump version（`v1.0`→`v1.1`）+ 同步 `doc/integration-ledger.v1.json` + 通知对端。
- 新增事件/接口的落地顺序铁律：**先改本文与 JSON（bump）→ 改站点代码 → 再改对端**；对端先行视为违规对接。
- v1.1 已预留：cover.regenerated / post.imported / pillar.upserted / GET 只读列表接口。
