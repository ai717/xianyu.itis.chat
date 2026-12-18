/**
 * sync-site-seo.js — xianyu.itis.chat
 * data.json / data-en.json 更新后运行：
 * 1. 门禁校验（id 连续、中英逐条对齐、分类白名单、必填齐全、信源完整）
 * 2. 生成 data-fallback.js / data-en-fallback.js
 * 3. 生成 item/<id>/ 与 en/item/<id>/ 详情页（含 JSON-LD）
 * 4. 向首页注入 JSON-LD 与预渲染清单
 * 5. 全量重建 sitemap.xml
 * 任一门禁不过退出码 1。
 */
const fs = require('fs');
const path = require('path');
const ROOT = __dirname;
const BASE = 'https://xianyu.itis.chat';
const CATS = ['ai-account','ai-install','prompt-skill','template-pack','custom-design','content-service','course-coach','coupon-rights'];
// GTM 容器（狗爸爸 2026-11-26 提供）：紧跟 <head> 之后注入，每页仅一份，代码一字不改
const GTM = `<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-MTSFR94G"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
</script>`;
// 页脚友情链接（狗爸爸 2026-11-26 定版名单，顺序即数组顺序，两组：前 8 + 后 3；改名单只改这里并同步首页静态页脚与 SYNC-SPEC §8）
const FRIENDS = [
  ['https://www.moyunews.com/','摸鱼杂货店','Moyu News'],
  ['https://muse.itis.chat/','Muse实战案例库','Muse Case'],
  ['https://free.itis.chat/','免费开源数字资源','itis Free'],
  ['https://m.ucncn.cn/','搞钱实验室','Money Lab'],
  ['https://doin.win/','小游戏大全','Mini Games'],
  ['https://itis.chat/','AI资源导航','AI Navigation'],
  ['https://hao.itis.chat/','薅羊毛日报','Deals Daily'],
  ['https://grokbot.itis.chat/','GrokBot实战案例','GrokBot Case'],
  ['https://time.ucncn.cn/','专注时钟&amp;倒计时','Focus Clock'],
  ['https://tools.ucncn.cn/','不烧心免费工具','Free Tools'],
  ['https://star.ucncn.cn/','太空偷窥局','Space Peep Bureau'],
];
function friendLinks(lang){
  const isEn = lang === 'en';
  const mk = arr => arr.map(([u, z, e]) => `<a href="${u}" target="_blank" rel="noopener">${isEn ? e : z}</a>`).join(' · ');
  return `<div class="footer-links">${isEn ? 'Friendly Links:' : '友情链接：'}${mk(FRIENDS.slice(0, 8))}</div>\n  <div class="footer-links">${mk(FRIENDS.slice(8))}</div>`;
}
// Adsterra 广告（狗爸爸 2026-12-18 批准，与 muse/hao/grokbot/搞钱四站同一打法）：
// 只用 Native Banner（首页）+ 728x90/320x50 响应式横幅槽（首页）+ 300x250（详情页）；
// Popunder / Social Bar / Smartlink / 468x60 / 160x600 / 160x300 一律不用。key 原文照用，
// 改广告只改这里，首页经 <!--AD_HOME--> marker 幂等注入、详情页在模板里，同步自动保留不叠加。
function adLabel(lang){ return lang === 'en' ? 'Sponsored' : '广告'; }
function adHome(lang){
  const label = adLabel(lang);
  return `<div class="ad-slot ad-native">
    <div class="ad-label">${label}</div>
    <script async fetchpriority="high" data-cfasync="false" src="https://bauval.org/21/26d2d31daea2c6a673c990617171d2e6"></script>
    <div id="container-26d2d31daea2c6a673c990617171d2e6"></div>
  </div>
  <div class="ad-slot ad-banner">
    <div class="ad-label">${label}</div>
    <script>
      atOptions = window.innerWidth >= 768
        ? {'key' : '8d6248d4c1c314e70c002079e41a4807', 'format' : 'iframe', 'height' : 90, 'width' : 728, 'params' : {}}
        : {'key' : 'e4bd6a63a0d0a78dffd2f22a317900b5', 'format' : 'iframe', 'height' : 50, 'width' : 320, 'params' : {}};
      document.write('<script data-cfasync="false" src="https://bauval.org/22/' + atOptions.key + '"><\\/script>');
    </script>
  </div>`;
}
function adDetail(lang){
  return `<div class="ad-slot ad-rect">
  <div class="ad-label">${adLabel(lang)}</div>
  <script>
    atOptions = {
      'key' : '03fa529423d52b14734b877cd54dbc54',
      'format' : 'iframe',
      'height' : 250,
      'width' : 300,
      'params' : {}
    };
  </script>
  <script data-cfasync="false" src="https://bauval.org/22/03fa529423d52b14734b877cd54dbc54"></script>
</div>`;
}
const RISKS = ['low','medium','high','extreme'];
const RISK_ZH = {low:'低风险',medium:'中风险',high:'高风险',extreme:'极高风险'};
const RISK_EN = {low:'Low risk',medium:'Medium risk',high:'High risk',extreme:'Extreme risk'};

function fail(msg){ console.error('GATE FAIL: ' + msg); process.exit(1); }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function metaDesc(t, max = 160){ const s = String(t||'').replace(/\s+/g,' ').trim(); return s.length > max ? s.slice(0, max-1) + '…' : s; }

const zh = JSON.parse(fs.readFileSync(path.join(ROOT,'data.json'),'utf8'));
const en = JSON.parse(fs.readFileSync(path.join(ROOT,'data-en.json'),'utf8'));

// ---------- gates ----------
if (!Array.isArray(zh.items) || !zh.items.length) fail('zh items empty');
if (zh.items.length !== en.items.length) fail(`count mismatch zh=${zh.items.length} en=${en.items.length}`);
zh.items.forEach((it, i) => { if (it.id !== i + 1) fail(`zh id not continuous at ${i}: ${it.id}`); });
en.items.forEach((it, i) => { if (it.id !== i + 1) fail(`en id not continuous at ${i}: ${it.id}`); });
const REQUIRED = ['title','summary','priceHint','riskTip','packagingTip','sourceUrl','sourcePlatform'];
for (const [lang, data] of [['zh', zh], ['en', en]]) {
  for (const it of data.items) {
    if (!CATS.includes(it.category)) fail(`${lang} item ${it.id} category not whitelisted: ${it.category}`);
    if (!RISKS.includes(it.riskLevel)) fail(`${lang} item ${it.id} bad riskLevel: ${it.riskLevel}`);
    for (const f of REQUIRED) if (!it[f] || !String(it[f]).trim()) fail(`${lang} item ${it.id} missing ${f}`);
    if (!/^https?:\/\//.test(it.sourceUrl)) fail(`${lang} item ${it.id} bad sourceUrl`);
  }
  if (!Array.isArray(data.categories) || data.categories.length !== 8) fail(`${lang} categories != 8`);
}
zh.items.forEach((z, i) => {
  const e = en.items[i];
  for (const f of ['category','issueId','riskLevel','sourceUrl','sourcePlatform','boardId'])
    if (z[f] !== e[f]) fail(`align mismatch id=${z.id} field=${f}: zh=${z[f]} en=${e[f]}`);
});
console.log(`gates ok: ${zh.items.length} items, zh/en aligned`);

// ---------- fallback ----------
fs.writeFileSync(path.join(ROOT,'data-fallback.js'), 'window.__XIANYU_DATA__=' + JSON.stringify(zh) + ';\n');
fs.writeFileSync(path.join(ROOT,'data-en-fallback.js'), 'window.__XIANYU_DATA_EN__=' + JSON.stringify(en) + ';\n');

// ---------- detail pages ----------
function detailPage(it, data, lang){
  const isEn = lang === 'en';
  const cat = data.categories.find(c => c.key === it.category);
  const url = isEn ? `${BASE}/en/item/${it.id}/` : `${BASE}/item/${it.id}/`;
  const altZh = `${BASE}/item/${it.id}/`;
  const altEn = `${BASE}/en/item/${it.id}/`;
  // rootPrefix 回到站点根目录：中文详情 /item/<id>/ 需 ../../，英文详情 /en/item/<id>/ 需 ../../../
  const rootPrefix = isEn ? '../../../' : '../../';
  // homePrefix 回到本语言首页：中文 ../../ → /，英文 ../../ → /en/
  const homePrefix = '../../';
  const L = isEn ? {
    brand:'AI Micro-Product Radar', home:'Home', cat:'Category', price:'Price hint', risk:'Risk level',
    pack:'Packaging tip', riskTip:'Risk warning', summary:'What it is', source:'Source', srcNote:'Source note',
    date:'Source date', back:'← Back to all items', visit:'View original source'
  } : {
    brand:'AI小微产品雷达', home:'首页', cat:'分类', price:'参考价', risk:'风险等级',
    pack:'包装技巧', riskTip:'风险提示', summary:'是什么', source:'来源', srcNote:'信源说明',
    date:'信源日期', back:'← 返回全部条目', visit:'查看原文'
  };
  const ld = {
    '@context':'https://schema.org','@type':'Product', name: it.title, description: metaDesc(it.summary, 300),
    category: cat ? cat.name : it.category, url,
    offers:{'@type':'Offer', url, availability:'https://schema.org/InStock'},
    isBasedOn: it.sourceUrl
  };
  return `<!DOCTYPE html>
<html lang="${isEn ? 'en' : 'zh-CN'}">
<head>
${GTM}
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(it.title)} | ${L.brand}</title>
<meta name="description" content="${esc(metaDesc(it.summary))}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="zh-CN" href="${altZh}">
<link rel="alternate" hreflang="en" href="${altEn}">
<link rel="alternate" hreflang="x-default" href="${altZh}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${L.brand}">
<meta property="og:locale" content="${isEn ? 'en_US' : 'zh_CN'}">
<meta property="og:title" content="${esc(it.title)}">
<meta property="og:description" content="${esc(metaDesc(it.summary))}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${BASE}/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(it.title)}">
<meta name="twitter:description" content="${esc(metaDesc(it.summary))}">
<meta name="twitter:image" content="${BASE}/og-image.png">
<link rel="icon" type="image/svg+xml" href="${rootPrefix}favicon.svg">
<link rel="manifest" href="${rootPrefix}site.webmanifest">
<link rel="stylesheet" href="${rootPrefix}style.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<header class="topbar"><div class="topbar-in"><a class="brand" href="${homePrefix}">🐟 ${L.brand}</a><nav><a href="${homePrefix}">${L.home}</a></nav></div></header>
<main class="detail">
  <p><a href="${homePrefix}">${L.back}</a></p>
  <h1>${esc(it.title)}</h1>
  <div class="meta"><span class="tag">${esc(cat ? cat.name : it.category)}</span><span class="risk risk-${it.riskLevel}">${isEn ? RISK_EN[it.riskLevel] : RISK_ZH[it.riskLevel]}</span><span class="price">${esc(it.priceHint)}</span></div>
  <section><h2>${L.summary}</h2><p>${esc(it.summary)}</p></section>
  <section><h2>${L.pack}</h2><p>${esc(it.packagingTip)}</p></section>
  <section><h2>${L.riskTip}</h2><p>${esc(it.riskTip)}</p></section>
  <section><h2>${L.source}</h2><p>${L.srcNote}：${esc(it.sourceNote || '-')}</p><p>${L.date}：${esc(it.sourceDate || '-')} · ${esc(it.sourcePlatform)} · <a href="${esc(it.sourceUrl)}" target="_blank" rel="noopener noreferrer">${L.visit}</a></p></section>
</main>
${adDetail(lang)}
<footer><div class="footer-in">
  ${friendLinks(lang)}
</div></footer>
</body>
</html>
`;
}
function rmDir(p){ if (fs.existsSync(p)) fs.rmSync(p, {recursive:true, force:true}); }
rmDir(path.join(ROOT,'item')); rmDir(path.join(ROOT,'en','item'));
for (const it of zh.items) {
  const dir = path.join(ROOT,'item', String(it.id)); fs.mkdirSync(dir, {recursive:true});
  fs.writeFileSync(path.join(dir,'index.html'), detailPage(it, zh, 'zh'));
}
for (const it of en.items) {
  const dir = path.join(ROOT,'en','item', String(it.id)); fs.mkdirSync(dir, {recursive:true});
  fs.writeFileSync(path.join(dir,'index.html'), detailPage(it, en, 'en'));
}
for (const it of zh.items) {
  const h = fs.readFileSync(path.join(ROOT,'item',String(it.id),'index.html'),'utf8');
  if ((h.match(/GTM-MTSFR94G/g) || []).length !== 1) fail(`zh detail ${it.id} GTM count != 1`);
  if ((h.match(/03fa529423d52b14734b877cd54dbc54/g) || []).length !== 2) fail(`zh detail ${it.id} ad 300x250 count != 1 slot`);
}
for (const it of en.items) {
  const h = fs.readFileSync(path.join(ROOT,'en','item',String(it.id),'index.html'),'utf8');
  if ((h.match(/GTM-MTSFR94G/g) || []).length !== 1) fail(`en detail ${it.id} GTM count != 1`);
  if ((h.match(/03fa529423d52b14734b877cd54dbc54/g) || []).length !== 2) fail(`en detail ${it.id} ad 300x250 count != 1 slot`);
}
console.log('detail pages ok (GTM x1, ad 300x250 x1 each)');

// ---------- friend-links gate (footer drift guard) ----------
function checkFriends(html, where){
  let pos = -1;
  for (const [u] of FRIENDS) {
    const i = html.indexOf(`href="${u}"`, pos + 1);
    if (i < 0) fail(`${where} friend link missing or out of order: ${u}`);
    pos = i;
  }
}
for (const it of zh.items) checkFriends(fs.readFileSync(path.join(ROOT,'item',String(it.id),'index.html'),'utf8'), `zh detail ${it.id}`);
for (const it of en.items) checkFriends(fs.readFileSync(path.join(ROOT,'en','item',String(it.id),'index.html'),'utf8'), `en detail ${it.id}`);
console.log('detail footers ok (11 friend links in order)');

// ---------- home JSON-LD + prerender ----------
function injectHome(file, data, lang){
  const isEn = lang === 'en';
  const ld = {'@context':'https://schema.org','@graph':[
    {'@type':'WebSite', name: data.site.name, url: BASE + (isEn ? '/en/' : '/')},
    {'@type':'CollectionPage', name: data.site.name, url: BASE + (isEn ? '/en/' : '/'),
     mainEntity:{'@type':'ItemList', numberOfItems: data.items.length,
       itemListElement: data.items.map((it,i)=>({'@type':'ListItem', position:i+1, url:(isEn?BASE+'/en':BASE)+'/item/'+it.id+'/', name:it.title}))}},
    {'@type':'FAQPage', mainEntity:[
      {'@type':'Question', name: isEn?'What is AI Micro-Product Radar?':'什么是AI小微产品雷达？',
       acceptedAnswer:{'@type':'Answer', text: isEn?'A curated board of virtual goods and services that can be packaged and sold on Xianyu, each with a price hint, risk level, packaging tip and risk warning.':'收集能包装上闲鱼卖的虚拟商品与服务点子，每条带参考价、风险等级、包装技巧与风险提示。'}},
      {'@type':'Question', name: isEn?'How often is it updated?':'多久更新一次？',
       acceptedAnswer:{'@type':'Answer', text: isEn?'Every Monday, 5–15 new items per issue.':'每周一增补，每期 5–15 条。'}}
    ]}
  ]};
  // verify JSON-LD parses
  JSON.parse(JSON.stringify(ld));
  const ldHtml = `<script type="application/ld+json">${JSON.stringify(ld)}</script>`;
  const pre = '<nav class="prerender" aria-hidden="true">' + data.items.map(it =>
    `<a href="${isEn ? '../' : ''}item/${it.id}/">${esc(it.title)}</a>`).join('') + '</nav>';
  let html = fs.readFileSync(file, 'utf8');
  if (!html.includes('GTM-MTSFR94G')) html = html.replace(/<head>/, '<head>\n' + GTM);
  if ((html.match(/GTM-MTSFR94G/g) || []).length !== 1) fail(`${file} GTM count != 1`);
  html = html.replace(/<!--JSONLD_START-->[\s\S]*?<!--JSONLD_END-->/, `<!--JSONLD_START-->${ldHtml}<!--JSONLD_END-->`);
  html = html.replace(/<!--PRERENDER_START-->[\s\S]*?<!--PRERENDER_END-->/, `<!--PRERENDER_START-->${pre}<!--PRERENDER_END-->`);
  if (!html.includes('<!--AD_HOME_START-->')) fail(`${file} AD_HOME marker missing`);
  html = html.replace(/<!--AD_HOME_START-->[\s\S]*?<!--AD_HOME_END-->/, `<!--AD_HOME_START-->\n  ${adHome(lang)}\n  <!--AD_HOME_END-->`);
  for (const k of ['26d2d31daea2c6a673c990617171d2e6','8d6248d4c1c314e70c002079e41a4807','e4bd6a63a0d0a78dffd2f22a317900b5'])
    if ((html.match(new RegExp(k, 'g')) || []).length !== (k.startsWith('26d2') ? 2 : 1)) fail(`${file} home ad key count wrong: ${k}`);
  fs.writeFileSync(file, html);
  const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!m) fail(`${file} JSON-LD missing`);
  JSON.parse(m[1]);
}
injectHome(path.join(ROOT,'index.html'), zh, 'zh');
injectHome(path.join(ROOT,'en','index.html'), en, 'en');
checkFriends(fs.readFileSync(path.join(ROOT,'index.html'),'utf8'), 'zh home');
checkFriends(fs.readFileSync(path.join(ROOT,'en','index.html'),'utf8'), 'en home');
console.log('home JSON-LD ok; home footers ok (11 friend links in order)');

// ---------- sitemap ----------
const urls = [
  {loc: BASE + '/', lastmod: zh.updated, altZh: BASE + '/', altEn: BASE + '/en/'},
  {loc: BASE + '/en/', lastmod: en.updated, altZh: BASE + '/', altEn: BASE + '/en/'},
  ...zh.items.map(it => ({loc: `${BASE}/item/${it.id}/`, lastmod: it.sourceDate || zh.updated, altZh: `${BASE}/item/${it.id}/`, altEn: `${BASE}/en/item/${it.id}/`})),
  ...en.items.map(it => ({loc: `${BASE}/en/item/${it.id}/`, lastmod: it.sourceDate || en.updated, altZh: `${BASE}/item/${it.id}/`, altEn: `${BASE}/en/item/${it.id}/`})),
];
const sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
  + urls.map(u => {
      let s = `  <url><loc>${u.loc}</loc><lastmod>${u.lastmod}</lastmod>`;
      if (u.altZh) s += `\n    <xhtml:link rel="alternate" hreflang="zh-CN" href="${u.altZh}"/><xhtml:link rel="alternate" hreflang="en" href="${u.altEn}"/><xhtml:link rel="alternate" hreflang="x-default" href="${u.altZh}"/>`;
      return s + '</url>';
    }).join('\n')
  + '\n</urlset>\n';
fs.writeFileSync(path.join(ROOT,'sitemap.xml'), sm);
console.log(`sitemap ok: ${urls.length} urls`);
console.log('SYNC DONE');
