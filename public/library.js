'use strict';
// The file on this computer is authoritative. Import an old in-site list once.
let saveQueue=Promise.resolve(),favoritesFailed=false;
async function savedRequest(change){
 const response=await fetch('/api/favorites',change?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(change)}:{});
 if(!response.ok)throw Error('收藏不可用');
 const result=await response.json();
 if(!Array.isArray(result.ids))throw Error('无法读取收藏');
 return result.ids
}
function saveControl(id){
 const selected=saved.includes(id);
 return `<button type="button" class="save saveText ${selected?'marked':''}" data-save="${id}" aria-pressed="${selected}" aria-label="${selected?'取消收藏':'收藏文章'}">${icon('save',16)} ${selected?'已收藏':'收藏'}</button>`
}
function drawSaved(){
 document.querySelectorAll('button[data-save]').forEach(x=>{
  const id=x.dataset.save;
  if(x.matches('.saveText'))x.outerHTML=saveControl(id);
  else if(x.matches('.save'))x.outerHTML=saveBtn(idx.get(id));
  else x.innerHTML=(saved.includes(id)?'取消收藏':'收藏文章')+' '+icon('save',15)
 });
 if(location.hash==='#saved')savedPage();
 else if(!current&&getParam('view')==='saved')home()
}
function syncSaved(action,first=false){
 saveQueue=saveQueue.then(async()=>{
  const legacy=first?storage('saved',[]):[];
  const importing=Array.isArray(legacy)&&legacy.length;
  const change=action?{id:action,saved:!saved.includes(action)}:importing?{import:legacy}:null;
  try{
   const ids=await savedRequest(change);
   const repaint=favoritesFailed||ids.join()!==saved.join();
   favoritesFailed=false;
   saved=ids;
   if(importing){try{localStorage.removeItem('lab:saved')}catch{}}
   if(!first&&repaint)drawSaved();
   if(action)tip(change.saved?'已加入我的收藏':'已取消收藏')
  }catch{
   favoritesFailed=true;
   if(!first)drawSaved();
   tip('本机收藏暂不可用，请检查阅读站是否在运行。')
  }
 });
 return saveQueue
}
function savedPage(){
 document.title='我的收藏 · 私人中文阅读';
 const rows=saved.map(id=>idx.get(id)).filter(Boolean);
 const list=rows.map(r=>`<div class="savedItem row"><a href="${urlOf(r)}" class="savedStory"><small>${esc(['google','fields'].includes(r.site)?r.group:labels[r.site])} · ${stamp(r.date)}　${badge(r)}</small><b>${esc(r.title)}</b></a>${saveBtn(r)}</div>`).join('');
 $('#main').innerHTML=`<section class="wrap savedPage"><h1>我的收藏</h1><p>${favoritesFailed?'暂时无法更新本机收藏。':rows.length+' 篇 · 保存在本机'}</p>${list?'<div class="savedList">'+list+'</div>':favoritesFailed?'':'<div class="empty">还没有收藏。点文章里的「收藏」，就能在这里找到它。<br><a href="#'+active+'">返回文章首页 →</a></div>'}</section>`
}
window.addEventListener('focus',()=>{if(library.length)syncSaved()});

const googleSites={research:'Research',deepmind:'DeepMind',antigravity:'Antigravity'};
function googleChannel(){
 const c=current?idx.get(current)?.channel:getParam('channel');
 return Object.hasOwn(googleSites,c)?c:''
}
const googleURL=c=>'#google'+(c?'?channel='+c:'');
function googleBrand(){
 const section=googleChannel();
 const mark=section==='antigravity'?'<svg aria-hidden="true" viewBox="0 0 32 32" width="24" height="24"><defs><linearGradient id="ag" x2="0" y2="1"><stop stop-color="#ea4335"/><stop offset=".25" stop-color="#fbbc04"/><stop offset=".45" stop-color="#34a853"/><stop offset=".7" stop-color="#4285f4"/></linearGradient></defs><path d="M1 29c6-2 6-27 15-27s9 25 15 27c-9-1-9-16-15-16S10 28 1 29" fill="url(#ag)"/></svg>':'';
 return `<a class="brand googleBrand" href="#google" aria-label="Google 文章首页">${mark}<span>Google</span> ${googleSites[section]||'研究精选'}</a>`
}
const gSwitch=(c,t)=>`<a href="${googleURL(c)}" aria-current="${googleChannel()===c?'page':'false'}">${t}</a>`;
const gLinks=()=>gSwitch('','精选')+gSwitch('research','Research')+gSwitch('deepmind','DeepMind')+gSwitch('antigravity','Antigravity');
function googleBar(hamb){
 document.documentElement.dataset.channel=googleChannel();
 return googleBrand()+'<nav class="googleTabs" aria-label="Google 栏目">'+gLinks()+'</nav><nav class="googleTools"><button data-search aria-label="搜索文章">'+icon('search',16)+'<span>搜索</span></button>'+hamb+'</nav>'
}
function googleFooter(){
 return '<div class="wrap googleFoot"><strong>Google</strong>'+gLinks()+'</div>'
}
function googleArt(r,cls='wide',eager=false){
 const img=cls==='square'?(info(r).square||info(r).cover):info(r).cover;
 return img?picture(img,'',cls,eager):`<span class="photo gNoCover ${cls}" aria-hidden="true">${r.abstract?'AGI → ASI':'{  } → {  }'}</span>`
}
function googleMeta(r){
 return `<div class="googleMeta"><time>${stamp(r.date)}</time><span>${esc(r.topic)}</span>${badge(r)}${saveBtn(r)}</div>`
}
function googleCard(r,cls='',eager=false){
 const compact=cls==='brief'||cls==='agCard';
 const jump=r.ready&&r.heading?`<a class="gShortcut" href="${urlOf(r)}?p=${r.jump}">${icon('book',15)} 直达「${esc(r.heading)}」</a>`:'';
 return `<article class="googleCard ${cls}"><div class="cardWords"><h2><a href="${urlOf(r)}">${esc(r.title)}</a></h2>${googleMeta(r)}${jump}</div><a class="gArt" href="${urlOf(r)}" aria-label="${esc(r.title)}">${googleArt(r,compact?'square':'wide',eager)}</a></article>`
}
function googleTop(c,items){
 if(!items.length)return '';
 const [first,...rest]=items;
 if(c==='deepmind')return `<div class="dmHead"><h1>研究动态</h1><p>探索人工智能的新进展、项目与研究成果</p></div><div class="dmGrid">${googleCard(first,'dmFirst',true)}<div>${rest.slice(0,3).map(r=>googleCard(r,'brief',true)).join('')}</div></div>`;
 if(c==='antigravity')return `<div class="agHero"><div><h1>精选</h1><h2><a href="${urlOf(first)}">${esc(first.title)}</a></h2>${googleMeta(first)}<a class="gRead" href="${urlOf(first)}">阅读文章 ${icon('next',15)}</a></div><a class="agHeroArt" href="${urlOf(first)}" aria-label="${esc(first.title)}">${googleArt(first,'wide',true)}</a></div>`;
 return `<div class="grHero"><div><h1>${c?'Google 的<br>最新研究':'Google 研究<br>与工程精选'}</h1><div class="gSources">${['research','deepmind','antigravity'].map(k=>gSwitch(k,googleSites[k]+' ↗')).join('')}</div></div>${googleCard(first,'grLead',true)}</div>`
}
function googleHome(all){
 const c=googleChannel(),items=all.filter(r=>!c||r.channel===c);
 const view=getParam('view')||'ready',featured=!getParam('view')&&!getParam('tag')&&!getParam('order')&&!getParam('month');
 const sorted=filtered(items).filter(r=>getParam('view')||r.ready);
 if(featured)sorted.sort((a,b)=>a.gRank-b.gRank);
 const selected=featured?sorted.slice(0,c==='deepmind'?4:1):[];
 const rest=sorted.slice(selected.length),n=Math.max(Number(getParam('n'))||0,15);
 const tab=(key,t,count)=>`<a href="${googleURL(c)}${c?'&':'?'}view=${key}" aria-current="${key===view?'page':'false'}">${t} <span>${count}</span></a>`;
 const row=r=>`<div class="googleRow"><a href="${urlOf(r)}"><small>${esc(r.group)} · ${stamp(r.date)}　${badge(r)}</small><b>${esc(r.title)}</b></a>${saveBtn(r)}</div>`;
 const ready=items.filter(r=>r.ready).length;
 const tabs=tab('ready','中文已译',ready)+tab('all','全部文章',items.length)+tab('listing','仅目录',items.filter(r=>r.listing).length);
 const channelNav=`<nav class="mobileChannels">${gLinks()}</nav>`;
 const cards=rest.slice(0,n).map((r,i)=>view==='listing'||view==='all'?row(r):googleCard(r,c==='antigravity'?'agCard':'',i<3)).join('');
 const more=rest.length>n?`<button class="more gRead" data-more="${n+24}">加载更多</button>`:'';
 const filters=`<div class="gArchive"><nav>${tabs}</nav><button data-search aria-label="搜索全文">${icon('search',17)}<span>搜索</span></button></div>`;
 const grid=`<div class="googleCards ${view==='listing'||view==='all'?'listingRows':c==='antigravity'?'agCards':''}">${cards}</div>`;
 return `<section class="wrap googleHome">${channelNav}${featured?googleTop(c,selected):'<h1 class="gHeading">'+esc(c?'Google '+googleSites[c]:'Google')+'</h1>'}${filters}${grid}${more}${!sorted.length?'<p class="empty">没有符合条件的文章。<a href="#google">返回精选 →</a></p>':''}</section>`
}
function gExternal(url,title){
 return `<a href="${esc(url)}" class="gExternal" target="_blank" rel="noopener noreferrer">${esc(title)} ${icon('out',15)}</a>`
}
function googleHeader(r){
 const c=r.channel,d=info(r);
 const crumb=`<div class="gCrumb"><a href="#google">Google</a> ${icon('next',14)} <a href="${googleURL(c)}">${googleSites[c]}</a></div>`;
 const by=`<div class="gBy"><time>${stamp(r.date)}</time><span>${esc(r.topic)}</span>${r.listing?'':badge(r)}</div>`;
 const title=`<h1>${esc(r.title)}</h1>`;
 const media=d.cover?picture(d.cover,'','googleHeroImg',true):d.cover_video?googleVideo(d.cover_video,16/9):'';
 const author=d.author&&!r.abstract?`<p class="googleByline">${esc(d.author)}</p>`:'';
 const report=d.report?gExternal(d.report,r.abstract?'阅读完整英文报告':'研究论文'):'';
 const byline=c==='deepmind'?by+title+author:title+by+author;
 return `<div class="readerHead gArticle ${media?'':'noMedia'}"><div>${c==='deepmind'?'':crumb}${byline}${report}${r.listing?'<p>'+orig(r)+'</p>':''}</div>${media}</div>`
}
function googleVideo(src,ratio){
 return `<video class="gFilm" style="aspect-ratio:${Number(ratio)||16/9}" controls playsinline preload="none" aria-label="原站视频" src="${esc(src)}"></video>`
}
function googleImages(d,figs){
 for(const [n,url,ratio] of d.videos||[])(figs[n]??=[]).push(googleVideo(url,ratio));
 for(const [n,url] of d.embeds||[])(figs[n]??=[]).push(gExternal(url,'观看原视频'))
}
function googleSourceLinks(data,i){
 return (data.sources||[]).filter(([n,u])=>n===i&&!u.startsWith('https://forms.gle/')).map(([,u])=>gExternal(u,u.endsWith('.pdf')||u.includes('/pdf/')?'下载论文':'原始资料')).join(' ')
}
