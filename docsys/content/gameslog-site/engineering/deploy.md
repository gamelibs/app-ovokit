---
status: 编写中
owner: zhanghongqin
version: v0.1
updated: 2026-11-02
---
# 部署与运维 · deploy.sh / GH Actions / Docker / PM2

> 生产目标：`gameslog.top`（Cloudflare 代理后）。权威排障文档 `doc/deploy-运行说明.md`（2026-09-17 服务器启动故障排查沉淀），本文为其手册化摘要 + 三通道架构说明。部署模式 = **产物分支部署**：`deploy/gameslog.top` 分支为纯构建产物，服务器免构建。

## 1. 运行拓扑

```
访客 ──CF──▶ 源站 Nginx ──▶ 127.0.0.1:13100  gameslog-web（Next standalone）
                              127.0.0.1:14100  gameslog-algo（Fastify demo 后端）
```

双进程双端口：web（PM2 名 `gameslog-web`）与 algo（`gameslog-algo-api`）。生产有两种承载方式：**PM2 直跑**（产物分支模式）或 **Docker Compose**（`gameslog-web` + `gameslog-algo` 两容器，宿主 Nginx 反代），两者互为实现，按服务器形态选一种。

## 2. 日常更新链路（开发机 → 服务器）

```bash
# 开发机：构建 standalone + 提交产物分支 + 推送
bash scripts/release.sh        # 等价 pnpm release；结尾打印版本号与指引
git push origin deploy/gameslog.top
git push origin main           # 可选：触发 GH Actions

# 服务器：拉取并零停机上线
cd /var/www/gameslog
bash deploy.sh deploy          # update(pull --ff-only) → check(环境) → start(reload+健康验证)
```

`check` 失败即中止，不带病上线；`start` 已运行则 `pm2 reload`（零停机）+ 30 秒健康验证。

## 3. deploy.sh 子命令速查

`deploy`（全流程）/ `update`（只拉取）/ `check`（只检查）/ `start`（pm2 start|reload + 健康验证）/ `stop` / `restart` / `status`（PM2 摘要 + 端口 + 首页 HTTP）/ `version`（产物 commit + `.deploy-meta` 上次部署信息）。

**高频排障对位**（完整五类见原文）：PM2 旧进程属其它目录 → `pm2 delete gameslog-web`；端口 13100 被占 → `ss -tlnp | grep :13100` 后 kill；环境拦截 → 补 `.env.local`（`chmod 600`）；pull 分叉 → `git reset --hard origin/deploy/gameslog.top`；健康检查失败 → `pm2 logs gameslog-web --lines 50 --nostream`。

## 4. 分支防呆（血的教训）

服务器克隆**必须检出 `deploy/gameslog.top`**——否则拉到的是源码、找不到 standalone `server.js`。部署成功但页面没变：CF 控制台 **Caching → Purge Everything**（或按 URL 清 `/`、`/play/*`）。

## 5. GH Actions 自动链路（当前断点）

`.github/workflows/deploy.yml`：push `main` → SSH 到服务器 `git reset --hard origin/main` 重建容器。依赖 secrets：`DEPLOY_HOST`（**必须是源站真实 IP**，不能是 CF 域名/边缘 IP）、`DEPLOY_USER`、`DEPLOY_SSH_KEY`、`DEPLOY_PATH`、`DEPLOY_PORT`。2026-09 实测 SSH 步骤失败（疑 DEPLOY_HOST 指向 CF 地址），**修复前走第 2 节手动路径**。

## 6. Docker 通道

- `Dockerfile`：多阶段（deps → builder → 运行层），node:20-slim + pnpm@9；`NEXT_PUBLIC_*` 以 build ARG 注入（会打进客户端 bundle，只放非密值）。
- `docker-compose.yml`：web 绑 `127.0.0.1:13100`、algo 绑 `127.0.0.1:14100`（仅回环，外走宿主 Nginx）；`data/`、`content/`、`public/` 三卷挂载——**版主改稿与封面上传无需重建容器**；web 带 healthcheck（30s 间隔 curl 首页）。

## 7. 环境变量分层

- 构建时必须注入（非密）：`NEXT_PUBLIC_SITE_URL`（必须为 https 真实域名）、`NEXT_PUBLIC_CONTACT_EMAIL`、`NEXT_PUBLIC_GA_ID`。
- 运行时 `.env.local`（600 权限，不入 git）：`MOD_PASSWORD`（版主登录）、`UPSTASH_REDIS_*`（统计）、`GOOGLE_CLIENT_ID/SECRET/REFRESH_TOKEN`（联系表单 Gmail，可选）、`ALGO_PORT/ALGO_HOST`。

## 8. 运维清单

上线前：`pnpm typecheck && pnpm lint && pnpm test:smoke` 全绿；`pnpm deploy:check` 过服务器体检。上线后：`deploy.sh status` 看进程/端口/首页三态；`deploy.sh version` 核对产物 commit；CF 清缓存； smoke 对生产域名复跑。
