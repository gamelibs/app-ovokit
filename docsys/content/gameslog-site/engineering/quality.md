---
status: 编写中
owner: zhanghongqin
version: v0.1
updated: 2026-11-02
---
# 质量保障 · typecheck / lint / smoke test / 统计与限流

> 本文汇总站点的四层质量防线与运行期防护机制。所有改动发布前必须通过 §1 三道命令 + smoke 全绿。

## 1. 静态与端到端三道防线

| 命令 | 检查内容 | 通过标准 |
|---|---|---|
| `pnpm typecheck` | `tsc --noEmit` 全仓类型 | 0 error |
| `pnpm lint` | ESLint 9（含风格契约规则：禁颜色字面量、禁手写 border） | 0 error（warning 需人工确认） |
| `pnpm test:smoke` | 全站 68 页面真实浏览器冒烟 | 全部通过 |

smoke test 机制（`scripts/smoke-test.ts`，puppeteer-core 驱系统 Chrome）：

- 自动拉起 web（13100）+ algo（14100）两服务，或 `SMOKE_BASE_URL=... pnpm test:smoke --reuse` 复用已运行实例；
- 每页断言四件事：HTTP 200、无未捕获异常（pageerror）、console 无 hydration 错误（React #418/#423/#425 等 banned 模式，dev 热更新 WS 断开在 allowlist）、`<main>`/`<h1>` 关键结构存在；
- 定位真实回归有效：2026-06 曾一次性抓出全屏按钮、Cookie 横幅、搜索框、GA 加载等 hydration mismatch 并全部修复。

## 2. 风格契约的机检层

ESLint 配置内嵌手绘契约的两条硬规则（详见《手绘风格契约》§5）：`no-restricted-syntax` 拦截十六进制颜色字面量；`no-restricted-properties` 拦截 `style.border`。风格漂移在 CI 前就被拦下，不依赖人眼审。

## 3. 运行期防护

### 3.1 API 限流

`src/lib/rate-limit.ts`：基于 IP 的内存令牌桶（`{limit, windowMs}` 配置），写路径（view/like、联系表单、mod 操作）统一过闸。单实例实现，多实例时换 Redis 版（预留口）。

### 3.2 版主鉴权

`/mod` 全部 API 走 HMAC-SHA256 签名 Cookie（`src/lib/mod/auth.ts`，`MOD_COOKIE`），**禁止伪造 cookie**——服务端校验签名而非比对明文；`isModeratorCookieValue` 是唯一的鉴权入口，新增 mod 路由必须接入。

### 3.3 统计一致性

- view/like 以 Upstash Redis 为准，文件系统 fallback（`data/plays-views.json`）；`src/lib/content/views.ts` 把计数回填进帖子 stats。
- 自研访问统计（ovo-track）：`/api/ovo-track/collect` 边缘采集入 `data/ovo-analytics.sqlite`（运行时生成，已入 .gitignore），`/pull` 按水位供中心库拉取。与 CF 请求口径、GA cookie 口径并列第三口径，互不替代。

### 3.4 Hydration 安全约定

客户端 API（localStorage、matchMedia、字体加载等）一律 hydration 安全初始化，禁止首次渲染即访问浏览器对象——这是 §1 smoke 的 banned console 模式存在的根本原因，新增组件时先想 SSR。

## 4. 发布门禁顺序（不可跳步）

```
pnpm typecheck → pnpm lint → pnpm test:smoke → pnpm release（构建+产物分支）
→ 服务器 deploy.sh deploy（check 失败即中止）→ CF 清缓存 → 生产域名复跑 smoke --reuse
```

任一步红灯即停，禁止「先上线后补」。
