'use strict';
const $=selector=>document.querySelector(selector);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storage=(k,d)=>{try{return JSON.parse(localStorage.getItem('lab:'+k))??d}catch{return d}};
function keep(k,v){try{localStorage.setItem('lab:'+k,JSON.stringify(v))}catch{}}
// Apply the saved palette before the first paint, even on a direct article link.
function initialTheme(){
 const args=new URLSearchParams(location.search),chosen=args.get('theme');
 const fallback=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
 if(chosen==='light'||chosen==='dark'){
  keep('theme',chosen);args.delete('theme');
  history.replaceState(history.state,'',location.pathname+(args.size?'?'+args:'')+location.hash);
  return chosen
 }
 return storage('theme',fallback)==='dark'?'dark':'light'
}
document.documentElement.dataset.theme=initialTheme();
const paths={
 moon:'<path d="M20.7 14.25A9 9 0 0 1 9.75 3.3a9 9 0 1 0 10.95 10.95Z"/>',
 sun:'<circle cx="12" cy="12" r="4.5"/><path d="M12 1.5v2.3m0 16.4v2.3M1.5 12h2.3m16.4 0h2.3M4.6 4.6l1.6 1.6m11.6 11.6 1.6 1.6m0-14.8-1.6 1.6M6.2 17.8l-1.6 1.6"/>',
 search:'<circle cx="10" cy="10" r="7.6"/><path d="m15.5 15.5 6 6"/>',
 save:'<path d="M6 3h12v18l-6-4.4L6 21z"/>',
 back:'<path d="M21 12H3m7-7-7 7 7 7"/>',
 next:'<path d="M3 12h18m-7-7 7 7-7 7"/>',
 out:'<path d="M5 19 19 5M6 5h13v13"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h7"/>',
 list:'<path d="M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1" stroke-width="2.5"/>',
 grid:'<g fill="currentColor" stroke="none"><rect x="2" y="2" width="9" height="9" rx="2.4"/><rect x="13" y="2" width="9" height="9" rx="2.4"/><rect x="2" y="13" width="9" height="9" rx="2.4"/><rect x="13" y="13" width="9" height="9" rx="2.4"/></g>',
 switch:'<path d="M3 8h17l-5-5m6 13H4l5 5"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',arrow:'<path d="m6 9 6 6 6-6"/>',
 share:'<path d="m8 12 4.5-4.5a4.6 4.6 0 1 1 6.5 6.5l-3 3M16 12l-4.5 4.5A4.6 4.6 0 1 1 5 10l3-3" stroke-width="2"/>',
 book:'<path d="M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20"/>',
 down:'<path d="M12 3v12l-5-5m5 5 5-5M3 16v4h18v-4"/>',
 web:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
 table:'<path d="m3 7 18 10M3 17 21 7"/><g fill="currentColor"><circle cx="3" cy="7" r="1.5"/><circle cx="21" cy="17" r="1.5"/><circle cx="3" cy="17" r="1.5"/><circle cx="21" cy="7" r="1.5"/><circle cx="12" cy="12" r="2"/></g>'
};
const icon=(name,w=18)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
function logo(name){
 const [box,curves]=pages.logos[name];
 return `<svg class="mark mark-${name}" aria-hidden="true" fill="currentColor" viewBox="${esc(box)}">${curves.map(d=>' <path d="'+esc(d)+'"/>').join('')}</svg>`
}
const info=r=>pages.articles[r.id]||{};
function picture(src,label='',cls='',eager=false,ratio=0){
 if(!src)return '';
 const dim=Number(ratio)>0?'style="aspect-ratio:'+Number(ratio)+'"':'';
 return `<span class="photo ${cls}" ${dim}><img src="${esc(src)}" alt="${esc(label)}" referrerpolicy="no-referrer" loading="${eager?'eager':'lazy'}" decoding="async" draggable="false"></span>`
}
function cover(r,cls='',eager=false){
 return picture(info(r).cover,'',cls,eager)
}
document.addEventListener('error',event=>{
 const el=event.target;
 if(el.matches?.('.photo img'))el.parentElement.classList.add('unavailable')
},true);
function tip(message){
 $('#toast').textContent=message;$('#toast').classList.add('on');clearTimeout(tip.timer);
 tip.timer=setTimeout(()=>$('#toast').classList.remove('on'),2200)
}
const labels={anthropic:'Anthropic',openai:'OpenAI',google:'Google',fields:'跨领域选读'};
const cats={'company-announcements':'公司',research:'研究','product-releases':'产品','safety-alignment':'安全与对齐',engineering:'工程',science:'科学',security:'信息安全','intelligence-age':'智能时代','global-affairs':'全球事务','ai-adoption':'AI 采用','applied-ai':'应用 AI','':'全部'};
function stamp(d){if(!d)return '';if(d.length===7)return d.slice(0,4)+'年'+Number(d.slice(5))+'月';const [y,m,day]=d.split('-');return y+'年'+Number(m)+'月'+Number(day)+'日'}
const urlOf=r=>'#read/'+r.id;
const getMeta=()=>new URLSearchParams(location.hash.split('?')[1]||'');
const good=r=>r.excerpt?'节选与导读':r.listing?'仅目录':r.ready?(r.skipped?'有删节':'已直译'):r.done?'翻译中':'待翻译';
function orig(r){
 return `<a rel="noopener noreferrer" target="_blank" href="${esc(r.url)}">英文原文 ${icon('out',13)}</a>`+(r.zh?`<a rel="noopener noreferrer" target="_blank" href="${esc(r.zh)}">官方中文页 ${icon('out',13)}</a>`:'')
}
function saveBtn(r){
 const marked=saved.includes(r.id),label=marked?'取消收藏':'收藏文章';
 return `<button type="button" class="save ${marked?'marked':''}" data-save="${r.id}" title="${label}" aria-label="${label}" aria-pressed="${marked}">${icon('save',17)}</button>`
}
function menu(title,html,cls='',label=''){
 return `<details class="dropdown ${cls}"><summary ${label?'aria-label="'+esc(label)+'"':''}>${title}</summary><div class="panel">${html}</div></details>`
}
function privateMenu(){
 const items=library.filter(r=>r.site===active);
 return `<small>本地中文版 · ${items.filter(r=>r.ready).length} / ${items.length} 篇可读</small>
 ${active==='anthropic'?'<a class="smallnav" href="#anthropic">新闻</a><a class="smallnav" href="#anthropic?section=research">研究</a><a class="smallnav" href="#anthropic?section=engineering">工程</a>':''}
 <button data-search>搜索文章 <span>⌘ K</span></button>
 <a href="#${active}?view=all">全部文章</a><a href="#${active}?view=ready">中文直译</a>
 <a href="#classics">往期精选 ${icon('book',16)}</a>
 <a href="#saved" class="navSave">我的收藏 ${icon('save',16)}</a>
 ${switchSites()}
 <a href="#about">收录说明</a>`
}
function switchSites(){
 return Object.keys(labels).filter(key=>key!==active).map(key=>`<a href="#${key}" class="swap">切换至 ${labels[key]} ${icon('switch',16)}</a>`).join('')
}
function bar(){
 const a=active==='anthropic',arrow=icon('arrow',14);
 document.documentElement.dataset.site=active;
 document.documentElement.dataset.field='';
 const brand=active==='fields'?'<a href="#fields" class="brand">跨领域选读</a>':active==='google'?googleBrand():`<a class="brand" href="#${active}" aria-label="${labels[active]} 文章首页">${logo(active)}${a?logo('small'):''}</a>`;
 const hamb=menu(icon('menu',18),privateMenu(),'hamb right','私人阅读菜单');
 const empty=(label,cls='')=>`<span class="inactive ${cls}" aria-disabled="true">${label}</span>`;
 const sub=(t,p)=>`<a href="#anthropic?section=${p}">${t}</a>`;
 const topic=t=>`<a href="#anthropic?topic=${encodeURIComponent(t)}">${t}</a>`;
 const drop=(name,content,cls='')=>menu(name+arrow,content,'navdrop '+cls);
 const research=sub('研究总览','research')+sub('工程','engineering')+['科学','对齐','经济学','前沿红队','可解释性','社会影响','对齐研究博客'].map(topic).join('');
 const left=`<a href="#anthropic" class="newslink">新闻</a>${drop('研究',research)}${drop('政策',topic('政策')+topic('安全'))}${drop('承诺',topic('安全防护')+topic('对齐')+topic('前沿红队'))}`;
 const navA=`<nav class="left">${left}</nav>${brand}<nav class="right">${drop('公司',topic('公告')+topic('合作')+topic('产品'),'company right')}${empty('试用 Claude'+arrow,'trial')}<button aria-label="搜索文章" class="glass" data-search>${icon('search',18)}</button>${hamb}</nav>`;
 const navO=`${brand}<nav class="oleft">${[['研究','research'],['产品','product-releases'],['企业','ai-adoption'],['开发人员','engineering'],['公司','company-announcements']].map(([k,v])=>' <a href="#openai?cat='+v+'">'+k+'</a>').join('')}${empty('基金会')}</nav><nav class="oright">${empty('登录 '+arrow,'login')}${empty('试用 ChatGPT '+icon('out',14),'trial')}${hamb}</nav>`;
 $('#mast').innerHTML=`<header class="wrap sitehead">${active==='fields'?fieldBar(hamb):active==='google'?googleBar(hamb):a?navA:navO}</header>`;
 const tools=`<a href="#classics">往期精选</a><a href="#${active}?view=all">全部文章</a><a href="#${active}?view=ready">中文直译</a><a href="#saved">我的收藏</a>${switchSites()}<a href="/articles.json" download="文章网址.json">下载网址</a><a href="#about">非官方私人阅读版</a>`;
 const footerA=`${!current&&!['#about','#classics','#saved'].includes(location.hash.split('?')[0])?'<div class="press"><div class="wrap"><h2>联系我们或下载媒体资料包</h2><div><span>媒体联络<small>press@anthropic.com</small></span><span>支持<small>如何获得支持</small></span><span>媒体素材<small>下载媒体资料包</small></span></div></div></div>':''}
 <div class="wrap afoot"><div>${brand}</div><div>${[['研究',research],['政策',topic('政策')],['承诺',topic('安全防护')],['公司',topic('公告')+topic('合作')],['产品',topic('产品')],['模型',topic('模型')],['解决方案',topic('合作')],['帮助与安全',topic('安全')],['条款与政策',topic('政策')]].map(([k,v])=>'<details><summary>'+k+arrow+'</summary><div>'+v+'</div></details>').join('')}</div>
 <div class="copyright">© 2026 Anthropic PBC</div><div class="mission"><div><b>我们的使命</b><p>${esc(pages.copy[64].replace(/^我们的使命。/,''))}</p></div><div><b>登录</b><p>Claude.ai ↗</p><p>Claude 控制台 ↗</p></div></div></div>`;
 const columns=[
 [['研究','研究索引','研究概览','经济研究'],['最新进展','GPT-6.3 Astra','GPT-6.2','GPT-6.1 Sol','GPT-6 Astra'],['安全','部署安全 ↗','安全与隐私','信任与透明度']],
 [['产品','ChatGPT ↗','ChatGPT Business ↗','ChatGPT Enterprise ↗','ChatGPT 教育版 ↗','Codex','dot ↗','发布说明'],['API 平台','概览','API 登录 ↗','文档 ↗']],
 [['企业','概览','解决方案','资源','插件','客户案例','合作伙伴网络','联系销售团队'],['开发者','应用 SDK ↗','开放模型 ↗','文档 ↗','资源 ↗','开发者论坛 ↗']],
 [['公司','关于我们','我们的宪章','工作机会','新闻'],['支持','帮助中心 ↗','OpenAI 服务状态 ↗']],
 [['更多','客户案例','Academy','Supply Co.','直播','播客','RSS'],['条款与政策','使用条款','隐私政策','其他政策']]
 ];
 const footerO=`<div class="wrap ofoot">${columns.map(col=>'<div>'+col.map(([title,...links])=>'<section><h3>'+title+'</h3>'+links.map(t=>t==='新闻'?'<a href="#openai">新闻</a>':t.startsWith('研究')?'<a href="#openai?cat=research">'+t+'</a>':'<span>'+t+'</span>').join('')+'</section>').join('')+'</div>').join('')}</div><div class="wrap legal"><span></span><span>OpenAI © 2015–2026　<u>管理 Cookie</u></span><span>${icon('web',15)} 中文　中国</span></div>`;
 $('#foot').innerHTML=(active==='fields'?'<div class="wrap googleFoot">'+fieldNav()+'</div>':active==='google'?googleFooter():a?footerA:footerO)+'<div class="wrap colophon">'+tools+'</div>';
}
