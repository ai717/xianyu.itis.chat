# xianyu.itis.chat 同步规范（SYNC-SPEC）

版本：v1（2026-11-26 首发版）
站点：AI小微产品雷达 / AI Micro-Product Radar — https://xianyu.itis.chat
副题：闲鱼虚拟商品与服务
仓库：ai717/xianyu.itis.chat（public，main 分支，GitHub Pages + 自定义域名）
本地站源：~/workspace/xianyu-site/；组包脚本：~/workspace/xianyu-site-build/

## 1. 定位与数据源

- 本站是「AI小微产品雷达」看板（Muse 空间 `xian-yu-xu-ni-shang-pin-kan-ban`，原闲鱼虚拟商品看板）的公开独立站，与看板同源同数据。
- 唯一数据源：看板 getBoard 动作的结构化导出（issues / items 全量）。
- 站点数据模型（data.json / data-en.json 全量累积）：
  - `categories`：8 个分类，**分类 key 与看板完全一致、不许改**：ai-account=AI账号与代充、ai-install=代装与部署、prompt-skill=提示词/Skill、template-pack=模板资料包、custom-design=定制设计、content-service=内容代做、course-coach=教程陪跑、coupon-rights=卡券权益。
  - `issues`：期次列表（id、label、date、itemCount、summary）。
  - `items`：条目卡，站点 id 按期次顺序全局连续重排（1..N），另保留 `boardId` 对应看板原 id；字段 title/summary/priceHint/riskLevel(low/medium/high/extreme)/riskTip/packagingTip/category/effort/prototype/videoFit/issueId/sourcePlatform/sourceUrl/sourceNote/sourceDate。
- 首发（2026-11-26）：3 期共 55 条（创刊号 32 + 2026-11-16 周更 12 + 2026-11-23 周更 11）。

## 2. 同步节奏（与 muse v3 / money 同款：直发 + 发后通知）

- 看板每周一约 10:00 增补（每期 5–15 条）后，当期新数据组包 → 本地跑门禁（见 §5）→ 直发 GitHub（单提交推送 main）→ **发后邮件通知 evergreen333@gmail.com**（主题注明期次与增量/全量数），不再等审核回执。
- 日常同步只需更新 data.json / data-en.json 并推送：仓库内 `.github/workflows/sync-on-data-push.yml` 会在 data 文件变更时自动运行 `node sync-site-seo.js` 并回提交生成的静态层（index.html、en/index.html、sitemap.xml、data-fallback.js、data-en-fallback.js、item/、en/item/）。
- ⚠️ 首发时（2026-11-26）发布 token 无 workflow 权限，workflow 文件未能随站推送，现存于本地站源 `.github/workflows/`；在 token 补 workflow 权限或经 GitHub 网页端手动添加该文件之前，例行同步一律走本地 `node sync-site-seo.js` 后整站 publish.py 直推（效果等同）。
- 首次或大改版时本地先实跑 `node sync-site-seo.js` 验证，再整站推送。

## 3. 去重

- 以 sourceUrl 去重：同一原文链接全站只收一次（后续同步组包时按 sourceUrl + 规范化标题双查，已收录的不再重复进站）。
- 注：首发时看板存量中有 3 个 sourceUrl 被不同条目共用（同一来源拆成不同商品点子），首发按看板全量 55 条原样保留并以 boardId 对照；此后新增一律按上一条执行。

## 4. 双语与数字纪律

- 英文版流程：Pi 免费模型出初稿（默认 nvidia/nemotron-3-ultra-550b-a55b:free，降级顺序 Ultra → nvidia/nemotron-3.5-super-vl:free → baidu/ernie-5.5-flash-preview:free）→ 逐条核数字定版。Pi 全超时则人工翻译并在同步报告中注明。
- **价格、金额、百分比、份数、日期必须与中文原文逐个一致**；Pi 稿数字一律不可信，核对脚本（build_en.py 的数字多重集比对）报警项必须逐条人工确认后才可发布。
- 货币不换算：¥、$、£、€ 原样保留。

## 5. 发布门禁（全过才推）

`node sync-site-seo.js` 内置校验，任一不过即中止：
- 条目 id 全局从 1 连续无跳号（中英各一份）；
- 中英条数相等且逐条对齐（category、issueId、riskLevel、sourceUrl、sourcePlatform、boardId 一致）；
- 分类 key 在 8 类白名单内，riskLevel 在 low/medium/high/extreme 内；
- 必填字段齐全（title/summary/priceHint/riskTip/packagingTip/sourceUrl/sourcePlatform 非空，sourceUrl 为 http(s) 链接）；
- JSON-LD：首页中英各 1 个 ld+json 块且可解析（@graph 含 WebSite/CollectionPage/FAQPage），详情页各带 Product JSON-LD。

推送后验收：仓库文件齐全、Actions（sync-on-data-push）成功、https://ai717.github.io/xianyu.itis.chat/ 可访问且为新版；正式域名 https://xianyu.itis.chat/ 待 DNS/Pages 生效后另验。

## 6. 站点结构

- `/` 中文首页、`/en/` 英文全副本（app.js 按路径判语言加载对应 data 文件，file:// 时走 data-fallback 回退）。
- `/item/<id>/` 中文详情页、`/en/item/<id>/` 英文详情页（均由 sync 脚本静态生成，含独立 JSON-LD）。
- 收藏「想试」：localStorage 键 `xianyu_site_favorites_v1`。
- 主题：暖亮模式（暖纸底 #fdf6ec + 白卡片），点缀色橙（--accent: #e8590c），与 muse（蓝）/ money（金）/ grokbot（青柠）区分；风格参考看板极简货单风。
- 页脚友链：Muse实战案例（muse.itis.chat）、GrokBot实战案例（grokbot.itis.chat）、AI薅羊毛日报（hao.itis.chat）、搞钱项目库（money.itis.chat）、摸鱼杂货店、小游戏大全、AI资源导航。

## 7. DNS（狗爸爸侧）

- 正式域名：`xianyu` 子域名已由狗爸爸解析到 GitHub；仓库根目录 CNAME 文件已含 xianyu.itis.chat，Pages 启用（main 分支根目录）后即完成绑定。
