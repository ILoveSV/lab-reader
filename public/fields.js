'use strict';

function fieldKey(){
 const c=current?idx.get(current)?.channel:getParam('channel');
 return Object.hasOwn(pages.fields,c)?c:''
}
const fieldURL=c=>c?'#fields?channel='+c:'#fields';
const fieldLink=(c,title)=>`<a href="${fieldURL(c)}" aria-current="${fieldKey()===c?'page':'false'}">${esc(title)}</a>`;
const publisher=r=>r.site==='fields'?r.group:labels[r.site];
function fieldNav(){
 return Object.entries(pages.fields).map(([c,s])=>fieldLink(c,s.topic)).join('')
}
function fieldBar(hamb){
 document.documentElement.dataset.field=fieldKey();
 return `<a class="brand fieldBrand" href="#fields">跨领域选读</a><nav class="fieldQuick"><a href="#anthropic">Anthropic</a><a href="#openai">OpenAI</a><a href="#google">Google</a></nav><nav class="fieldTools"><button data-search aria-label="搜索文章">${icon('search',18)}<span>搜索</span></button>${hamb}</nav>`
}
function fieldGuide(){
 const rows=library.filter(r=>r.site==='fields');
 return `<div class="gSite"><a class="gList" href="#fields"><span><strong>跨领域选读</strong><small>${Object.keys(pages.fields).length} 个来源 · ${rows.filter(r=>r.ready).length} 篇译文 · ${rows.filter(r=>r.excerpt).length} 篇节选</small></span><span>进入选读 ${icon('next',16)}</span></a><a class="gFull" href="#fields?view=ready">只看译文</a></div>`
}
function fieldJump(r){
 return r.heading?`<a class="fieldJump" href="${urlOf(r)}?p=${r.jump}">${icon('book',15)}<span>直达「${esc(r.heading)}」</span></a>`:''
}
function fieldRow(r){
 return `<article class="fieldRow"><div><div class="fieldMeta">${badge(r)}<time>${stamp(r.date)}</time>${r.ready?'<span>约 '+r.mins+' 分钟</span>':''}</div><h3><a href="${urlOf(r)}">${esc(r.title)}</a></h3>${fieldJump(r)}</div>${saveBtn(r)}</article>`
}
function fieldHome(all){
 const c=fieldKey(),s=pages.fields[c];
 const ready=getParam('view')==='ready';
 const rows=all.filter(r=>(!c||r.channel===c)&&(!ready||r.ready)).sort((a,b)=>a.fieldRank-b.fieldRank);
 const channel=(id,source)=>{
  const studies=rows.filter(r=>r.channel===id);
  if(!studies.length)return '';
  return `<section class="fieldGroup" data-publication="${id}"><header><small>${esc(source.topic)}</small><h2>${fieldLink(id,source.name)}</h2><span class="fieldBrandEn">${esc(source.brand)}</span><p>${esc(source.intro)}</p><a class="fSource" href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">官网原文库 ${icon('out',14)}</a></header><div>${studies.map(fieldRow).join('')}</div></section>`
 };
 const choice=fieldURL(c);
 const title=s?s.topic:'跨领域选读';
 document.title=title+' · Lab Reader';
 return `<div class="wrap fieldIndex"><div class="fieldHead"><h1>${esc(title)}</h1><p>${rows.filter(r=>r.ready).length} 篇中文译文${ready?'':'　'+rows.filter(r=>r.excerpt).length+' 篇节选与导读'}</p></div>
 <nav class="fieldNav" aria-label="按领域浏览">${fieldLink('','全部')}${fieldNav()}</nav>
 <div class="fieldFilter"><a class="${ready?'':'chosen'}" href="${choice}">全部文章</a><a class="${ready?'chosen':''}" href="${choice+(c?'&':'?')}view=ready">只看译文</a></div>
 ${Object.entries(pages.fields).map(([id,source])=>channel(id,source)).join('')}
 ${!rows.length?'<div class="empty">这个来源目前收录了节选。<a href="'+choice+'">查看节选与导读 →</a></div>':''}</div>`
}
function fieldHeader(r){
 const d=info(r),s=pages.fields[r.channel];
 const label=r.channel==='sep'?'实质修订于 ':r.channel==='intel'?'刊期 ':'';
 const art=d.cover&&!d.figures?.some(([,src])=>src===d.cover)?picture(d.cover,'','fieldHero',true):'';
 return `<div class="readerHead fieldHeader"><div class="fieldCrumbs"><a href="#fields">跨领域选读</a>${icon('next',14)}${fieldLink(r.channel,s.topic)}</div><a class="fieldWordmark" href="${fieldURL(r.channel)}">${esc(r.group)}</a><h1>${esc(r.title)}</h1><div class="fieldByline"><span>${esc(d.author)}</span><time>${label+stamp(r.date)}</time>${badge(r)}</div>${d.scope?'<p class="fieldScope">'+esc(d.scope)+'</p>':''}${art}</div>`
}
function fieldExcerpt(r){
 const d=info(r),e=d.excerpt;
 return `<section class="fieldExcerpt"><small>英文原句与译文 · ${esc(e.position)}</small><blockquote>${esc(e.zh)}<p lang="en">${esc(e.en)}</p></blockquote><p class="fieldScope">下文为本站导读，阅读全文请打开${d.report?'原版 PDF':'原文'}。</p>
 ${e.sections.map(([pg,h,p])=>`<section><h2>${esc(h)}</h2><p>${esc(p)}</p>${pg?gExternal(d.report+'#page='+pg,'打开 PDF 第 '+pg+' 页'):''}</section>`).join('')}
 <div class="fieldSrc">${orig(r)} ${d.report?gExternal(d.report,'原版 PDF'):''}</div></section>`
}
function fieldAnnotation(r){
 const data=info(r);
 return data.editorNote?`<aside class="fieldScope fieldAnnotation"><b>本站校注</b>　${esc(data.editorNote)}${data.factLink?gExternal(data.factLink,'核对发布公告'):''}</aside>`:''
}
function fieldReferences(r){
 const links=info(r).sources||[];
 if(!links.length)return '';
 return `<details class="fieldRefs"><summary>原文中的参考链接（${links.length}）${icon('arrow',15)}</summary><ol>${links.map(([n,u])=>`<li><button data-jump="${n}">第 ${n+1} 段</button><a target="_blank" rel="noreferrer noopener" href="${esc(u)}">${esc(u.replace(/^https:\/\//,''))}</a></li>`).join('')}</ol></details>`
}
