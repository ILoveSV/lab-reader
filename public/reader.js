'use strict';
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shapes={
 search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
 save:'<path d="M6 3h12v18l-6-4.4L6 21z"/>',
 back:'<path d="M21 12H3m7-7-7 7 7 7"/>',
 next:'<path d="M3 12h18m-7-7 7 7-7 7"/>',
 out:'<path d="M5 19 19 5M6 5h13v13"/>',
 list:'<path d="M3 5h18M3 12h18M3 19h18"/>',
 tiles:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
 switch:'<path d="M3 8h17l-5-5m6 13H4l5 5"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',arrow:'<path d="m7 10 5 5 5-5"/>'
};
const icon=name=>'<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shapes[name]+'</svg>';
const storage=(k,d)=>{try{return JSON.parse(localStorage.getItem('lab:'+k))??d}catch{return d}};
function keep(k,v){try{localStorage.setItem('lab:'+k,JSON.stringify(v))}catch{}}
let library=[],idx=new Map(), active='anthropic', current='',seq=0,doc=null,mode='zh',fontSize=storage('font',19),saved=storage('saved',[]),places=storage('places',{}),screen=0;
const labels={anthropic:'Anthropic',openai:'OpenAI'};
const dates=['2026-12','2026-11','2026-10','2026-09','2026-08','2026-07','2026-06'];
const homeFilm={anthropic:['piloting-a-speed-limit','components-of-agent-memory','automated-researchers-mitigate-alignment-failures','ai-changing-ai-research'],openai:['preserving-human-understanding','human-oversight-of-ai-research','research-acceleration-view-inside-openai','how-we-built-intelligent-ui']};
function stamp(d){const [y,m,day]=d.split('-');return y+'年'+Number(m)+'月'+Number(day)+'日'}
const urlOf=r=>'#read/'+r.id;
const getMeta=()=>new URLSearchParams(location.hash.split('?')[1]||'');
const good=r=>r.listing?'仅目录':r.ready?(r.skipped?'有删节':'已直译'):r.done?'翻译中':'待翻译';
const status=r=>'<span class="state '+(r.ready&&!r.skipped?'ready':r.done?'part':'')+'">'+good(r)+'</span>';
function orig(r){return '<a class="ext" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">英文原文 '+icon('out')+'</a>'+(r.zh?'<a class="ext" href="'+esc(r.zh)+'" target="_blank" rel="noopener noreferrer">官方中文页 '+icon('out')+'</a>':'')}
function tip(message){$('#toast').textContent=message;$('#toast').classList.add('on');clearTimeout(tip.timer);tip.timer=setTimeout(()=>$('#toast').classList.remove('on'),2100)}
function art(r,hint=''){return '<canvas data-art="'+r.id+'" data-site="'+r.site+'" data-special="'+hint+'" width="960" height="600" aria-hidden="true"></canvas>'}
function saveBtn(r){return '<button class="icon save '+(saved.includes(r.id)?'marked':'')+'" data-save="'+r.id+'" title="'+(saved.includes(r.id)?'取消收藏':'收藏文章')+'" aria-label="'+(saved.includes(r.id)?'取消收藏':'收藏文章')+'" aria-pressed="'+saved.includes(r.id)+'">'+icon('save')+'</button>'}
function bar(){
 const isA=active==='anthropic',other=isA?'openai':'anthropic';
 document.documentElement.dataset.site=active;
 $('#mast').innerHTML='<header><div class="headerin"><a class="brand" href="#'+active+'">'+(isA?'ANTHROPIC':'OpenAI')+'</a><span class="badge">私人中文版</span><nav><a href="#'+active+'" class="navHome">全部文章</a><a href="#'+active+'?view=ready">中文直译</a><a href="#'+active+'?view=saved" class="navSave">'+icon('save')+'<span>收藏</span></a></nav><button class="icon glass" aria-label="搜索文章" data-search>'+icon('search')+'</button><a href="#'+other+'" class="swap" title="切换至 '+labels[other]+'">'+labels[other]+icon('switch')+'</a></div></header>';
 $('#foot').innerHTML='<div><span>个人阅读项目 · 非官方</span><span>2026.06.26 — 2026.12.26</span><a href="/articles.json" download="文章网址.json">下载网址目录 ↓</a><a href="#about">收录说明</a><button data-top>回到顶部 ↑</button></div>';
}
function change(key,value,replace=false){
 const q=getMeta();if(value)q.set(key,value);else q.delete(key);
 if(key!=='n')q.delete('n');
 let s='#'+active+(q.size?'?'+q:'');
 if(replace){history.replaceState(history.state,'',s);home(false)}else if(location.hash!==s){changing=true;location.hash=s}
}
function row(r,showSite=false){
 return '<div class="row"><a class="rowlink" href="'+urlOf(r)+'"><time>'+stamp(r.date)+'</time><span class="topic">'+esc(showSite?labels[r.site]:r.topic)+'</span><span class="rowtitle">'+esc(r.title)+'</span>'+status(r)+'</a>'+saveBtn(r)+'</div>'
}
function tile(r,n=0,hero=false){
 const hint=hero?['one','two','three'][n]:'';
 return '<div class="tile"><a href="'+urlOf(r)+'">'+art(r,hint)+'<h3>'+esc(r.title)+'</h3></a><div class="tilemeta"><b>'+esc(r.topic)+'</b><time>'+stamp(r.date)+'</time>'+status(r)+saveBtn(r)+'</div></div>'
}
function lead(picks){
 if(!picks.length)return '';
 if(active==='openai')return '<section class="featured openfeatured">'+picks.slice(0,3).map((r,n)=>tile(r,n,true)).join('')+'</section>';
 const r=picks[screen%picks.length];
 return '<section class="featured lead"><a class="leadArt" href="'+urlOf(r)+'">'+art(r,screen===0?'lead':'')+'</a><div class="leadText"><div class="eyebrow">'+esc(r.topic)+'<span>／</span>'+stamp(r.date)+'</div><a class="leadName" href="'+urlOf(r)+'"><h2>'+esc(r.title)+'</h2></a><div class="leadLink"><a href="'+urlOf(r)+'">阅读全文 '+icon('next')+'</a>'+status(r)+'</div>'+(picks.length>1?'<div class="arrows"><button data-rotate="-1" aria-label="上一条精选">'+icon('back')+'</button><span>'+String(screen%picks.length+1).padStart(2,'0')+' / '+String(picks.length).padStart(2,'0')+'</span><button data-rotate="1" aria-label="下一条精选">'+icon('next')+'</button></div>':'')+'</div></section>'
}
function select(key,label,values,current){
 return '<label class="select"><select aria-label="'+label+'" data-param="'+key+'"><option value="">'+label+'</option>'+values.map(([k,v])=>'<option value="'+k+'" '+(k===current?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select>'+icon('arrow')+'</label>'
}
let changing=false;
function home(reset=true){
 const isA=active==='anthropic',q=getMeta(),view=q.get('view'),group=q.get('group'),month=q.get('month'),tag=q.get('tag'),layout=q.get('layout')||(isA?'list':'grid'),ready=view==='ready',favorites=view==='saved',filtering=!!(view||group||month||tag);
 const all=library.filter(r=>r.site===active),base=favorites?library.filter(r=>saved.includes(r.id)):all;
 const readycount=all.filter(r=>r.ready).length;
 let records=base.filter(r=>(!group||r.group===group)&&(!month||r.date.startsWith(month))&&(!tag||r.tags.includes(tag))&&(!ready||r.ready));
 if(view==='unfinished')records=records.filter(r=>!r.ready);
 if(q.get('order')==='old')records.reverse();
 const title=favorites?'我的收藏':ready?'中文直译':view==='unfinished'?'翻译进度':isA?'新闻与研究':'最新消息';
 const picks=homeFilm[active].map(s=>all.find(x=>x.slug===s)).filter(r=>r&&r.ready);
 for(const r of all)if(r.ready&&!picks.includes(r)&&picks.length<4)picks.push(r);
 const groups=['全部','研究','产品','工程','安全','公司','应用','科学','政策'].filter(i=>i==='全部'||base.some(r=>r.group===i));
 const limit=Math.min(Number(q.get('n'))||18,records.length);
 const tools=select('month','所有月份',dates.map(d=>[d,Number(d.slice(-2))+' 月']),month)+select('tag','研究专题',['智能体','递归自我改进','开发'].map(k=>[k,k]),tag)+select('order','最新发布',[['old','最早发布']],q.get('order'))+'<button class="icon" data-layout="'+(layout==='grid'?'list':'grid')+'" aria-label="'+(layout==='grid'?'切换到列表':'切换到网格')+'">'+icon(layout==='grid'?'list':'tiles')+'</button>';
 const cards=layout==='grid'?'<div class="grid">'+records.slice(0,limit).map(r=>tile(r)).join('')+'</div>':'<div class="table">'+records.slice(0,limit).map(r=>row(r,favorites)).join('')+'</div>';
 document.title=title+' · '+labels[active]+' 私人中文版';
 $('#main').innerHTML='<div class="wrap page"><div class="pageTitle"><h1>'+title+'</h1><div class="numbers"><a href="#'+active+'?view=ready">'+readycount+' 篇可读</a><span>/</span><a href="#'+active+'">'+all.length+' 篇收录</a></div></div>'+(!filtering?lead(picks):'')+'<section class="articles" id="archive"><div class="line"><div class="filters">'+groups.map(g=>'<button data-group="'+(g==='全部'?'':g)+'" class="'+((group||'全部')===g?'selected':'')+'">'+g+'</button>').join('')+'</div><div class="tools">'+tools+'</div></div><div class="legend"><span>共 '+records.length+' 篇'+(favorites?' · 两个网站':'')+'</span>'+(filtering?'<a href="#'+active+'">清除筛选 ×</a>':'<a href="#'+active+'?view=ready">只看中文直译 '+icon('next')+'</a>')+'</div>'+(records.length?cards:'<div class="empty"><p>'+(favorites?'收藏后可在这里继续阅读。':'没有符合条件的文章。')+'</p><a href="#'+active+'">查看全部文章</a></div>')+(records.length>limit?'<div class="more"><button data-more="'+(limit+24)+'">加载更多 ↓</button></div>':'')+'</section></div>';
 renderArt(); if(reset)scrollTo(0,0)
}
function controls(r){
 if(!r.done)return '<div class="readingtools"><button data-mode="'+(mode==='en'?'pending':'en')+'">'+(mode==='en'?'收起英文原稿':'查看英文原稿')+'</button><span></span>'+saveBtn(r)+'</div>';
 if(!doc.english)return '<div class="readingtools"><span>中文直译</span><button data-font="-1" aria-label="缩小字号">A−</button><button data-font="1" aria-label="增大字号">A+</button>'+saveBtn(r)+'</div>';
 return '<div class="readingtools">'+(r.done?'<button data-mode="zh" class="'+(mode==='zh'?'chosen':'')+'">中文</button><button data-mode="both" class="'+(mode==='both'?'chosen':'')+'">对照</button>':'')+'<button data-mode="en" class="'+(mode==='en'?'chosen':'')+'">原文</button><span></span><button data-font="-1" aria-label="缩小字号">A−</button><button data-font="1" aria-label="增大字号">A+</button>'+saveBtn(r)+'</div>'
}
function renderText(r){
 const records=doc.blocks, en=mode==='en',shown=en?records:records.slice(0,r.done);
 const toc=[],content=[];
 for(const [i,[type,ch,orig]]of shown.entries()){
  let text=en?orig:ch;
  if(!text)continue;
  const tag={h:'h2',li:'p',tr:'p',code:'pre',quote:'blockquote',caption:'small'}[type]||'p';
  const metric = type==='p'&&orig.length<32&&/^[+−~<>≈$]?\d[\d,.–~+xKMB%×\s$]*$/i.test(orig);
  const id='para'+i;
  if(type==='h'&&text.length<160)toc.push('<a data-jump="'+i+'" href="#'+id+'">'+esc(text)+'</a>');
  const twin=mode==='both'&&ch!==orig?'<p lang="en" class="parallel">'+esc(orig)+'</p>':'';
  content.push('<div class="piece '+(metric?'metric':type)+'" id="'+id+'"><'+tag+'>'+esc(text)+'</'+tag+'>'+twin+'</div>')
 }
 const remainder=r.ready||en||!r.done?'':'<div class="notice">已译到第 '+r.done+' 段，共 '+r.count+' 段。<button data-mode="en">查看英文原文</button></div>';
 $('#toolbar').innerHTML=controls(r);
 $('#chapters').innerHTML=toc.length?'<b>目录</b>'+toc.join(''):'';
 $('#copy').lang=en?'en':'zh-Hans';$('#copy').style.fontSize=fontSize+'px';
 $('#copy').innerHTML=content.join('')+remainder;
}
async function article(r,t){
 $('#main').innerHTML='<p class="loading">正在打开文章…</p>';
 let res=await fetch('/api/read/'+r.id);
 if(t!==seq)return;
 doc=res.ok?await res.json():null;
 if(doc){Object.assign(r,{ready:doc.ready,done:doc.done,count:doc.count,skipped:doc.skipped})}
 const next=library.filter(x=>x.ready&&x.id!==r.id&&x.site===r.site).sort((a,b)=>Number(b.group===r.group)-Number(a.group===r.group)).slice(0,2);
 document.title=r.title+' · '+labels[r.site];
 const head='<a class="back" href="#'+r.site+'" data-back>'+icon('back')+labels[r.site]+'</a><div class="readerHead"><div class="eyebrow">'+esc(r.topic)+'<span>／</span>'+stamp(r.date)+'</div><h1>'+esc(r.title)+'</h1><div class="credits">'+status(r)+'<span>约 '+r.mins+' 分钟</span>'+orig(r)+'</div></div>';
 mode=r.done?'zh':'pending';
 $('#main').innerHTML='<div class="wrap reader">'+head+'<div class="columns"><aside id="chapters"></aside><article><div id="toolbar"></div>'+(r.skipped?'<p class="note">本篇有 '+r.skipped+' 个段落未译，已在原位置标出。</p>':'')+(r.short?'<p class="note">原页文字较短，演示、附件或完整报告请在原站查看。</p>':'')+(r.listing?'':!r.done?'<div class="notice">这篇还在直译队列中。'+(r.zh?'<a href="'+esc(r.zh)+'" target="_blank" rel="noopener noreferrer">查看官方中文页 ↗</a>':'')+' <a href="#'+active+'?view=ready">先读已完成的译文 →</a></div>':'')+'<div id="copy"></div><div class="end"><span>来源 · '+labels[r.site]+'</span>'+orig(r)+'</div></article></div>'+(next.length?'<div class="related"><h2>继续阅读</h2>'+next.map(x=>row(x)).join('')+'</div>':'')+'</div>';
 if(doc)renderText(r);else if(r.listing)$('#copy').innerHTML='<p>此篇仅列出标题和原始网址，不提供密码学弱点研究的技术正文。</p>';else $('#copy').innerHTML='<p>本机尚未导入这篇文章的原稿。请通过上方链接阅读。</p>';
 scrollTo(0,0);
 if(places[r.id]>0&&doc&&places[r.id]<r.done){
  const btn=document.createElement('button');btn.className='resume';btn.dataset.jump=places[r.id];btn.textContent='接着上次读到的地方 ↓';$('.readerHead').append(btn)
 }
}
function about(){
 $('#main').innerHTML='<div class="wrap about"><h1>收录说明</h1><p>这是仅供个人阅读的独立中文站。时间范围为 2026 年 6 月 26 日至 12 月 26 日，依据原站发布日期。</p><p>收录 <a href="https://openai.com/news/rss.xml">OpenAI 新闻订阅</a> 中的文章、案例、公告和演示页面，排除了报名表。Anthropic 依据<a href="https://www.anthropic.com/news">新闻</a>、<a href="https://www.anthropic.com/research">研究</a>、<a href="https://www.anthropic.com/engineering">工程</a>、<a href="https://www.anthropic.com/institute">研究院</a>及<a href="https://alignment.anthropic.com/">对齐博客</a>目录收录，并用站点地图复核。</p><p>“已直译”表示子代理已根据本地英文原稿逐段翻完提取到的文字。“有删节”标在未译部分及该文标题旁。“翻译中”可阅读已译部分。“待翻译”提供英文原稿与可用的官方中文链接。译名及译文均非官方版本。短说明、嵌入式视频、交互图表、数学排版、脚注和外链附件请结合原页查阅。</p><p>页面设计参考两家官网，封面图案由本站在本机绘制。阅读进度和收藏保存在当前浏览器。本站不代表两家公司。</p><a href="#'+active+'">返回阅读站 →</a></div>';scrollTo(0,0)
}
let loadId=0;
async function route(){
 const version=++seq,[kind,id]=location.hash.slice(1).split('?')[0].split('/');
 const old=current;current=kind==='read'&&idx.has(id)?id:'';
 active=current?idx.get(id).site:labels[kind]?kind:active;
 $('#progress').style.width='0';bar();screen=0;
 if(current){await article(idx.get(current),version)}
 else if(kind==='about')about();
 else{
   home();if(old&&history.state?.y)requestAnimationFrame(()=>scrollTo(0,history.state.y));
   if(changing){changing=false;if(!getMeta().has('group')&&!getMeta().has('month')&&!getMeta().has('tag'))scrollTo(0,0)}
 }
}
function showFind(){
 $('#finder').showModal();$('#query').value='';$('#query').focus();lookup()
}
async function lookup(){
 const num=++loadId;const q=$('#query').value.trim();
 let list=q?library.filter(r=>[r.title,r.en,r.topic,...r.tags].join(' ').toLowerCase().includes(q.toLowerCase())):library.filter(r=>r.ready).slice(0,8);
 const show=(caption,items)=>$('#results').innerHTML='<p>'+esc(caption)+'</p>'+items.slice(0,75).map(r=>'<a href="'+urlOf(r)+'"><span>'+labels[r.site]+' · '+stamp(r.date)+' · '+good(r)+'</span><strong>'+esc(r.title)+'</strong></a>').join('');
 show(q?'搜索全文中…':'可直接阅读',list);
 if(q){const ids=await fetch('/api/search?q='+encodeURIComponent(q)).then(r=>r.json());if(num!==loadId)return;
 const seen=new Set(list.map(r=>r.id));list=list.concat(ids.filter(id=>!seen.has(id)).map(id=>idx.get(id)));
 show('找到 '+list.length+' 篇文章'+(list.length>75?'，显示前 75 篇':''),list)}
}
$('#glass').innerHTML=icon('search');
$('#searchform').onsubmit=e=>{e.preventDefault();$('#results a')?.click()};
$('#close').onclick=()=>$('#finder').close();
$('#query').oninput=()=>{clearTimeout(lookup.timer);lookup.timer=setTimeout(lookup,220)};
window.addEventListener('keydown',e=>{if(((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'||e.key==='/')&&!$('#finder').open){e.preventDefault();showFind()}});
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');if(!b)return;
 const d=b.dataset;
 if(b.closest('#results'))$('#finder').close();
 if(b.matches('a[href^="#read/"]')&&!current)history.replaceState({y:scrollY},'');
 if('back'in d&&history.state?.from){e.preventDefault();history.back();return}
 if(d.save){
   saved=saved.includes(d.save)?saved.filter(id=>id!==d.save):[d.save,...saved];keep('saved',saved);
   document.querySelectorAll('[data-save="'+d.save+'"]').forEach(a=>a.outerHTML=saveBtn(idx.get(d.save)));
   if(!current&&getMeta().get('view')==='saved')home(false);
   tip(saved.includes(d.save)?'已收藏':'已取消收藏')
 }else if('search'in d)showFind();
 else if('group'in d)change('group',d.group);
 else if(d.rotate){const num=Math.min(4,library.filter(x=>x.site===active&&x.ready).length);screen=(screen+Number(d.rotate)+num)%num;home(false)}
 else if(d.more)change('n',d.more,true);
 else if(d.layout)change('layout',d.layout,true);
 else if('top'in d)scrollTo({top:0,behavior:'smooth'});
 else if('jump'in d){e.preventDefault();$('#para'+d.jump)?.scrollIntoView({behavior:'smooth'});$('.resume')?.remove()}
 else if(d.mode||d.font){
   const first=[...document.querySelectorAll('.piece')].find(n=>n.getBoundingClientRect().bottom>=100);
   let before=first?.getBoundingClientRect().top;
   if(d.font){fontSize=Math.max(15,Math.min(27,fontSize+Number(d.font)));keep('font',fontSize)}
   if(d.mode)mode=d.mode;
   renderText(idx.get(current));const after=first&&document.getElementById(first.id);if(after)scrollBy(0,after.getBoundingClientRect().top-before);else scrollTo(0,0)
 }
});
document.addEventListener('change',e=>{if(e.target.dataset.param)change(e.target.dataset.param,e.target.value)});
window.addEventListener('scroll',()=>{
 if(!current||!$('#copy'))return;
 $('#progress').style.width=Math.min(100,100*scrollY/Math.max(1,$('#copy').getBoundingClientRect().bottom+scrollY-innerHeight))+'%';
 clearTimeout(route.timer);route.timer=setTimeout(()=>{
   if(!current||scrollY<210)return;
   const node=[...document.querySelectorAll('.piece')].find(el=>el.getBoundingClientRect().bottom>135);
   if(node){places[current]=Number(node.id.slice(4));keep('places',places)}
 },275)
},{passive:true});
async function refresh(){
 const data=await fetch('/api/library').then(r=>r.json());
 const prev=library.map(r=>r.done).join();
 library=data;idx=new Map(data.map(r=>[r.id,r]));
 if(current&&doc&&idx.get(current)?.done>doc.done&&!$('.reload')){
   const b=document.createElement('button');b.className='reload';b.textContent='新译文已到，点击继续阅读';b.onclick=()=>location.reload();$('#toolbar')?.append(b)
 }
 if(!prev){window.addEventListener('hashchange',event=>{
   if(location.hash.startsWith('#read/')&&!event.oldURL.includes('#read/'))history.replaceState({from:event.oldURL},'');route()
 });route()}
 else if(prev!==library.map(r=>r.done).join()&&!current&&!location.hash.startsWith('#about')&&!$('#finder').open&&scrollY<80)home(false)
}
history.scrollRestoration='manual';
refresh().catch(()=>{$('#main').innerHTML='<p class="loading">连接本地服务失败，请重新打开启动阅读站。</p>'});
setInterval(()=>{if(!document.hidden)refresh().catch(()=>{})},30000);
