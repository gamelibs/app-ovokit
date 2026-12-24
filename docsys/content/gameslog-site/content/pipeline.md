---
status: 编写中
owner: zhanghongqin
version: v0.1
updated: 2026-11-02
---
# 内容生产与发布流程（ovo_system 生产线对接）

> 本文说明站点内容从选题到上线的完整链路，以及本仓在其中的职责边界。权威设计文档：`doc/站点内容生产线说明.md`（ovo_system `docs/site-content-production-line.md` 的存档副本）。

## 1. 职责边界（硬性）

| 侧 | 归属 | 职责 | 禁止 |
|---|---|---|---|
| 生产端 | ovo_system | 选题、生成、审核、发布、回流分析 | 不含任何站点渲染细节 |
| 展示端 | 本仓 | 渲染 ContentPack 物化后的内容文件 | 不含生产逻辑；`/mod` 后台仅运维 |
| 契约 | ContentPack | 两侧唯一允许交换的数据结构 | 禁止绕过契约直读对方内部数据 |

一句话：**本仓是哑的**。选题/草稿/门禁/发布状态机全部活在 ovo_system 的「内容生产」页（`topic → draft → review → approved → published → feedback → archived`，每次迁移留审计）。

## 2. 契约：ContentPack

跨层唯一数据结构（schema v1，变更必须 bump version）：`id / slug / title / summary? / bodyMarkdown / archetypeRefs[] / patternRefs[]? / demoRef?{gameId,demoId?} / assets[]? / seo{description,keywords,canonical?} / lang / status / 三个时间戳 / channelMeta?`。

规则：渠道私有需求只能进 `channelMeta`，禁止污染公共字段；适配器禁止反向读引擎内部表。

## 3. 发布通路（生产端 → 本仓）

```
ovo_system 内容生产页（渠道上下文选中 gameslog-main）
  → 质量门禁（dedup / seo-fields / structure，按 ChannelProfile.gates 配置）
  → 发布 → gameslog-mdx-adapter.publish(ContentPack, profile)
      ├─ 写 content/plays/{slug}/article.mdx + meta.json
      ├─ 素材拷入 public/plays/{slug}/
      └─ autoRelease=true 时触发 pnpm release（产物构建 + 本地实例重启）
  → 服务器侧 deploy.sh update 拉产物分支上线（见《部署与运维》）
```

渠道配置 = ChannelProfile JSON：`channelId / siteRef（站点注册表 id）/ adapterId: gameslog-mdx / repoPath / contentDir / gates / autoRelease / enabled / capabilities / locales`。**v1.7 起渠道 = 站点（唯一）**：`locales` 声明「语言 → 内容目录」物化映射（本站 { zh-CN: content/plays, en: content/plays-en }），多语言是一帖的属性（译文随发布逐语言物化，缺译文语言跳过不阻断），不再按语言拆渠道。

demo 包的到达路径：案例帖的试玩包由 ovo_system v2-studio「从 v2 项目反推导出」，物化时拷入 `public/embed/plays/{slug}/`（存放与寻址见《内容数据模型》§4）。

## 4. 站点侧配合点（只有三件事）

1. **保持 `content/*` 内容模型稳定**：`meta.json + article.mdx` 结构、PlayMeta 字段、slug 规则是契约的一部分，改动必须与 ovo_system 适配器同步（字段口径见《内容数据模型》§2）。
2. **`/mod` 后台不长生产功能**：只做运维（稿件创建/发布/删除、封面重生成、平台游戏导入）。
3. **词表同步**：`scripts/sync-taxonomy.mjs` 把 taxonomy.json 从分类协议仓同步到本仓，发布物化依赖词表一致。

## 5. 手动与兜底路径

- 人工单帖：版主后台创建/改稿（见《内容数据模型》§5）——等价于一次手工 publish。
- **站点事件回写（v1.3 站点对接契约）**：版主的创建/修改/发布/下架/删除会自动推事件到 ovo_system 编排端（`src/lib/site-events.ts`），编排端草稿状态随之同步；契约全文见 ovo_system 生产线文档 §15。
- 封面重生成：`scripts/regen-covers.ts` 或 `src/app/api/mod/regen-cover`。
- 平台游戏导入：`src/app/api/mod/import-platform-games`（从 ovo_system 游戏管理平台拉取）。
- 发布验证：上线后跑 `pnpm test:smoke`（68 页全绿，见《质量保障》）。
