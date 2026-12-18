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
- 注：狗爸爸 2026-11-26 已给发布 token 补齐 workflow 权限，`.github/workflows/sync-on-data-push.yml` 已随提交 318f54b 上仓；例行同步仍按本地 `node sync-site-seo.js` 后整站 publish.py 直推（与 workflow 自动重生成效果等同）。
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

## 8. 站点装修基线（2026-11-26 狗爸爸反馈后定版，同步时勿回退）

以下规则全部落在生成源头（`sync-site-seo.js` 模板、`style.css`、`app.js`、首页静态 head），每次数据同步重生成都会自动带上；改模板或样式时不得删改本节口径。

- **预渲染链接表必须视觉隐藏**：首页 `<!--PRERENDER-->` 的 `.prerender` nav 是给爬虫的全量详情链接表，`style.css` 必须保留 visually-hidden 规则（position:absolute;left:-9999px;width/height:1px;overflow:hidden;clip-path:inset(50%)）——只藏视觉、保留 DOM 供抓取。删了这条规则，55 条链接会以裸文本糊满页面底部（2026-11-26 事故根因）。
- **标题一律深墨色**：站点大标题、卡片标题（.card h2）、详情页 H1 与 section H2 用 --ink（#2b2118）；accent 橙 #e8590c 只做小元素点缀（tag 徽标、chip 选中态、价格 .price、风险徽标、链接 hover）。`a` 默认色为墨色，hover 才出 accent，不许再满屏橙红链接。
- **正文内容链接必须可识别（2026-11-26 狗爸爸截图反馈补）**：全局墨色只适用于标题链接、卡片标题、导航与分页/筛选控件；正文内容区链接（详情页 `.detail section a`，如来源区「查看原文 / View source」、正文内链）必须常显链接样式：accent 橙色 + 下划线（text-underline-offset:3px），hover 加深（#bf4306）。改样式时不许把内容链接改回墨色，也不许把标题/导航链接改成橙色。
- **详情页相对路径层数（按 URL 深度数）**：中文详情 `/item/<id>/` 回根目录用 `../../`（style.css/favicon/manifest）与回首页 `../../`；英文详情 `/en/item/<id>/` 回根目录用 `../../../`，回英文首页用 `../../`（→ /en/）。两个语言的详情页都曾经少一层导致样式 404，改 prefix 前先按深度验算并 curl 验收解析结果为 /style.css 且 200。
- **SEO 基线（对齐 money 站 §8）**：每页 unique title/description（description 经 metaDesc() 截断 160 字）；canonical、robots（index,follow,max-image-preview:large,max-snippet:-1；404 页为 noindex,follow）；OG 全套（type/title/description/url/image/site_name/locale）+ Twitter 卡全套（card/title/description/image），og:image 一律用 `https://xianyu.itis.chat/og-image.png`（1200×630 PNG，不用 SVG）；中英首页 hreflang 互指 + x-default，**详情页中英成对互指 + x-default**（本站有 /en/item/ 详情，与 money 只有中文详情不同）；sitemap 全部条目（首页 + 110 条详情）都带 xhtml:link alternates；JSON-LD 首页 WebSite/CollectionPage/FAQPage、详情 Product 且可解析；标题层级语义化（首页 H1 唯一、卡片标题 H2、详情 H1 + section H2）。
- **统计代码**：GTM 容器 **GTM-MTSFR94G**（狗爸爸 2026-11-26 提供）。生成器把狗爸爸给的代码原样注入每个页面 `<head>` 之后（中英首页经 injectHome 幂等注入、详情页在模板里、404 页静态写入），每页只能有一份；生成器内置计数门禁（任一页 GTM-MTSFR94G 出现次数 ≠ 1 即中止）。容器号变更只认狗爸爸新给的，不许编造或借用其它站的。
- **移动端基线**：viewport 只留 `width=device-width, initial-scale=1.0`（禁止 maximum-scale/user-scalable=no）；375px 实测中英首页与中英详情页无横向滚动/溢出、顶栏不撑破；网格用 `minmax(min(320px,100%),1fr)`；搜索框 font-size 16px 防 iOS 聚焦缩放；小屏（≤560px）有专门收紧段（hero/wrap/detail/footer 内边距、stats 三列均分、brand 可换行）。
- **页脚友情链接定版名单（2026-11-26 狗爸爸定版，勿回退）**：全站页脚（中英首页静态页脚 + 中英详情页由 `sync-site-seo.js` 的 `FRIENDS` 常量生成，详情页此前无页脚、同批补上）统一两组共 11 条，顺序与名称以此为准、多删少补：第一组——摸鱼杂货店/Moyu News https://www.moyunews.com/、Muse实战案例库/Muse Case https://muse.itis.chat/、免费开源数字资源/itis Free https://free.itis.chat/、搞钱实验室/Money Lab https://m.ucncn.cn/、小游戏大全/Mini Games https://doin.win/、AI资源导航/AI Navigation https://itis.chat/、薅羊毛日报/Deals Daily https://hao.itis.chat/、GrokBot实战案例/GrokBot Case https://grokbot.itis.chat/；第二组——专注时钟&倒计时/Focus Clock https://time.ucncn.cn/、不烧心免费工具/Free Tools https://tools.ucncn.cn/、太空偷窥局/Space Peep Bureau https://star.ucncn.cn/。外链一律 `target="_blank" rel="noopener"`。生成器内置友链门禁：中英首页与全部详情页页脚 11 条 href 缺失或乱序即中止发布。注意旧名单中的 money.itis.chat「搞钱项目库」已被 m.ucncn.cn「搞钱实验室」取代，不许再挂。
- **首页分页与排序（2026-11-26 狗爸爸要求补，app.js 客户端实现，勿回退）**：卡片列表每页 20 条（`PER_PAGE=20`）；底部分页控件 `#pager`（上一页/下一页 + 页码，页数 >7 时省略号收拢）显示「第 X / Y 页 · 共 N 条」，排序行右侧有顶部简版 `#pager-top`（仅多页时出现，‹ X/Y ›）。排序下拉 `#sort` 与分类 chips 同排同风格，四档：`newest` 最新优先（默认，issueId 大→小、同 id 大→小）、`priceAsc` 价格低→高、`priceDesc` 价格高→低、`riskAsc` 风险低→高（low<medium<high<extreme）。价格键从 `priceHint` 文本抽全部数字（兼容 ¥/$/元/起/区间写法）：低→高取最小值、高→低取最大值，抽不到数字沉底，同组内按最新优先。筛选/搜索/排序/只看想试任一变化自动回第 1 页，单卡收藏切换保持当前页（页码越界自动收拢）；当前页与排序只存 app.js state，不用 localStorage（收藏仍用原 key）。空结果不显示分页控件。分页/排序只作用于卡片列表渲染，不动 prerender nav、JSON-LD ItemList 与 sitemap；分页按钮与排序下拉高度 ≥40px，375px 不溢出、无横滚。文案走 app.js 双语字典 T（sortLabel/sorts/prev/next/pageInfo）。
- **Adsterra 广告（2026-12-18 狗爸爸批准，与 muse/hao/grokbot/搞钱四站同一打法，勿回退）**：只用 4 个广告位——Native Banner（key 26d2d31daea2c6a673c990617171d2e6，中英首页卡片网格下方、分页控件之后、页脚之前）、Banner 728x90（key 8d6248d4c1c314e70c002079e41a4807）与 Banner 320x50（key e4bd6a63a0d0a78dffd2f22a317900b5）共用首页 Native 下方一个响应式横幅槽（inline script 按 `window.innerWidth >= 768` 二选一设 atOptions 后 document.write 注入，728/320 不能同时静态写进页面）、Banner 300x250（key 03fa529423d52b14734b877cd54dbc54，中英全部详情页正文之后、页脚之前，不挨风险提示与「查看原文」）。Popunder / Social Bar / Smartlink / 468x60 / 160x600 / 160x300 一律不用（弹层浮层压正文、误点与侵入式判定风险）。实现落在生成源头：`sync-site-seo.js` 的 adHome()/adDetail() 模板常量（首页经 `<!--AD_HOME-->` marker 幂等注入、详情页在模板里，重生成不叠加）、`style.css` 的 .ad-slot 规则（每块小号「广告 / Sponsored」标识、预留高度防跳动：Native min-height:200px、横幅移动 68px/桌面 108px、300x250 为 268px、iframe max-width:100%）。生成器内置广告门禁：首页三 key 计数不对、任一详情页 300x250 槽位 ≠1 即中止。key 变更只认狗爸爸新给的，不许编造或借用其它站的。
