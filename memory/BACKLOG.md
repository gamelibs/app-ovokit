# OVOFORGE 任务看板

> 本文件记录当前阶段任务状态。每次会话开始前/结束后更新。
> 当前阶段目标见 `memory/GOALS.md`。
> 机器可读元数据：任务标题后的 `<!-- task:id=... priority:P0|P1|P2 category:... -->` 供 `scripts/agent-task-runner.ts` 解析。

---

---

## In Progress

- [ ] **OVO 站点访问统计（P2 泳道 · gameslog 采集端，已落地待联调/上线）** <!-- task:id=ovo-analytics-001 priority:P1 category:analytics -->
  - 契约：ovo_system `docs/task-board/lanes/p2-site-analytics.md`（唯一真相源，改动须 bump）
  - 文件：`src/lib/ovo-analytics/{config,store}.mjs`、`src/app/api/ovo-track/{collect,pull}/route.ts`、`public/ovo-track.js`、`src/app/[locale]/layout.tsx`、`src/app/(embed)/layout.tsx`、`.gitignore`
  - 状态（2026-10-12）：采集端全量实现并 dev 验证通过（校验/UA 过滤/限流/ip_hash、pull 鉴权、SDK 同源托管、双 root layout 注入、sqlite 直查断言、测试行已清）。详见 `memory/daily/2026-10-12.md`
  - P2 进展（2026-10-12 追加）：SDK v1.1 已同步（`data-ovo-game-slug` 固定 slug 属性）；plays 页 `game_start` 埋点已落地并 Playwright 真实链路验证通过——`src/lib/ovo-analytics/game-start.ts`（`reportGameStart` 导出 + `useGameStartOnDemoReady` 消息监听）、`DemoEmbed` 增可选 `gameSlug` prop（详情页 3 处传入 slug）；详情页无显式开始按钮，接线点 = demo iframe `previewReady`（v2 静态包实际协议，等同契约 `demo:ready` 口径）+ iframe load 后同源轮询 `__OVO_EVENTS/__OVO_DATA` 兜底（SSR hydration 竞态）；sessionStorage `ovo_gs_<slug>` 会话去重已验证（二次加载不产生第二条）
  - 下一步：① ovo_system 侧中心汇聚 sync + 看板联调（拉 `http://127.0.0.1:19600/api/ovo-track/pull`，key `dev-local-gameslog`）；② 生产 release 部署（standalone 下 `data/ovo-analytics.sqlite` 落 cwd，需确认服务器 data 卷持久化）；③ ovo_system 侧静态导出包注入（`buildV2PreviewHtml` 增 `options.tracker` 用 `data-ovo-game-slug`，照 `options.ads` 模式）+ 转化率看板

- [ ] **多语言 M2：遗留 UI 串与内容英文化** <!-- task:id=i18n-m2-001 priority:P1 category:i18n -->
  - 背景：M1（2026-09-16）已完成——next-intl v4、`[locale]` 段（zh-CN 无前缀 / en `/en`）、`localeDetection:false`、多 root layout（`[locale]/layout.tsx` + `(embed)/layout.tsx`）、plays.ts locale 读取 + untranslated 回退、导航/页脚/首页/文章页 UI 串入 messages、语言切换器、hreflang + sitemap 双语。详见 `memory/daily/2026-09-16.md`
  - 遗留清单：
    - 母型/原型/特征页正文 spec 数据中文（`content/archetypes|patterns|features` 无 -en 目录，需内容层翻译 + spec 读取 locale 化）
    - ArchetypePage/PatternPage/FeaturePage 固定文案（系统拆解/常见组合/高级设计等 section 标题）未抽取
    - 分类 Tab 标签（消除/合成等分类数据）与 `POPULAR_SEARCH_TERMS` 中文；en 难度浏览组筛选无效（difficulty 分类值中文）
    - about/privacy/terms/contact 正文中文；这些静态页 hreflang 暂用根默认（指向 /），应补页面级 alternates
    - mod 后台、DevToolsPanel 不翻译（内部工具）
  - ja/ko 接入：`src/i18n/routing.ts` locales 追加 + `messages/{ja,ko}.json` + plays.ts `ContentLocale` 与目录映射（如需新内容目录）
  - ko 进展（2026-10-04）：`messages/ko.json` + 30 支柱 meta（`*-ko` 目录）已完成并全量机检通过；运行时接线（routing/plays/spec）待 ja/es/pt 并行流 src 改动定稿后追加，详见 `memory/daily/2026-10-04.md`

- [ ] **移动端玩法详情页结构优化** <!-- task:id=mobile-detail-001 priority:P1 category:ux -->
  - 文件：`src/app/(site)/play/[slug]/page.tsx`
  - 目标：移动端首屏（标题卡）之后直接展示 Demo，移除移动端封面图片占位；PC 端保持「玩法拆解 → 关键代码 → Demo」顺序
  - 状态：已改待用户确认后提交部署

- [ ] **手绘边框减淡调优** <!-- task:id=ui-border-001 priority:P1 category:ux -->
  - 文件：`src/components/sketch/SketchBorder.tsx`、`src/components/sketch/SketchCard.tsx`、`src/app/globals.css`
  - 目标：降低卡片/分隔线边框存在感，避免抢夺内容焦点；顶部导航、底部、主按钮保持重色锚点
  - 状态：已改待用户确认后提交部署

- [ ] **存量 lint errors 治理（16 个，均为本轮之前引入）** <!-- task:id=lint-debt-001 priority:P2 category:engineering -->
  - 文件：`scripts/regen-covers.ts`、`api/mod/regen-cover/route.ts`、`components/mod/GameAnalyzer.tsx` 等
  - 目标：清零 react-hooks/rules-of-hooks 与 no-explicit-any 存量错误，恢复 STATUS 声称的 0 errors 基线
  - 状态：2026-09-07 发现，未立项

- [ ] **「回合博弈」等缺失 tag 补入 site-tags 映射（ovo_system 侧）** <!-- task:id=tag-map-001 priority:P2 category:content -->
  - 文件：ovo_system `taxonomy/mappings/site-tags.v1.json`（协议方），站点 `src/lib/archetypes/tag-map.ts` 跟随同步
  - 目标：补「回合博弈」（=turn-duel 母型名）等条目，让 tic-tac-toe-showdown 等文章获得回链；可考虑「合成且 pattern=merge 则 merge-unit」的主循环规则
  - 状态：2026-09-07 部分完成——协议方已 bump v1.0.1 补「回合博弈」条目，站点 tag-map.ts 已同步（main a9a5fa7 / deploy 1526247），tic-tac-toe-showdown 回链已验证；「合成主循环规则」仍待协议方决策，条目保留

- [ ] **存量内容批次修复（审查驱动）** <!-- task:id=audit-fix-001 priority:P1 category:content -->
  - 文件：`scripts/fix-batch-1-text.ts`（批次 1）、`content/plays/*/meta.json` + `article.mdx`
  - 目标：按批次清零存量审查问题——① subtitle/正文回刷 ② 母型归属治理 ③ demo 资源修复 ④ 空集群选题反哺 ⑤ 英文回刷
  - 状态：2026-09-09 批 1 上半场（subtitle ×30）+ 批 1（母型归属 ×9）+ 批 2（指南三章节 ×32，fix-batch-2-guide-sections.ts）+ **批 5 英文回刷 32/32（fix-batch-5-translate-en.ts，omlx 9B；meta JSON + 第 3 次纯文本分节兜底；tic-tac-toe-3d 旧样本已覆盖备份）均完成**，en-coverage 清零，复审 257→**255**（D 层 240：experience/mechanics×32、implementation×31、code×30、loop/data-model/primitives×30、demo×24；A/C 余：demo-404×6、demo-localhost×2、pillar-empty×5、cover×2、body×1（roguelike-horde 791 字））。备份 memory/audit-fix-backups/2026-09-09/。**英文路由里程碑已于 2026-09-16 完成（多语言 M1，见 i18n-m2-001 与 daily/2026-09-16）**；下一步（二选一）：批 3（玩法循环+玩家经历，需 demo 对照，9B 风险高）/ 批 4（数据模型+关键实现+代码块；meta.codeSnippets 已有代码可确定性搬运，不必等 20B）；09-10 新增 3 条机检（title-jargon/en-meta-cjk/en-description-length），基线 320，tic-tac-toe-3d 精修试点（双语标题/摘要纠错/封面/管线草稿同步）后 **314**。2026-09-22 已完成首个高密度母型与案例链路试点：`match-clear` 补齐可实现结算顺序、死局规则、验收指标与 5 项实验；三篇案例显式归属，Match-3 正文补齐结算契约与验证指标；JSON 解析及 `pnpm -s typecheck` 通过。

## Todo

### 文档建设（docsys）

- [ ] **gameslog-site 手册逐篇查验定稿** <!-- task:id=docsys-001 priority:P1 category:docs -->
  - 位置：`docsys/content/gameslog-site/`（项目手册 5 组 9 篇）
  - 状态：**9/9 篇全部编写中**（2026-11-02 全部落地，共 8003 字）；docsys-001 写作阶段完成
  - 待办：站点所有者逐篇查验 → 把通过的篇目 front-matter 状态改为「完成」；查验中发现的字段/事实偏差按实仓修正
  - 验收：全部篇目「完成」，`node docsys/framework/render.mjs` 构建 9/9

### 阻塞项（P0 必须）

- [x] **生产服务器 Docker 部署** <!-- task:id=deploy-001 priority:P0 category:engineering -->
  - 文件：`doc/docker-deployment.md`、`Dockerfile`、`docker-compose.yml`
  - 目标：在目标服务器上通过 Docker Compose 拉起 `ovoforge-web` 与 `ovoforge-algo` 容器，宿主 Nginx 反向代理到 127.0.0.1:13100
  - 验收：✅ `curl https://ovoforge.com/` 返回 200；`curl http://127.0.0.1:14100/health` 返回 OK

### 内容补齐

- [x] **补齐 12 个母型说明图** <!-- task:id=images-001 priority:P0 category:content -->
  - 验收：✅ 已生成 48 张 SVG 到 `public/archetypes/<key>/`
- [x] **补齐 5 种核心玩法说明图** <!-- task:id=images-002 priority:P0 category:content -->
  - 验收：✅ 已生成 20 张 SVG 到 `public/patterns/<key>/`（含已有 loop.svg）
- [x] **补齐 9 个玩法特征说明图** <!-- task:id=images-003 priority:P0 category:content -->
  - 验收：✅ 已生成 36 张 SVG 到 `public/features/<key>/`

  - 文件：`src/app/(site)/archetypes/[key]/page.tsx`、`src/app/(site)/patterns/[key]/page.tsx`、`src/app/(site)/features/[key]/page.tsx` 及相关 Tab/收藏/后台链接
  - 目标：把重定向改为独立 SSG 详情页，释放 SEO 价值
  - 验收：✅ `/archetypes/[key]`、`/patterns/[key]`、`/features/[key]` 直接返回 200，有独立 metadata

### 工程化与体验优化


  - 文件：`src/components/plays/PlayCard.tsx`、`src/components/home/HotPlaysSection.tsx`、`src/components/home/PlayListItem.tsx`、`src/components/plays/RelatedPlays.tsx`、`src/app/(site)/play/[slug]/page.tsx`
  - 目标：替换原生 img 为 next/image，提升 LCP/CLS
  - 验收：✅ `pnpm lint` 0 errors；核心路径 no-img-element warnings 清除
- [x] **处理外部 CDN 字体依赖** <!-- task:id=perf-002 priority:P1 category:engineering -->
  - 文件：`src/app/layout.tsx`、`src/app/globals.css`
  - 目标：评估并移除或内联 `lxgw-wenkai-webfont` jsDelivr 链接
  - 验收：✅ 已移除 jsDelivr CDN 链接和未使用的 `--font-wenkai` 变量
- [x] **实现自动优化推进任务模式工作流** <!-- task:id=workflow-001 priority:P0 category:engineering -->
  - 文件：`scripts/agent-task-runner.ts`、`package.json`、`doc/agent-task-runner.md`
  - 目标：Agent 启动时可运行 `pnpm agent:next` 获取下一任务 prompt
  - 验收：✅ `pnpm agent:dry` 能正确输出最高优先级任务；`pnpm agent:next` 将其标记为 In Progress 并输出 prompt

### 后续（P1/P2）

- [ ] **H5 试玩 Demo 体系重构** <!-- task:id=demo-h5-001 priority:P1 category:product -->
  - 文件：`doc/h5-demo-development-guide.md`、外部 Demo 仓库
  - 目标：将 12 母型 + 5 核心原型 Demo 改为外部 H5 实现，按 demoId 映射加载；玩法帖子逐步接入专用 H5 Demo
  - 状态：规范已输出，待外部工具创作实现

- [ ] **站点内容生产线落地（ovo_system 生产端）** <!-- task:id=content-pipeline-001 priority:P1 category:product -->
  - 文件：设计见 `doc/站点内容生产线说明.md`（权威版：ovo_system `docs/site-content-production-line.md`）
  - 目标：按 M0→M3 实施内容生产管线；站点侧仅需保持 `content/*` 契约稳定，待 ovo_system M0 手工通路联调
  - 状态：M0/M1/M2 + ContentPack v1.1（多语言/显式母型/translator/i18n 门禁）已落地；2026-09-07 全链路首跑通（Quantum Grid 双语文章 + 嵌入可玩 demo，本地验证）。**v2 项目静态 demo 导出已落地（2026-09-11，含管线「Demo 反推导出」入口，tic-tac-toe-3d 双次导出验证）**；M3 多站点、plays-en 前端英文路由待启动

- [ ] **版主发帖表单：选择原型后自动生成 breakdown / code 骨架** <!-- task:id=future-001 priority:P2 category:future -->
- [ ] **AI 分析工具识别并输出 `pattern` 字段** <!-- task:id=future-002 priority:P2 category:future -->

  - 文件：`src/app/(site)/api/contact/route.ts`、`.env.example`、`doc/邮件功能说明.md`
  - 目标：保存留言后异步发送 Webhook 到 Slack/Discord/飞书/企业微信等
  - 验收：✅ 配置 CONTACT_WEBHOOK_URL 后可收到实时通知，未配置时不影响提交
- [ ] **文档持续维护** <!-- task:id=doc-001 priority:P2 category:future -->
  - 目标：每次重大功能变更后同步更新 `doc/` 与 `memory/`

- [ ] **SketchButton 全局触控尺寸治理** <!-- task:id=a11y-touch-001 priority:P1 category:ux -->
  - 文件：`src/components/sketch/SketchButton.tsx`
  - 目标：SketchButton 默认高度约 41px（内层 `py-2 text-sm`），严格 44px 触控口径下全站按钮均偏小；2026-09-03 已在 CookieConsent 用 className 局部补足（min-h-11），全局治理需调整 SketchButton 内层 padding 并回归视觉
  - 状态：待立项，需逐页视觉回归

---

## Done

- [x] **首页 UX 重设计：默认落地「发现」界面 + 浏览视图筛选降噪** <!-- task:id=home-discover-001 priority:P1 category:ux -->
  - 文件：`src/components/home/DiscoverLanding.tsx`（新增）、`src/app/[locale]/(site)/page.tsx`、`src/components/site/navItems.ts`、`src/components/plays/ComplexityFilterBar.tsx`、`src/components/plays/ComplexityLegendToggle.tsx`、`src/components/plays/CategoryTabs.tsx`、`messages/{zh-CN,en}.json`
  - 目标：① 默认落地变真正的「发现」界面（Hero 说清站点是什么 + 内容域入口 + 可玩精选 + 新手必读 + 最新发布）；② 浏览视图 tier 筛选降级为次级小控件、标签行降噪
  - 验收：✅ typecheck 0 错；改动文件 lint 0 error；Playwright 42/42 + console 零错误（双语结构/真实数量/tier 筛选功能/移动视口）；截图 ovo_system/tmp/discover-*.png（2026-10-03，详见 `memory/daily/2026-10-03.md`）

- [x] **基础内容夯实：8 母型 canvas demo + 8 案例文章 + localhost 清零** <!-- task:id=foundation-hardening-001 priority:P0 category:content -->
  - 文件：`public/demos/atomic/{puzzle,placement,physics,choice-strategy,combat,progression,simulation,shoot-aim}/index.html`（新增）、`public/embed/plays/{6 样本 slug + tic-tac-toe-showdown}/`、`content/plays{,-en}/{8 个新 slug}/`、`public/plays/{8 个新 slug}/`
  - 目标：S1 收尾（8 个文本仪表盘 → 真 canvas）+ 6 个 e2e 样本上站 + 2 个缺位母型案例 + 部署通道定案
  - 验收：✅ 14/14 母型原子 demo、6/6 循环回归；8 篇新案例 zh/en 全 200、sitemap 全收录、demo iframe 真实可玩零 console error；content/ localhost grep 清零（2026-09-30，详见 `memory/daily/2026-09-30.md`）

- [x] **支柱内容分类重构 + 内容修复批次（对齐 taxonomy）** <!-- task:id=pillar-restructure-001 priority:P0 category:taxonomy -->
  - 2026-09-20 完成，详见 `memory/daily/2026-09-20.md`。features 8 词 / implementation-traits 新分区 / placement 修复 / 14 母型 features[] 收敛 / concept 扩写 / 301 重定向 + sitemap / 版主编辑镜像。验证 Playwright 36 项 PASS。未提交 git。

- [x] **Quantum Grid 3D demo 全链路（创作中心工作流 → 站点内嵌可玩）** <!-- task:id=quantum-grid-3d-001 priority:P1 category:product -->
  - 文件：本站 `public/embed/plays/tic-tac-toe-3d-rotation-juice/`（覆盖为 3D 版）；ovo_system 侧 `modules/core/board-3d/`、`v2-preview-html.ts`、`game-definition-adapter.ts`、`core/board-ai`、项目 cp_1789130311150、e2e `tests/e2e/test-quantum-grid-3d-loop.mjs`
  - 目标：用文章正式游戏源（astrocade 3d-rotating-tic-tac-toe）经系统工作流重建 3D demo 替换 2D 替身，并补齐 v2 的 3D 能力
  - 验收：✅ 主循环 e2e 全过（menu→gameplay→raycast 点击+AI 应手→result→restart→backToMenu，零 console 错误）；:19600 生产实例文章页 iframe 内真实点击可玩验证通过；草稿 channelMeta.source 溯源字段补齐；**待提交**（2026-09-11，详见 `memory/daily/2026-09-11.md`）

- [x] **cluster→pillar 回链落地 + 母型补齐 14/14（merge-unit / turn-duel）** <!-- task:id=archetype-backlink-001 priority:P1 category:content -->
  - 文件：`src/lib/archetypes/tag-map.ts`（新增）、`src/app/(site)/play/[slug]/page.tsx`、`src/lib/archetypes/archetypes.ts`、`content/archetypes/{merge-unit,turn-duel}/meta.json`、`public/archetypes/{merge-unit,turn-duel}/*.webp`
  - 目标：site-tags.v1.json 收编为站点单一映射模块；play 详情页渲染「玩法行为」回链区块；按 taxonomy 补齐 2 个缺失母型 pillar 页
  - 验收：✅ typecheck 通过；build 通过；smoke 68/69（/demo/blocks 404 为存量，生产实例同样 404）；lint 16 errors 全为存量（见 lint-debt-001）；/archetypes/merge-unit、/archetypes/turn-duel 200；sitemap 含 14 母型；match-3 文章 HTML 含 /archetypes/match-clear 回链（2026-09-07，详见 `memory/daily/2026-09-07.md`）

- [x] **ovoforge → gameslog 命名空间迁移 + deploy.sh 防呆加固** <!-- task:id=deploy-rename-001 priority:P0 category:engineering -->
  - 文件：`deploy/deploy.sh`、`deploy/ecosystem.config.js`、`ecosystem.web.config.js`、`ecosystem.algo.config.js`、`docker-compose.yml`、`package.json`、`README.md` + src/ 12 个存储键文件（localStorage/cookie/Redis 前缀/CSS 变量/自定义事件）
  - 目标：消除服务器 PM2 同名进程冲突（残留 ovoforge-web 被误 reload 的事故）；内部存储键统一 gameslog 命名
  - 验收：✅ typecheck 通过；防呆 helper 本地 5 用例验证；产物独立验证三项 200 且 HTML 零 ovoforge；main(baf2093) 与 deploy/gameslog.top(ac8686f) 已推送并核实两端一致（2026-09-06，详见 `memory/daily/2026-09-06.md`）

- [x] **产物平台无关化：禁用图片优化 + 剔除 sharp + 推送** <!-- task:id=deploy-platform-001 priority:P0 category:engineering -->
  - 文件：`next.config.ts`（+`images.unoptimized`）、`scripts/release.sh`（+sharp 剔除步骤）
  - 目标：产物不含 darwin-arm64 原生二进制，Ubuntu 服务器直接可跑；HTML 不再依赖 `/_next/image`
  - 验收：✅ node_modules 72M→38M、产物 70M、零 .node 文件；裸 node 验证全 200 且 HTML 零 `/_next/image`；main(6225164) 与 deploy/gameslog.top(efe1327) 已推送并核实两端一致（2026-09-06，详见 `memory/daily/2026-09-06.md`）

- [x] **产物型部署分支：release.sh + deploy/gameslog.top orphan 产物分支** <!-- task:id=deploy-branch-001 priority:P0 category:engineering -->
  - 文件：`scripts/release.sh`（新增）、`deploy/{deploy.sh,ecosystem.config.js,.env.example}`（新增，产物携带）、`next.config.ts`（+`output: 'standalone'`）、`package.json`（`deploy`→`release`）、删除源码模式 `scripts/deploy.sh`
  - 目标：main 存源码，deploy/gameslog.top 存纯 standalone 产物（orphan 历史）；Mac `pnpm release` 发布产物提交，服务器 `bash deploy.sh deploy` 免构建更新
  - 验收：✅ 首次 release 成功（产物 104MB，orphan 提交 6c53f5e）；产物独立运行验证全 200（2026-09-05，详见 `memory/daily/2026-09-05.md`）；未 push（待用户决定）

- [x] **上线审查 3 个 failed 节点修复（SEO / 首屏体积 / 移动端触控）** <!-- task:id=launch-review-fix-001 priority:P0 category:engineering -->
  - 文件：`src/app/layout.tsx`、`src/app/(site)/page.tsx`、`src/components/site/TopNav.tsx`、`src/components/cookie/CookieConsent.tsx`、`.env.local`
  - 目标：d-seo-full（description 50~160 字 + keywords + canonical）、e-load-time（传输 <3MB，切生产构建模式）、e-mobile-viewport（触控目标 ≥44px）
  - 验收：✅ ovo_system 审查重跑总分 81→88，3 节点全部 passed（2026-09-03，详见 `memory/daily/2026-09-03.md`）

- [x] **清理全站用户可见的内部占位/提示文案** <!-- task:id=cleanup-internal-hints-001 priority:P0 category:content -->
  - 文件：`content/plays/*/meta.json`、`src/app/(site)/play/[slug]/page.tsx`、`src/components/demos/PlayMiniDemo.tsx`、`src/components/mod/NewPlayForm.tsx`、`src/lib/content/plays.ts`
  - 目标：删除玩法详情页 Demo 区"建议 Demo"、"MVP 占位"、文章区"不支持自定义组件"、技术栈 `(占位)`、`PlayMiniDemo` 开发者提示等用户不应看到的内部文案；同时把 `NewPlayForm` 默认占位文本置空，避免新内容继续污染
  - 验收：✅ `pnpm typecheck` 通过；`pnpm lint` 0 errors / 30 warnings；`pnpm test:smoke` 68/68 通过（2026-06-23）

- [x] **关键路径 `<img>` 迁移到 `next/image`** <!-- task:id=perf-001 priority:P1 category:engineering -->
  - 文件：`src/components/plays/PlayCard.tsx`、`src/components/home/HotPlaysSection.tsx`、`src/components/home/PlayListItem.tsx`、`src/components/plays/RelatedPlays.tsx`、`src/app/(site)/play/[slug]/page.tsx`
  - 目标：替换原生 img 为 next/image，提升 LCP/CLS
  - 验收：✅ `pnpm lint` 0 errors；核心路径 no-img-element warnings 清除（2026-06-21）
- [x] **联系表单 Webhook 实时通知** <!-- task:id=future-003 priority:P1 category:engineering -->
  - 文件：`src/app/(site)/api/contact/route.ts`、`.env.example`、`doc/邮件功能说明.md`
  - 目标：保存留言后异步发送 Webhook 到 Slack/Discord/飞书/企业微信等
  - 验收：✅ 配置 CONTACT_WEBHOOK_URL 后可收到实时通知，未配置时不影响提交（2026-06-21）
- [x] **独立详情页** <!-- task:id=detail-001 priority:P1 category:engineering -->
  - 文件：`src/app/(site)/archetypes/[key]/page.tsx`、`src/app/(site)/patterns/[key]/page.tsx`、`src/app/(site)/features/[key]/page.tsx` 及相关 Tab/收藏/后台链接
  - 目标：把重定向改为独立 SSG 详情页，释放 SEO 价值
  - 验收：✅ `/archetypes/[key]`、`/patterns/[key]`、`/features/[key]` 直接返回 200，有独立 metadata（2026-06-21）
- [x] **搜索体验第一层优化** <!-- task:id=future-004 priority:P1 category:engineering -->
  - 文件：`src/lib/content/plays.ts`、`src/lib/search/match.ts`、`src/lib/search/highlight.tsx`、`src/components/search/SearchSuggestions.tsx`、`src/components/site/TopNav.tsx`、`src/components/plays/PlayCard.tsx`、`src/app/(site)/page.tsx`
  - 目标：扩展搜索字段（title/subtitle/tags/techStack/corePoints/breakdown/codeSnippets/demo.note/article.mdx），增加热门搜索建议下拉，搜索结果高亮，无结果时推荐热门词与最新文章
  - 验收：✅ `pnpm typecheck`/`pnpm lint`/`pnpm build` 通过；搜索"三消"可命中 Match-3 文章（2026-06-21）
- [x] 建立 Agent 工作流记忆系统（`memory/`、`doc/AGENT_WORKFLOW.md`）
- [x] 手绘风格化基本完成
- [x] 30 篇玩法内容填充
- [x] 12 种母型文案填充
- [x] 三消 Demo 可玩
- [x] 12 个母型 Demo 可玩
- [x] 版主登录/发帖/编辑/发布/删除流程
- [x] AI 分析/封面/流程图/示意图工具
- [x] `pnpm typecheck` / `pnpm build` 通过
- [x] 新增 5 种核心玩法原型数据层与筛选（2026-06-14）
- [x] 5 种核心原型最小 Demo + 嵌入页面 + 详情页回退（2026-06-14）
- [x] 补齐玩法帖子封面 SVG（程序化 RoughJS 批量生成 30 个帖子的 cover/coverWide，AI 模式可选）（2026-06-21）
- [x] 上线前综合评估（正确性/稳定性/内容/交互/安全/合规/性能/运维）（2026-06-21）
- [x] 治理 lint errors（122 → 0）（2026-06-21）
- [x] 建立母型与核心原型的映射并在详情页展示（2026-06-21）
- [x] 程序化生成母型/原型/特征说明图 104 张（2026-06-21）
- [x] API 频率限制（view/like/contact/login）（2026-06-21）
- [x] 整理 Git 工作区并提交上线版本（2026-06-21）
- [x] 最终上线前验证通过（2026-06-21）
- [x] 移除外部 CDN 字体依赖（2026-06-21）
- [x] 版主鉴权安全加固（HMAC-SHA256 签名 cookie）（2026-06-21）
- [x] 修复 block-editor `commit` 提前访问运行时 bug（2026-06-21）
- [x] 统计持久化迁移到 Upstash Redis（保留文件系统 fallback）（2026-06-21）
- [x] 实现自动优化推进任务模式工作流（`scripts/agent-task-runner.ts`）（2026-06-21）
- [x] 编写生产服务器部署清单 `doc/server-deployment-checklist.md`（2026-06-21）
- [x] 实现服务器部署检查脚本 `scripts/deploy-check.sh`（2026-06-21）
- [x] 新增 PM2 web 生产配置 `ecosystem.web.config.js`（2026-06-21）
- [x] 创建 GitHub Actions 自动部署工作流 `.github/workflows/deploy.yml`（2026-06-21）
- [x] 删除无用资源 `imgs/`、默认 public SVG、`.DS_Store`（2026-06-21）
- [x] 更新 `compress-images` / `generate-play-covers` 脚本与文档，移除 `imgs/` 引用（2026-06-21）
- [x] 删除 `comfyui/` 工作流目录并更新 README / `AGENTS.md` / `doc/AGENT_CONTEXT.md`（2026-06-21）
- [x] 修复 hydration mismatch：全屏按钮、Cookie 横幅、搜索框、GA 加载等客户端 API 改为 hydration 安全初始化（2026-06-21）
- [x] 新增全站 smoke test `scripts/smoke-test.ts`，68 个页面全部通过（2026-06-21）
- [x] 整理 `doc/` 目录：归档过时文档、刷新 V1/V2/开发说明/手绘风格契约/版主工作流/AGENT 文档、新增 `doc/README.md`（2026-06-21）
- [x] 新增 Docker 部署方案：`Dockerfile`、`docker-compose.yml`、`.dockerignore`、`doc/docker-deployment.md`（2026-06-21）

---

## 归档规则

完成的任务从 **In Progress / Todo** 移到 **Done**，保留 2-4 周；超过一个月的 Done 项可删除或移入 `memory/archive/BACKLOG-YYYY-MM.md`。
