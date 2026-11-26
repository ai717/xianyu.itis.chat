// AI小微产品雷达 / AI Micro-Product Radar — bilingual renderer
(function(){
'use strict';
var LANG = location.pathname.indexOf('/en') === 0 || document.documentElement.lang === 'en' ? 'en' : 'zh';
var T = {
  zh:{searchPh:'搜索商品、分类、来源…',all:'全部',favOnly:'只看想试',count:function(a,b){return '展示 '+a+' 条（共 '+b+' 条）';},details:'详情 →',fav:'想试',faved:'已想试',empty:'未找到匹配条目',risk:{low:'低风险',medium:'中风险',high:'高风险',extreme:'极高风险'},effort:{low:'低投入',medium:'中投入',high:'高投入'},
    sortLabel:'排序',sorts:{newest:'最新优先',priceAsc:'价格低→高',priceDesc:'价格高→低',riskAsc:'风险低→高'},prev:'← 上一页',next:'下一页 →',pageInfo:function(p,y,n){return '第 '+p+' / '+y+' 页 · 共 '+n+' 条';},pageMini:function(p,y){return p+' / '+y;}},
  en:{searchPh:'Search items, categories, sources…',all:'All',favOnly:'Favorites only',count:function(a,b){return 'Showing '+a+' of '+b+' items';},details:'Details →',fav:'Want it',faved:'Saved',empty:'No matching items',risk:{low:'Low risk',medium:'Medium risk',high:'High risk',extreme:'Extreme risk'},effort:{low:'Low effort',medium:'Medium effort',high:'High effort'},
    sortLabel:'Sort',sorts:{newest:'Newest first',priceAsc:'Price: low to high',priceDesc:'Price: high to low',riskAsc:'Risk: low to high'},prev:'← Prev',next:'Next →',pageInfo:function(p,y,n){return 'Page '+p+' / '+y+' · '+n+' items';},pageMini:function(p,y){return p+' / '+y;}}
}[LANG];
var PREFIX = LANG === 'en' ? '../' : '';
var FAVKEY = 'xianyu_site_favorites_v1';
var PER_PAGE = 20;
var RISK_ORDER = {low:0, medium:1, high:2, extreme:3};
var favs = []; try{ favs = JSON.parse(localStorage.getItem(FAVKEY)||'[]'); }catch(e){}
var state = {cat:'all', q:'', favOnly:false, sort:'newest', page:1};
var DATA = null;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function catName(k){ var c=(DATA.categories||[]).find(function(x){return x.key===k;}); return c?c.name:k; }
// newest = latest issue first, then larger id first
function newestCmp(a,b){ return ((b.issueId||0)-(a.issueId||0)) || (b.id-a.id); }
// price key from priceHint text: all numbers in the string; min for asc, max for desc; null when no number found
function priceNums(s){
  var m = String(s==null?'':s).replace(/,/g,'').match(/\d+(?:\.\d+)?/g);
  return m ? m.map(Number) : null;
}
function sortItems(items){
  var arr = items.slice();
  if(state.sort==='priceAsc' || state.sort==='priceDesc'){
    var asc = state.sort==='priceAsc';
    var keyed = arr.map(function(it){ var n = priceNums(it.priceHint); return {it:it, k: n ? (asc ? Math.min.apply(null,n) : Math.max.apply(null,n)) : null}; });
    keyed.sort(function(a,b){
      if(a.k===null && b.k===null) return newestCmp(a.it,b.it);
      if(a.k===null) return 1;   // no price number -> sinks to the end
      if(b.k===null) return -1;
      var d = asc ? a.k-b.k : b.k-a.k;
      return d || newestCmp(a.it,b.it);
    });
    return keyed.map(function(x){ return x.it; });
  }
  if(state.sort==='riskAsc'){
    arr.sort(function(a,b){ return ((RISK_ORDER[a.riskLevel]-RISK_ORDER[b.riskLevel]) || newestCmp(a,b)); });
    return arr;
  }
  arr.sort(newestCmp);
  return arr;
}
function pageList(p, y){
  if(y<=7){ var a=[]; for(var i=1;i<=y;i++) a.push(i); return a; }
  var out=[1], lo=Math.max(2,p-1), hi=Math.min(y-1,p+1), i;
  if(lo>2) out.push('…');
  for(i=lo;i<=hi;i++) out.push(i);
  if(hi<y-1) out.push('…');
  out.push(y);
  return out;
}
function renderPager(total){
  var bottom = document.getElementById('pager');
  var top = document.getElementById('pager-top');
  var y = Math.max(1, Math.ceil(total / PER_PAGE));
  if(!total){
    if(bottom) bottom.innerHTML='';
    if(top) top.innerHTML='';
    return;
  }
  if(bottom){
    var h = '<span class="pinfo">'+T.pageInfo(state.page, y, total)+'</span>';
    h += '<button class="pbtn" data-page="prev"'+(state.page<=1?' disabled':'')+'>'+T.prev+'</button>';
    pageList(state.page, y).forEach(function(n){
      if(n==='…'){ h += '<span class="pdots">…</span>'; }
      else { h += '<button class="pbtn'+(n===state.page?' on':'')+'" data-page="'+n+'">'+n+'</button>'; }
    });
    h += '<button class="pbtn" data-page="next"'+(state.page>=y?' disabled':'')+'>'+T.next+'</button>';
    bottom.innerHTML = h;
    bottom.querySelectorAll('[data-page]').forEach(function(b){ b.addEventListener('click', function(){
      var v = b.getAttribute('data-page');
      if(v==='prev') state.page = Math.max(1, state.page-1);
      else if(v==='next') state.page = Math.min(y, state.page+1);
      else state.page = +v;
      render(true);
    });});
  }
  if(top){
    if(y<=1){ top.innerHTML=''; return; }
    top.innerHTML = '<button class="pbtn mini" data-tpage="prev"'+(state.page<=1?' disabled':'')+'>‹</button>'
      + '<span class="pinfo">'+T.pageMini(state.page, y)+'</span>'
      + '<button class="pbtn mini" data-tpage="next"'+(state.page>=y?' disabled':'')+'>›</button>';
    top.querySelectorAll('[data-tpage]').forEach(function(b){ b.addEventListener('click', function(){
      state.page += (b.getAttribute('data-tpage')==='prev' ? -1 : 1);
      render(true);
    });});
  }
}
function render(keepPage){
  if(!keepPage) state.page = 1;
  var items = DATA.items.filter(function(it){
    if(state.cat!=='all' && it.category!==state.cat) return false;
    if(state.favOnly && favs.indexOf(it.id)<0) return false;
    if(state.q){ var h=(it.title+' '+it.summary+' '+catName(it.category)+' '+it.sourcePlatform).toLowerCase(); if(h.indexOf(state.q.toLowerCase())<0) return false; }
    return true;
  });
  items = sortItems(items);
  document.getElementById('count').textContent = T.count(items.length, DATA.items.length);
  var g = document.getElementById('grid');
  if(!items.length){ g.innerHTML = '<div class="empty">'+T.empty+'</div>'; renderPager(0); return; }
  var y = Math.ceil(items.length / PER_PAGE);
  if(state.page > y) state.page = y;
  if(state.page < 1) state.page = 1;
  var pageItems = items.slice((state.page-1)*PER_PAGE, state.page*PER_PAGE);
  g.innerHTML = pageItems.map(function(it){
    var fav = favs.indexOf(it.id)>=0;
    return '<article class="card"><h2><a href="'+PREFIX+'item/'+it.id+'/">'+esc(it.title)+'</a></h2>'
      +'<div class="meta"><span class="tag">'+esc(catName(it.category))+'</span><span class="risk risk-'+it.riskLevel+'">'+T.risk[it.riskLevel]+'</span>'
      +(it.effort?'<span class="tag">'+(T.effort[it.effort]||it.effort)+'</span>':'')+'</div>'
      +'<p class="sum">'+esc(it.summary)+'</p>'
      +'<div class="price">'+esc(it.priceHint)+'</div>'
      +'<div class="foot"><span>'+esc(it.sourcePlatform)+' · '+esc(it.sourceDate||'')+'</span>'
      +'<span><button class="fav'+(fav?' on':'')+'" data-fav="'+it.id+'">'+(fav?T.faved:T.fav)+'</button> <a href="'+PREFIX+'item/'+it.id+'/">'+T.details+'</a></span></div></article>';
  }).join('');
  g.querySelectorAll('[data-fav]').forEach(function(b){ b.addEventListener('click', function(){
    var id = +b.getAttribute('data-fav'); var i = favs.indexOf(id);
    if(i>=0) favs.splice(i,1); else favs.push(id);
    try{ localStorage.setItem(FAVKEY, JSON.stringify(favs)); }catch(e){}
    render(true);
  });});
  renderPager(items.length);
}
function init(data){
  DATA = data;
  document.getElementById('stat-total').textContent = data.totalItems;
  document.getElementById('stat-cats').textContent = data.categories.length;
  document.getElementById('stat-updated').textContent = data.updated;
  var bar = document.getElementById('cats');
  var html = '<button class="chip on" data-cat="all">'+T.all+'</button>' + data.categories.map(function(c){
    return '<button class="chip" data-cat="'+c.key+'">'+esc(c.name)+' ('+c.count+')</button>';
  }).join('') + '<button class="chip" id="favchip">'+T.favOnly+'</button>';
  bar.innerHTML = html;
  bar.querySelectorAll('[data-cat]').forEach(function(b){ b.addEventListener('click', function(){
    state.cat = b.getAttribute('data-cat');
    bar.querySelectorAll('[data-cat]').forEach(function(x){x.classList.remove('on');});
    b.classList.add('on'); render();
  });});
  document.getElementById('favchip').addEventListener('click', function(){
    state.favOnly = !state.favOnly; this.classList.toggle('on', state.favOnly); render();
  });
  var s = document.getElementById('search'); s.placeholder = T.searchPh;
  s.addEventListener('input', function(){ state.q = s.value; render(); });
  var lab = document.getElementById('sortlab'); if(lab) lab.textContent = T.sortLabel;
  var sel = document.getElementById('sort');
  if(sel){
    sel.innerHTML = Object.keys(T.sorts).map(function(k){ return '<option value="'+k+'">'+T.sorts[k]+'</option>'; }).join('');
    sel.value = state.sort;
    sel.addEventListener('change', function(){ state.sort = sel.value; render(); });
  }
  render();
}
var dataFile = LANG==='en' ? 'data-en.json' : 'data.json';
fetch(PREFIX + dataFile).then(function(r){ return r.json(); }).then(init).catch(function(){
  var fb = LANG==='en' ? window.__XIANYU_DATA_EN__ : window.__XIANYU_DATA__;
  if(fb) init(fb);
});
})();
