// AI小微产品雷达 / AI Micro-Product Radar — bilingual renderer
(function(){
'use strict';
var LANG = location.pathname.indexOf('/en') === 0 || document.documentElement.lang === 'en' ? 'en' : 'zh';
var T = {
  zh:{searchPh:'搜索商品、分类、来源…',all:'全部',favOnly:'只看想试',count:function(a,b){return '展示 '+a+' 条（共 '+b+' 条）';},details:'详情 →',fav:'想试',faved:'已想试',empty:'未找到匹配条目',risk:{low:'低风险',medium:'中风险',high:'高风险',extreme:'极高风险'},effort:{low:'低投入',medium:'中投入',high:'高投入'}},
  en:{searchPh:'Search items, categories, sources…',all:'All',favOnly:'Favorites only',count:function(a,b){return 'Showing '+a+' of '+b+' items';},details:'Details →',fav:'Want it',faved:'Saved',empty:'No matching items',risk:{low:'Low risk',medium:'Medium risk',high:'High risk',extreme:'Extreme risk'},effort:{low:'Low effort',medium:'Medium effort',high:'High effort'}}
}[LANG];
var PREFIX = LANG === 'en' ? '../' : '';
var FAVKEY = 'xianyu_site_favorites_v1';
var favs = []; try{ favs = JSON.parse(localStorage.getItem(FAVKEY)||'[]'); }catch(e){}
var state = {cat:'all', q:'', favOnly:false};
var DATA = null;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function catName(k){ var c=(DATA.categories||[]).find(function(x){return x.key===k;}); return c?c.name:k; }
function render(){
  var items = DATA.items.filter(function(it){
    if(state.cat!=='all' && it.category!==state.cat) return false;
    if(state.favOnly && favs.indexOf(it.id)<0) return false;
    if(state.q){ var h=(it.title+' '+it.summary+' '+catName(it.category)+' '+it.sourcePlatform).toLowerCase(); if(h.indexOf(state.q.toLowerCase())<0) return false; }
    return true;
  });
  document.getElementById('count').textContent = T.count(items.length, DATA.items.length);
  var g = document.getElementById('grid');
  if(!items.length){ g.innerHTML = '<div class="empty">'+T.empty+'</div>'; return; }
  g.innerHTML = items.map(function(it){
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
    render();
  });});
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
  render();
}
var dataFile = LANG==='en' ? 'data-en.json' : 'data.json';
fetch(PREFIX + dataFile).then(function(r){ return r.json(); }).then(init).catch(function(){
  var fb = LANG==='en' ? window.__XIANYU_DATA_EN__ : window.__XIANYU_DATA__;
  if(fb) init(fb);
});
})();
