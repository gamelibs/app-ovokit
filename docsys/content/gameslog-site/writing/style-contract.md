---
status: 编写中
owner: zhanghongqin
version: v0.1
updated: 2026-11-02
---
# 手绘风格契约（设计令牌与禁项）

> 本文是站点视觉的唯一技术契约。核心思想：**手绘风格的稳定性不依赖审美，依赖不可绕过的代码约束**。权威原文 `doc/手绘风格契约.md`，两处不一致时以原文为准。

## 1. 五条强制通道

任何 UI 产出必须走这五条通道，偏离即违规：

1. **颜色** → 只能从 CSS 变量 / Tailwind 令牌类取值，禁止写死色值（ESLint 拦截字面量）
2. **边框** → 统一用 `<SketchBorder>`（roughjs 手绘描边），禁止手写 `border`
3. **卡片** → 统一用 `<SketchCard>`（微旋转 ±1° + 手绘边框）
4. **图标** → 统一用 `<SketchIcon>`（Lucide，strokeWidth=2，禁彩色/3D/拟物）
5. **字体** → Tailwind 锁定类，禁止组件内 `font-family`

## 2. 设计令牌（globals.css 唯一真源）

| 令牌 | 值 | 用途 |
|---|---|---|
| `--paper-bg` / `--paper-bg-warm` | `#faf7ef` / `#f5f1e6` | 纸张背景（全站固定，无 Dark Mode） |
| `--ink` / `--ink-light` / `--ink-muted` | `#202020` / `#555` / `#888` | 墨色三阶 |
| `--highlight-{yellow,blue,red,green,orange}` | `#ffda6a` `#7dcfff` `#ff8b8b` `#7dd87d` `#ffb366` | 马克笔强调五色 |
| `--sketch-roughness/bowing/stroke-width` | `2 / 1 / 2` | RoughJS 手绘参数 |
| `--sketch-radius` / 卡片旋转 / 阴影 | `12px` / `±1deg` / `2px 3px 0 rgba(32,32,32,.15)` | 组件参数 |

Tailwind 侧对应令牌类：`bg-paper`、`text-ink`、`highlight.*`、`font-kalam`、`font-sans`、`rounded-sketch`、`shadow-sketch`。

## 3. 字体契约

`src/lib/fonts.ts` 经 `next/font/google` 加载（自托管，无 CDN 依赖）：标题/卡片标题 = Kalam（400/700），正文/代码 = Inter。使用只许 `font-kalam` / `font-sans` / `font-mono` 类。

## 4. SVG 素材契约

- AI/人工生成的 SVG 入库前必须：纯 SVG 无外部引用、viewBox 明确、`stroke-linecap/join="round"`、无内联 style、SVGO 压缩。
- 目录约定：`public/svg/{icons,illustrations,flows,covers}/`。
- 程序化产线：`src/lib/sketch-svg/generator.ts`（说明图/封面底图），`scripts/generate-play-covers.ts`、`generate-entity-assets.ts`。
- **注意**：帖子封面（`public/plays/{slug}/cover.webp`）是管线产出的缩略图资产，不属正文装饰素材，不受「正文禁位图」条款约束；正文内的示意图/图标/分隔线必须 SVG。

## 5. 禁项清单

- 写死颜色字面量（ESLint `no-restricted-syntax` 报错）
- 手写 `border` / `box-shadow`（用 SketchBorder / shadow-sketch 令牌）
- 3D transform、超 ±1° 的卡片旋转、彩色图标
- Dark Mode（已废弃决策，全站固定纸张底）
- 正文装饰性 PNG/JPG

## 6. 页面改造验收清单

改完任何页面，逐条过：背景是 `bg-paper`；标题 Kalam / 正文 Inter；卡片全部 SketchCard 且微旋转；按钮全部 SketchButton；图标全部 strokeWidth=2；无颜色/边框/阴影字面量；正文无装饰位图；移动端触摸正常（RoughJS SVG 不干扰 touch-action）。

## 7. 已决策项（不可轻动）

1. **废弃 Dark Mode**——手绘风深色下难以协调。
2. **卡片旋转伪随机但稳定**——基于 slug hash，同页永同角，避免刷新抖动。
3. **RoughJS 全量使用**——当前规模性能可接受；成瓶颈时再评估预渲染降级。
