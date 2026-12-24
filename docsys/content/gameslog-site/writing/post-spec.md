---
status: 编写中
owner: zhanghongqin
version: v0.1
updated: 2026-11-01
---
# 参考 · 案例帖编写规范

> 本文是案例帖（`/play/{slug}`）的字段与写作口径的唯一真相源。站点所有者在 ovo_system 内容生产线的草稿审核台按本规范改稿；母型支柱页规范另文。

## 1. 定位

案例帖是双层内容模型的实例层：每篇拿一个具体游戏开刀——用哪些母型、怎么组合、参数怎么调——附可试玩 Demo，并链接回母型支柱页为其输送内链权重。文章价值 = 可验证的机制拆解 + 可上手的 demo。

## 2. 文件与字段口径

每篇案例帖 = `content/plays/{slug}/`（英文版 `content/plays-en/{slug}/`，语言回退链 ja → en → zh，回退标「暂未翻译」）。核心字段以 `src/lib/content/plays.ts` 的 `PlayMeta` 类型为权威（逐字段口径见《内容数据模型》篇 §2.2），写作侧关注：

| 字段 | 写作口径 |
|---|---|
| slug / title / subtitle | slug 小写连字符全局唯一；标题 ≤60 字符；subtitle 一句话点明拆解角度 |
| cover / coverWide | `{src, alt}` 对象；封面资产在 `public/plays/{slug}/`（webp 为主，生成管线产出），缺失时读取层探测扩展名并兜底占位图 |
| tags | **zh 显示名**，从 14 母型 + 8 特征 + 运营标记（推荐/热门）封闭词表选取；旧标签由 LEGACY_TAG_MAP 显示层映射，不改原数据 |
| difficulty | 入门 / 进阶 / 硬核 三档（英文内容可用 Beginner/Advanced/Hardcore） |
| techStack / corePoints | 真实值；3-5 条机制要点，逐条对应 breakdown 小节 |
| archetype / archetypeSecondary | 显式母型键（如 match-clear），详情页回链优先于 tag 推断；组合玩法可声明第二母型 |
| pattern | 核心玩法原型键（如 spatial） |
| stats | `{views, likes}` 计数（统计通道写入）；**不是**玩法数值——玩法数值写进 breakdown 要点 |
| breakdown / codeSnippets | 拆解小节 `{title, bullets[]}`；片段 `{title, language, code}` 须来自真实实现 |
| demo | `{iframeSrc, note}`：自包含静态包地址（`/embed/plays/{slug}/index.html`，禁 localhost）+ 试玩引导；空对象 = 无 demo |
| published | 布尔；false 为草稿不进列表与 sitemap，下架用它不删目录 |

## 3. 正文结构（推荐五段）

1. **导语**：游戏一句话 + 本篇拆解角度 + demo 入口预告（demo 前必须有引导句）。
2. **玩法拆解**：核心循环是什么（状态/规则/数据三视图说清楚）；玩家每一步在决策什么。
3. **关键设计点**：3-5 个机制点逐个展开（对应 corePoints），每个点给「为什么这样设计」而不只「是什么」。
4. **数据与模块**：关键数值与实现结构（模块清单/数据键），供读者复刻参考。
5. **demo 引导与延伸阅读**：demo 后必须有总结句；链接回本帖声明的母型支柱页（权重回路）。

## 4. 风格硬约束（与站点手绘契约一致）

- 标题/小节标题语义对应 Kalam 字体风格；正文 Inter；正文撰写时按纯 Markdown 语义写，渲染层负责字体。
- 正文禁止装饰性位图；正文示意图一律手绘风 SVG（走 sketch-svg 管线）。封面不在此列：封面是管线产出的 webp 缩略图（落 `public/plays/{slug}/`），属资产非正文装饰。
- 色彩只引用设计令牌（纸张底/墨色/四色高亮），正文写作不涉及，但配图描述不得指定具体色值。
- 站点已废弃 Dark Mode，写作不考虑深色适配。

## 5. 质量线（发布前必须全过）

1. **事实可验证**：机制描述与 demo 实际行为一致（交付验证/e2e 为准）。
2. **demo 可玩**：iframe 自包含、非本机地址、移动端可点。
3. **字段完整**：§2 全字段无占位符（禁 `{{ }}` 残留）。
4. **回链成立**：声明的母型/特征在 taxonomy 有定义且支柱页存在。
5. **门禁通过**：内容生产线质量门禁（查重/结构/SEO/i18n）全绿。

## 6. 常见反例

- 只写「是什么」不写「为什么」——设计点段落必须给设计理由。
- demo 前后无引导句——读者不知道可以玩、玩完该看什么。
- 数值与 demo 不符——stats 必须与可玩产物一致。
- 装饰位图混入——封面/分隔线必须是 SVG 管线产物。
