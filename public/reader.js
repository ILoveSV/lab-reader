'use strict';
let pages,library=[],idx=new Map(),active='anthropic',current='',seq=0,doc=null,mode='zh',fontDelta=storage('delta',0),saved=[],places=storage('places',{}),screen=0,track=0,loadId=0,slideSet=[];
const usingA=()=>active==='anthropic';
const slug=name=>library.find(r=>r.slug===name&&r.site===active);
const viewNames={full:'已译 · 无删节',all:'全部文章',saved:'我的收藏',ready:'中文直译',pending:'待翻译'};
const names={news:'新闻',research:'研究',engineering:'工程'};
const teams=['对齐','经济学','工程','前沿红队','可解释性','社会影响','科学'];
const summary=r=>pages.copy[info(r).summary]||r.blurb||'';
const getParam=k=>getMeta().get(k)||'';
function linkWith(changes={}){
 const q=getMeta();if(!('n' in changes))q.delete('n');
 for(const [k,v]of Object.entries(changes)){if(v)q.set(k,v);else q.delete(k)}
 return '#'+active+(q.size?'?'+q:'')
}
function change(key,val){
 const target=linkWith({[key]:val});
 history.replaceState(history.state,'',target);home()
}
function options(key,values,label){
 return `<label>${label}<select data-param="${key}" aria-label="${label}"><option value="">全部</option>${values.map(v=>`<option value="${esc(v)}" ${v===getParam(key)?'selected':''}>${esc(viewNames[v]||v)}</option>`).join('')}</select></label>`
}
function filters(rows){
 const dates=[...new Set(rows.map(r=>r.date.slice(0,7)))].sort().reverse();
 const tags=[...new Set(rows.flatMap(r=>r.tags))],topics=[...new Set(rows.map(r=>r.topic))];
 return menu('筛选'+(usingA()?icon('arrow',15):''),options('month',dates,'月份')+options('topic',topics,'栏目')+options('tag',tags,'专题')+options('view',['ready','full','saved','pending'],'阅读状态')+`<a href="#${active}">清除筛选</a>`,'filter '+(usingA()?'':'right'))
}
function sorter(){
 return menu((usingA()?(getParam('order')==='old'?'最早发布':'最新发布')+icon('arrow',15):'排序'),'<button data-order="">最新发布</button><button data-order="old">最早发布</button><button data-order="mins">阅读时间从短到长</button>','sort right')
}
function layoutOptions(grid){
 return `<span class="layouts"><button aria-label="网格视图" data-layout="grid" aria-pressed="${grid}">${icon('grid',16)}</button><button aria-label="列表视图" data-layout="list" aria-pressed="${!grid}">${icon('list',16)}</button></span>`
}
function filtered(items){
 const {cat,view,group,month,topic,tag,order,kind,keyword,subject}=Object.fromEntries(getMeta());
 let rows=items.filter(r=>(!view||view==='all'||(view==='full'?r.ready&&!r.skipped:view==='ready'?r.ready:view==='listing'?r.listing:view==='pending'?!r.ready:saved.includes(r.id)))&&(!group||r.group===group)&&(!tag||r.tags.includes(tag))&&(!month||r.date.startsWith(month))&&(!topic||r.topic===topic)&&(!subject||info(r).topics?.includes(subject))&&
 (!kind||(kind==='product'?['模型','产品'].includes(r.topic):!['模型','产品'].includes(r.topic)))&&
 (!keyword||[r.title,r.en,summary(r)].join(' ').toLowerCase().includes(keyword.toLowerCase()))&&
 (!cat||info(r).topics?.includes(cat)||pages.order[cat]?.includes(r.id)||cats[cat]===r.topic||(cat==='security'&&r.topic==='安全')||(cat==='ai-adoption'&&r.topic==='AI 应用')||(cat==='applied-ai'&&r.topic==='应用研究')));
 if(order==='old')rows.reverse();if(order==='mins')rows.sort((a,b)=>a.mins-b.mins);
 return rows
}
function ordered(items,key){
 const ids=pages.order[key]||[],set=new Set(items.map(r=>r.id));
 return ids.filter(id=>set.has(id)).map(id=>idx.get(id)).concat(items.filter(r=>!ids.includes(r.id)))
}
function dots(r){
 if(!r.id)return '<span class="dots">···</span>';
 return menu('···',`<small>${good(r)} · 约 ${r.mins} 分钟</small><a href="${urlOf(r)}">阅读文章</a><button data-save="${r.id}">${saved.includes(r.id)?'取消收藏':'收藏文章'} ${icon('save',15)}</button>${orig(r)}`,'dots','文章选项')
}
function meta(r){
 return `<div class="meta">${dots(r)}<span>${esc(r.display||r.topic)}</span><time>${stamp(r.date)}</time>${badge(r)}</div>`
}
function featured(name,large=false,hasImage=true){
 const r=slug(name);
 if(!r)return '';
 return `<article class="feature ${large?'lead':''}">${meta(r)}<a href="${urlOf(r)}" class="leadName">${hasImage?cover(r,'wide',true):''}<h2>${esc(r.title)}</h2><p>${esc(summary(r))}</p></a></article>`
}
function topNews(){
 return `<div class="wrap newslead"><div class="dateline"><h1>最新消息</h1><time>2026年12月26日</time></div>
 <div class="newspaper">${featured('claude-opus-5-6-and-sonnet-5-6',true)}
 <div class="side first">${featured('conjectures')}${featured('joint-statement-cryptography',false,false)}</div>
 <div class="side last">${featured('aligning-claude',false,false)}${featured('updating-claudes-constitution')}</div></div></div>`
}
function arrows(n,total,kind='rotate'){
 return `<div class="arrows"><button data-${kind}="-1" aria-label="上一条">${icon('back',17)}</button><span>${String(n+1).padStart(2,'0')} / ${String(total).padStart(2,'0')}</span><button data-${kind}="1" aria-label="下一条">${icon('next',17)}</button></div>`
}
function slides(section){
 const stories=section==='news'?['ebola-response','econ-scenarios']:section==='engineering'?['migrating-api-to-rust','components-of-agent-memory','redesigning-source-control']:['economic-index-december-2026-report','scaling-agents','new-dwarf-planet-hidden-in-public-data','your-thoughts-on-ai'];
 slideSet=stories.map(slug).filter(Boolean);
 if(section==='news'){
   slideSet[0]={...slideSet[0],display:'专题报道'};
   for(const [i,[s,d]] of [['making-of-claude-code','02-23'],['project-deal','04-21'],['claude-on-mars','01-24']].entries()){
    const item=slug(s);
    slideSet.push({...(item||{slug:s,title:pages.topics[s]}),date:'2026-'+d,topic:i===1?'智能体':'专题报道',blurb:pages.copy[7+i],image:pages.extra[s]})
   }
 }
 const r=slideSet[screen%slideSet.length];if(!r)return '';
 const attr=r.id?'href="'+urlOf(r)+'"':'aria-disabled="true"';
 return `<section class="showcase ${section==='research'?'night':''}"><div class="wrap slider">
 <div class="slideText">${meta(r)}<a ${attr}><h2>${esc(r.title)}</h2><p>${esc(summary(r))}</p></a>
 ${section!=='research'?'<a class="subtle" '+attr+'>阅读更多 '+icon('next',15)+'</a>':''}
 ${arrows(screen,slideSet.length)}</div><a ${attr}>${picture(r.image||info(r).cover,'','wide',true)}</a></div></section>`
}
function teamMark(n){
 return pages.tracks[n]?`<span class="teamMark" style="mask-image:url('${esc(pages.tracks[n])}')"></span>`:''
}
function teamList(){
 return `<div class="teamrail"><div class="teamtrack">${teams.map((t,i)=>`<a href="#anthropic?topic=${encodeURIComponent(t)}"><div>${teamMark(i)}<div><h2>${t}</h2>${library.filter(r=>r.site==='anthropic'&&r.topic===t).length} 篇文章</div></div><p>${esc(pages.copy[[32,33,38,34,35,36,37][i]])}</p></a>`).join('')}</div>${arrows(track,7,'team')}</div>`
}
function sectionHead(s){
 return s==='news'?topNews():s==='research'?`<div class="wrap research"><h1>${esc(pages.copy[62])}</h1>${teamList()}</div>`:`<div class="wrap engineering"><h1><b>工程团队 ${teamMark(2)}</b>${esc(pages.copy[61].replace(/^工程团队/,''))}</h1></div>`
}
function row(r){
 return `<div class="row"><a class="rowlink" href="${urlOf(r)}"><b>${badge(r)}${esc(r.title)}</b>${usingA()?'<span class="rowdesc">'+esc(summary(r))+'</span>':''}<span>${esc(r.topic)}</span><time>${stamp(r.date)}</time></a>${usingA()?dots(r):saveBtn(r)}</div>`
}
function tile(r,n){
 return `<article class="tile"><a href="${urlOf(r)}">${cover(r,usingA()?'wide':'square',n<3)}<h3>${esc(pages.short?.[r.id]||r.title)}</h3></a><div class="tilemeta"><b>${esc(r.topic)}</b><time>${stamp(r.date)}</time>${badge(r)}${saveBtn(r)}</div></article>`
}
function display(rows,grid,defaultCount){
 let count=Math.max(defaultCount,Number(getParam('n'))||0);
 const list=rows.slice(0,count);
 if(!list.length)return `<p class="empty">这里还没有文章。<a href="#${active}">返回首页 →</a></p>`;
 const tablehead=usingA()?`<div class="tablehead"><div><span>标题</span><span>简介</span><span>分类</span><span>日期</span></div>${icon('table',21)}</div>`:'';
 const html=grid?'<div class="tiles">'+list.map(tile).join('')+'</div>':'<div class="table">'+tablehead+list.map(row).join('')+'</div>';
 return html+(count<rows.length?`<button class="more" data-more="${count+defaultCount}">加载更多</button>`:'')
}
function anthropic(all){
 const {section='news',view,topic,subject,kind,group,month,tag}=Object.fromEntries(getMeta());
 const generic=!!(view||topic||subject||group||month||tag),head=names[section]?section:'news';
 const key='a-'+head,lead=!generic;
 const items=generic?all:all.filter(r=>pages.order[key].includes(r.id)||(head==='news'?r.url.includes('/news/'):head==='engineering'?r.topic==='工程':!r.url.includes('/news/')));
 const rows=filtered(ordered(items,key)),grid=getParam('layout')?getParam('layout')==='grid':head!=='news'&&!generic;
 const title=viewNames[view]||topic||pages.topics[subject]||group||tag||(generic?'全部文章':'全部'+names[head]);
 const tabs=['全部','产品','公司'].map((t,i)=>{const value=['','product','company'][i];return `<button class="${value===(kind||'')?'selected':''}" data-kind="${value}">${t}</button>`}).join('');
 return `${lead?sectionHead(head)+slides(head):''}<section class="wrap archive ${lead?'':'solo'}" id="archive">
 ${head==='news'||generic?'<div class="archiveTitle"><h2>'+esc(title)+'</h2>'+(lead?'<div class="segments">'+tabs+'</div>':'')+'</div>':''}
 <div class="count">${rows.length} 篇文章</div><div class="filters">${filters(all)}<div>${sorter()}${lead&&head==='news'?'<label class="miniSearch"><input type="search" id="localq" placeholder="输入关键词…" aria-label="搜索新闻" value="'+esc(getParam('keyword'))+'">'+icon('search',15)+'</label>':layoutOptions(grid)}</div></div>
 <div id="collection">${display(rows,grid,24)}</div></section>${head==='engineering'&&lead?'<section class="wrap discover"><h2>探索其他研究团队</h2>'+teamList()+'</section>':''}`
}
function openai(all){
 const cat=getParam('cat'),view=getParam('view'),group=getParam('group'),grid=getParam('layout')!=='list';
 const title=viewNames[view]||getParam('topic')||group||cats[cat]||'全部';
 const rows=filtered(ordered(all,cat||'openai'));
 return `<div class="wrap openhome"><h1>${esc(title)}</h1><div class="openbar"><nav class="categories">${Object.entries(cats).map(([k,t])=>`<a href="#openai${k?'?cat='+k:''}" aria-current="${k===cat&&!view?'page':'false'}" title="${esc(t)}">${k==='safety-alignment'?'安全':k==='security'?'信息安全':esc(t)}</a>`).join('')}</nav>
 <div class="otools">${filters(all)}${sorter()}${layoutOptions(grid)}</div></div>
 <div id="collection">${display(rows,grid,9)}</div></div>`
}
function home(){
 document.title=labels[active]+' · 私人中文阅读';
 const y=scrollY,rows=library.filter(r=>r.site===active);
 $('#main').innerHTML=active==='fields'?fieldHome(rows):active==='google'?googleHome(rows):usingA()?anthropic(rows):openai(rows);
 if($('.teamtrack'))$('.teamtrack').scrollLeft=track*296;
 if($('.categories')&&getParam('cat')){
  const rails=$('.categories'),selected=rails.querySelector('[aria-current="page"]');
  if(selected&&selected.offsetLeft+selected.offsetWidth>rails.clientWidth)rails.scrollLeft=selected.offsetLeft-24
 }
 scrollTo(0,y)
}
function controls(r){
 const choices=doc?.english?[['zh','中文'],['both','中英对照'],['en','英文']]:[];
 return `<div class="readingtools"><small>${good(r)} · 约 ${r.mins} 分钟</small><div>${choices.map(([v,k])=>`<button data-mode="${v}" ${mode===v?'class="selected"':''} ${!r.done&&v!=='en'?'disabled':''}>${k}</button>`).join('')}</div><div><button data-font="-1" aria-label="缩小字号">A−</button><button data-font="1" aria-label="放大字号">A+</button>${saveBtn(r)}</div>${orig(r)}</div>`
}
function tablestr(txt,first,width=0){
 if(width){
  const parts=txt.split(/[|｜]/).map(t=>t.trim());
  if(parts.length===2&&!parts[0])return '<th></th><th colspan="'+(width-1)+'">'+esc(parts[1])+'</th>';
  return parts.map((t,i)=>first||i===0?'<th scope="'+(first?'col':'row')+'">'+esc(t)+'</th>':'<td>'+esc(t)+'</td>').join('')
 }
 const cells=txt.split(/\s*[|｜]\s*/);
 return cells.map((c,i)=>`<${first?'th':'td'}>${esc(c)}</${first?'th':'td'}>`).join('')
}
function addenda(types){
 if(!doc?.extras?.length)return '';
 return doc.extras.filter(([k])=>types.includes(k)).map(([k,t,e])=>{
  const value=mode==='en'&&e?e:t;
  const english=mode==='both'&&e&&e!==t?'<p class="parallel" lang="en">'+esc(e)+'</p>':'';
  if(k==='action')return '<span class="inactive" aria-disabled="true">'+esc(value)+'</span>';
  const tag=k==='title'?'h3':'div';
  return `<${tag} class="sup-${k}">${esc(value)}${english}</${tag}>`
 }).join('')
}
function references(value,n,data){
 let text=esc(value);
 for(const num of data.refs?.[n]||[]){
  const dest=data.notes?.[num];if(!dest)continue;
  const marker=`<sup><a href="#para${dest}" data-jump="${dest}" aria-label="脚注 ${num}">${num}</a></sup>`;
  const raised=String(num).split('').map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]).join('');
  if(text.includes(raised))text=text.replace(raised,marker);
  else if(text.includes('['+num+']'))text=text.replace('['+num+']',marker);
  else if(text.includes('〔'+num+'〕'))text=text.replace('〔'+num+'〕',marker);
  else{
   const re=new RegExp('([。？！.!?])'+num+'(?=\\s|$)');
   if(re.test(text))text=text.replace(re,'$1'+marker);else text+=marker
  }
 }
 return text
}
function chartFigure(n,ownTitle=false){
 const chart=doc.charts?.[n];if(!chart)return '';
 const label=key=>{
  const [zh,en]=doc.chartLabels?.[key]||[];
  return esc((mode==='en'&&en?en:zh||'').replaceAll('\\n',' '));
 };
 const sets=[...new Set(chart.rows.map(row=>row[1]))],groups=[...new Set(chart.rows.map(row=>row[0]))];
 const grouped=sets.length>1;
 const max=Math.max(10,Math.ceil(Math.max(...chart.rows.map(row=>row[2]))/10)*10);
 const legend=grouped?`<div class="chartKey">${sets.map((key,i)=>`<span><i class="series${i}"></i>${label(key)}</span>`).join('')}</div>`:'';
 const bars=groups.map(key=>{
  const rows=chart.rows.filter(row=>row[0]===key);
  return `<div class="barSet"><div>${label(key)}</div><div>${rows.map(([,type,value,count])=>{
   const desc=(type?label(type)+' · ':'')+value+'%'+(count!=null?' ('+count+')':'');
   return `<div class="barTrack" title="${desc}" aria-label="${desc}"><div class="barLine"><i class="series${sets.indexOf(type)}" style="width:${100*value/max}%"></i></div><b>${value}%</b></div>`
  }).join('')}</div></div>`
 }).join('');
 const unit=grouped?chart.xAxisLabel:chart.yAxisLabel;
 const groupTitle=grouped?chart.yAxisLabel:chart.xAxisLabel;
 return `<figure class="sourcePlot" aria-label="${label(chart.title)}">${ownTitle?'<figcaption>'+label(chart.title)+'</figcaption>':''}${legend}<div class="chartScale"><span>${label(groupTitle)}</span><span>${label(unit)} · 0–${max}%</span></div>${bars}</figure>`
}
function extraText(item){
 if(!item)return '';
 const [,zh,en]=item;
 return esc(mode==='en'&&en?en:zh)+(mode==='both'&&en&&en!==zh?' <span lang="en" class="parallel">'+esc(en)+'</span>':'')
}
function articleInserts(r){
 const out={};
 if(r.slug==='introducing-swe-bench-verified'){
  const criteria=[],labels=[];
  for(const item of doc.extras){
   if(item[0]==='criteriaHead')criteria.push([extraText(item)]);
   if(item[0]==='criteriaLine'&&criteria.length)criteria[criteria.length-1].push(extraText(item));
   if(item[0]==='exampleLabel')labels.push(extraText(item))
  }
  out[39]=criteria.map(([title,...lines])=>`<details class="rubric"><summary>${title}${icon('arrow',17)}</summary>${lines.map(t=>'<p>'+t+'</p>').join('')}</details>`).join('');
  out[44]=[0,1,2].map(n=>chartFigure(n,true)).join('');
  [46,48,50].forEach((n,i)=>{if(labels[i])out[n]='<p class="sampleLabel">'+labels[i]+'</p>'});
  [55,59,63].forEach((pos,i)=>{out[pos]=chartFigure(i+3)})
 }
 if(r.slug==='new-tools-for-building-agents'){
  out[23]=chartFigure(0);
  const caption=doc.extras.find(item=>item[0]==='evalCaption');
  if(caption)out[45]=`<a href="https://cdn.openai.com/cua/CUA_eval_extra_information.pdf" target="_blank" rel="noreferrer noopener" class="pdfLink sourceInfo">${extraText(caption)} ${icon('out',14)}</a>`
 }
 return out
}
function agentResultsRow(val,n,original){
 const cells=t=>t.split(/[|｜]/).map(c=>c.trim());
 const en=cells(original);
 return cells(val).map((t,i)=>{
  const tag=n<=41||i===0&&n!==44?'th':'td';
  const span=n===40&&i===2?' colspan="2"':n===43&&i===0?' rowspan="2"':'';
  const twin=mode==='both'&&en[i]&&en[i]!==t?`<p class="parallel" lang="en">${esc(en[i])}</p>`:'';
  return `<${tag}${span}>${esc(t)}${twin}</${tag}>`
 }).join('')
}

function renderText(r){
 const data=info(r),en=mode==='en',shown=en?doc.blocks:doc.blocks.slice(0,doc.done);
 const toc=[],content=[],figs={};
 const full=isSpecial(r),inserts=articleInserts(r);
 const intro=addenda(['intro']);
 const deck=addenda(['subhead']);
 const credit=addenda(['credit','title']);
 const by=addenda(['byline']);
 const actions=addenda(['action']);
 if($('#supHeader'))$('#supHeader').innerHTML=(full==='mountain'?'':deck)+by+(actions&&r.slug!=='multi-agent-research-system'?'<div class="actions">'+actions+'</div>':'');
 if($('#mountainIntro'))$('#mountainIntro').innerHTML=deck;
 if($('#introText'))$('#introText').innerHTML=intro;
 const nested=Object.fromEntries((data.prefaces||[]).map(([pos,kind,t])=>[pos,t]));
 const foot=Object.fromEntries(Object.entries(data.notes||{}).map(([n,i])=>[i,n]));
 if(!r.skipped&&r.ready&&!r.listing){
  for(const [n,u,ratio] of data.figures||[]){
    if(n>shown.length)continue;
    (figs[n]??=[]).push(picture(u,'','bodyImage',false,ratio))
  }
 }
 if(r.site==='google'||r.site==='fields')googleImages(data,figs);
 const figures=n=>figs[n]?`<figure class="gallery ${figs[n].length>1?'multi':''}">${figs[n].join('')}</figure>`:'';
 if($('#subtitle'))$('#subtitle').innerHTML='';
 let table=false,collapsedTo=0;
 for(const [i,[kind,ch,original]] of shown.entries()){
  if(i<collapsedTo)continue;
  const val=en?original:ch;if(!val)continue;
  if(table&&(kind!=='tr'||figs[i])){content.push('</tbody></table></div>');table=false}
  if(inserts[i])content.push(inserts[i]);
  content.push(figures(i));
  if(data.imageNotes?.[i]&&!en)content.push(`<div class="imageNote"><b>本站图注</b> ${esc(data.imageNotes[i])}</div>`);
  if(/^【未译[^】]*】$/.test(ch)&&!nested[i]&&!foot[i]){
    let stop=i+1;
    while(stop<shown.length&&shown[stop][1]===ch&&!nested[stop]&&!foot[stop])stop++;
    if(stop-i>1){
      const aliases=Array.from({length:stop-i-1},(_,t)=>`<span id="para${i+t+1}" class="piece alias"></span>`).join('');
      content.push(`<aside class="piece grouped" id="para${i}">${aliases}<small>第 ${i+1} 至 ${stop} 段 · 共 ${stop-i} 段有删节</small><p>${esc(val)}</p></aside>`);
      collapsedTo=stop;continue
    }
  }
  const twin=mode==='both'&&ch!==original&&original?`<p lang="en" class="parallel">${esc(original)}</p>`:'';
  if(full==='mountain'&&i<3)continue;
  if(full==='world'&&i===0&&$('#filmLine')){$('#filmLine').innerHTML=esc(val)+twin;continue}
  if(((i===0&&data.deck)||(full==='world'&&i===1)||(r.slug==='how-we-built-intelligent-ui'&&i===6))&&$('#subtitle')){
    $('#subtitle').innerHTML=`<div class="piece ${data.deck||'by'}" id="para${i}">${esc(val)}${twin}</div>`;
    continue
  }
  const id='para'+i;
  const grid=data.grids?.[i];
  if(grid&&!r.skipped&&i+grid[0]*grid[1]<=shown.length){
    const [rows,cols]=grid;
    content.push('<div class="scrollTable"><table class="blockGrid"><tbody>');
    for(let y=0;y<rows;y++){
      content.push('<tr>');
      for(let x=0;x<cols;x++){
        const j=i+y*cols+x,[,zh,original]=shown[j],tag=y===0?'th':'td';
        const both=mode==='both'&&original&&original!==zh?'<p lang="en" class="parallel">'+esc(original)+'</p>':'';
        content.push(`<${tag} class="piece" id="para${j}">${references(en?original:zh,j,data)}${both}</${tag}>`)
      }
      content.push('</tr>')
    }
    content.push('</tbody></table></div>');collapsedTo=i+rows*cols;continue
  }
  if(kind==='tr'){
    const width=({'3d99cf87d464b7af':6,'db9d0913513df69e':9})[r.id]||0;
    const header=!table||!!(width&&shown[i-1]?.[1]?.startsWith('|'));
    if(!table)content.push('<div class="scrollTable"><table'+(width?' class="matrix"':'')+'><tbody>');
    if(r.slug==='new-tools-for-building-agents'){
      content.push(`<tr id="${id}" class="piece">${agentResultsRow(val,i,original)}</tr>`);table=true;continue
    }
    content.push(`<tr id="${id}" class="piece">${tablestr(val,header,width)}</tr>`);
    if(twin)content.push('<tr class="parallel" lang="en">'+tablestr(original,header,width)+'</tr>');
    table=true;continue
  }
  const level=data.levels?.[i]||2;
  const tag=r.slug==='introducing-swe-bench-verified'&&i===47?'pre':{h:'h'+level,li:'p',code:'pre',quote:'blockquote',caption:'small'}[kind]||'p';
  if(kind==='h'&&val.length<150)toc.push(`<a data-jump="${i}" href="#${id}" class="level${level}">${esc(val)}</a>`);
  const metric=kind==='p'&&original.length<32&&/^[+−~<>≈$]?\d[\d,.–~+xKMB%×\s$]*$/i.test(original);
  if(nested[i]){
    const prefix=doc.prefaces?.[i],zh=nested[i];
    const small=['project-deal','animating-worlds','surprising-agent-behavior-in-eim1','ebola-response','redeploying-fable-5'].includes(r.slug);
    const hint=mode==='both'&&prefix?'<p lang="en" class="parallel">'+esc(prefix)+'</p>':'';
    content.push(`<div class="prelude ${small?'small':''}">${esc(en&&prefix?prefix:zh)}${hint}</div>`)
  }
  if(full==='interview'&&kind==='speaker'){
    const name=val.split(/[　\n]/);
    content.push(`<div class="piece speaker" id="${id}"><p>${name.map(esc).join('<br>')}</p>${twin}</div>`);continue
  }
  if(full==='deal'&&i===0&&$('#dealDate')){
    $('#dealDate').innerHTML=`<div class="piece" id="${id}">${esc(val)}${twin}</div>`;continue
  }
  const noteNum=foot[i];
  const origin=noteNum&&Object.keys(data.refs||{}).find(p=>data.refs[p].includes(Number(noteNum)));
  const back=origin?` <a href="#para${origin}" data-jump="${origin}" aria-label="返回脚注出处">↩</a>`:'';
  const cap=data.captions?.[i];
  const prefix=cap&&!/^(?:图|Figure)/.test(val)?`<b>${en?'Figure ':'图 '}${cap}　</b>`:'';
  const paper=data.papers?.[i-109]||(r.slug==='introducing-swe-bench-verified'&&i===37?'https://cdn.openai.com/introducing-swe-bench-verified/swe-b-annotation-instructions.pdf':'');
  const download=r.site==='google'?googleSourceLinks(data,i):paper?` <a class="pdfLink" href="${esc(paper)}" rel="noopener noreferrer" target="_blank">PDF ${icon('out',14)}</a>`:'';
  const articleLink=r.slug==='AI-assistance-coding-skills'&&i===40?` <a class="pdfLink" href="https://arxiv.org/abs/2601.20245" target="_blank" rel="noreferrer noopener">arXiv ${icon('out',14)}</a>`:'';
  const links=(data.links?.[i]||[]).map(key=>idx.get(key)).filter(Boolean).map(x=>`<a class="inlineLink" href="${urlOf(x)}" title="${esc(x.title)}" aria-label="${esc(x.title)}">${icon('share',15)}</a>`).join('');
  const label=noteNum&&!/^0?\d+/.test(val)?'<span class="noteNo">'+noteNum+'</span>':'';
  const author=i===data.authorAt&&doc.author?'<p class="authorname">'+esc(doc.author)+'</p>':'';
  const formatted=full==='deal'?references(val,i,data).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/^\*([^*]+)\*$/,'<em>$1</em>'):references(val,i,data);
  content.push(`<div class="piece ${noteNum?'footnote':metric?'metric':kind} ${data.accent?.[i]||''} ${i===data.authorAt?'authorsection':''}" id="${id}"><${tag}>${label}${prefix}${formatted}${links}${download}${articleLink}${back}</${tag}>${twin}${author}</div>`)
 }
 if(table)content.push('</tbody></table></div>');
 content.push(figures(shown.length));
 if(r.slug==='multi-agent-research-system'&&actions&&(r.ready||en))content.push('<div class="actions">'+actions+'</div>');
 if(credit&&(r.ready||en))content.push('<section class="credits">'+credit+'</section>');
 if(!r.ready&&!en){
  content.push(`<div class="notice">${r.done?'已经译到第 '+r.done+' 段，共 '+r.count+' 段。':'这篇还在翻译队列中。'} ${doc.english?'<button data-mode="en">展开英文原文</button>':''} <a href="#${active}?view=ready">先读已完成的译文 →</a></div>`)
 }
 $('#toolbar').innerHTML=controls(r);
 $('#chapters').innerHTML=toc.length>1?'<details><summary>目录 '+icon('arrow',14)+'</summary><div>'+toc.join('')+'</div></details>':'';
 $('#copy').lang=en?'en':'zh-Hans';
 $('#copy').style.fontSize=((active==='openai'?16:18)+fontDelta)+'px';
 $('#copy').innerHTML=content.join('');
 if(full==='interview'&&innerWidth>1024&&$('#chapters details'))$('#chapters details').open=true;
 if(!full||['mountain','world','self','interview'].includes(full))$('.readerHead h1').textContent=en?r.en:r.title;
 $('#toolsToggle').setAttribute('aria-label','阅读设置，'+good(r))
}
function isSpecial(r){
 return ({'recursive-self-improvement':'self','project-deal':'deal','making-of-claude-code':'interview','claude-opus-5-6-and-sonnet-5-6':'launch','conjectures':'leaf','scaling-agents':'mountain','animating-worlds':'world'})[r.slug]||''
}
function articleHeader(r){
 if(r.site==='fields')return fieldHeader(r);
 if(r.site==='google')return googleHeader(r);
 const data=info(r),a=usingA(),special=isSpecial(r);
 const down='<button class="skipper" data-skip aria-label="跳到正文">↓</button>';
 if(special==='self')return `<section class="story readerHead self"><div><time>${stamp(r.date)}</time><h1>${esc(r.title)}</h1><div id="supHeader"></div></div><div class="selfArt" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>${down}</section>`;
 if(special==='deal')return `<section class="story readerHead deal"><h1 aria-label="${esc(r.title)}">project deal</h1><div id="dealDate"></div>${down}</section>`;
 if(special==='interview')return `<div class="readerHead"><div class="oralModes"><button data-oral="dark" aria-pressed="false">&gt;_ 终端阅读</button> / <button data-oral="light" aria-pressed="true">¶ 文章阅读</button></div><h1>${esc(r.title)}</h1></div>`;
 if(special==='mountain')return `<section class="story mountain readerHead"><div class="summit"><time>${stamp(r.date)}</time><h1>${esc(r.title)}</h1><div id="mountainIntro"></div></div>${down}</section>`;
 if(special==='launch')return `<section class="story launch readerHead"><h1><span>Claude<br>Opus 5.6</span><span>Claude<br>Sonnet 5.6</span></h1>${down}</section>`;
 if(special==='leaf')return `<section class="story leaf readerHead">${picture(data.poster,'','leafArt',true)}<h1>Claude<br>Conjectures</h1>${down}</section>`;
 const film=special==='world'?`<section class="story world"><div id="filmLine">${esc(r.title)}</div>${down}</section>`:'';
 if(!a){
  const topics=data.topics?.map(t=>cats[t]).filter(Boolean)||[];
  return `${film}<div class="readerHead"><div class="datestamp"><time>${stamp(r.date)}</time>${(topics.length?topics:[r.topic]).map(t=>'<span>'+esc(t)+'</span>').join('')}</div><h1>${esc(r.title)}</h1><div id="subtitle"></div><div id="supHeader"></div></div>`
 }
 const topics=(data.topics||[]).filter(t=>pages.topics[t]);
 const details=`<aside class="facts"><div><b>发布于</b><time>${stamp(r.date)}</time></div><div><b>${r.url.includes('/news/')?'分类':'团队'}</b><a href="#anthropic?topic=${encodeURIComponent(r.topic)}">${esc(r.topic)}</a></div>${topics.length?'<div><b>主题</b><div>'+topics.map(t=>`<a href="#anthropic?subject=${encodeURIComponent(t)}">${esc(pages.topics[t])}</a>`).join('')+'</div></div>':''}</aside>`;
 const hero=data.hero||(!data.layout&&['conjectures','claude-opus-5-6-and-sonnet-5-6','scaling-agents','claude-fable-and-mythos-5-2'].includes(r.slug)?data.cover:'');
 return `<div class="readerHead"><h1>${esc(r.title)}</h1><div id="supHeader"></div></div><div class="articleIntro ${hero?'':'textonly'}">${hero?picture(hero,'','wide',true):''}${details}</div>`
}
async function article(r,version){
 doc=null;
 if(!r.listing){
  const resp=await fetch('/api/read/'+r.id);
  if(resp.ok){const loaded=await resp.json();if(version!==seq)return;doc=loaded;Object.assign(r,{ready:doc.ready,done:doc.done,count:doc.count,skipped:doc.skipped})}
 }
 if(version!==seq)return;
 document.title=r.title+' · '+publisher(r)+' 私人中文阅读';
 const next=[...new Set([r.companion,...(info(r).related||[]),...library.filter(x=>x.ready&&x.site===r.site&&x.group===r.group).map(x=>x.id)])].map(id=>idx.get(id)).filter(x=>x&&x.id!==r.id&&!x.listing).slice(0,3);
 mode='zh';
 const companion=idx.get(r.companion);
 const resume=places[r.id]>0&&places[r.id]<r.done?`<button class="resume" data-jump="${places[r.id]}">接着上次读到的地方 ↓</button>`:'';
 $('#main').innerHTML=`<div class="wrap reader ${r.slug==='making-of-claude-code'?'oral':''}">${articleHeader(r)}
 <article class="paper">
 <div class="sharebar"><details class="dropdown readingpanel"><summary id="toolsToggle" aria-label="阅读设置">${icon('book',16)} 阅读设置</summary><div id="toolbar" class="panel"></div></details>${resume}${saveControl(r.id)}
 <button data-share>${icon('share',17)} 分享</button></div>
 <aside id="chapters"></aside>
 ${r.skipped?'<p class="notice">本篇有 '+r.skipped+' 段涉及删节，文中已逐处标记。</p>':''}
 <div id="introText"></div><div id="copy"></div>${r.site==='fields'?fieldAnnotation(r)+fieldReferences(r):''}<div class="end"><span>${esc(publisher(r))} · ${good(r)}</span>${orig(r)}${saveBtn(r)}</div>
 ${r.dateSource?`<p class="dateNote"><a href="${esc(r.dateSource)}" target="_blank" rel="noopener noreferrer">Anthropic 新闻页</a>标注日期为 ${stamp(r.date)}。${r.slug==='making-of-claude-code'?'文末注明访谈录制于 2026 年 2 月至 5 月。':'篇首先展示一则 4 月 24 日的商品帖。'}</p>`:''}
 ${companion?`<aside class="paired"><small>对照阅读 · ${stamp(companion.date)}</small><a href="${urlOf(companion)}">${esc(companion.title)} ${icon('next',17)}</a></aside>`:''}
 ${r.classic?'<a class="backPast" href="#classics?topic='+pastTopics.find(t=>t[1]===r.classic)[0]+'">'+icon('back',17)+' 往期精选 · '+esc(r.classic)+'</a>':''}</article>
 ${next.length?'<section class="related"><h2>继续阅读</h2><div class="tiles">'+next.map(tile).join('')+'</div></section>':''}</div>`;
 if(doc)renderText(r);
 else{$('#toolbar').innerHTML=controls(r);$('#copy').innerHTML=r.excerpt?fieldExcerpt(r):'<p class="notice">'+(r.listing?'本页只收录标题和原始网址。':'本机尚未导入这篇的正文。')+'</p>'}
 scrollTo(0,0)
}
const pastRows=()=>library.filter(r=>r.classic).sort((a,b)=>a.rank-b.rank);
const pastTopics=[
 ['agents','多智能体','从研究搜索和编译器开发，看智能体如何分工，再看它们替人谈判时会发生什么。'],
 ['rsi','递归自我改进','读这几篇时，留意每次被改进的对象。工作流程、研发速度和下一代模型是三个不同的问题。'],
 ['dev','日常开发','从一次 Codex 请求到持续几天的项目，再读工程师和早期用户的亲身经历。'],
 ['eval','评测方法','对读 OpenAI 在 2024 年推出和 2026 年停用同一套基准的两篇文章，再看 Anthropic 怎样评估智能体。']
];
function classics(){
 const rows=pastRows(),ready=rows.filter(r=>r.ready),chosen=getParam('topic');
 const group=pastTopics.find(([key])=>chosen===key);
 const latest=rows.filter(r=>r.collection===3),fresh=chosen==='new';
 const index=fresh?latest:group?rows.filter(r=>r.classic===group[1]):rows;
 const headings=fresh?[pastTopics[3],pastTopics[2],pastTopics[0],pastTopics[1]]:pastTopics;
 const leads={eval:'一套用来检测编程能力的测试，为什么两年后就不够用了？',dev:'对照 Google 的代码审查、编程辅助和代码迁移三个工程案例。',agents:'哪些任务能从并行协作中受益，哪些会被拖慢？',rsi:'从训练内核优化读到超级智能报告，区分已经测出的收益和未来的研究假设。'};
 const tab=(key,t,count)=>`<a href="#classics${key?'?topic='+key:''}" aria-current="${key===(fresh?'new':group?.[0]||'')?'page':'false'}">${t}<small>${count}</small></a>`;
 const row=r=>`<article class="cStory">
 <a class="cPoster" href="${urlOf(r)}" aria-label="${esc(r.title)}">${r.site==='google'?googleArt(r,'wide'):cover(r,'wide',r.rank<3)}</a>
 <div class="cText"><div class="cBy"><strong>${esc(publisher(r))}</strong><time>${r.dateLabel?esc(r.dateLabel)+' · ':''}${stamp(r.date)}</time>${badge(r)}${!fresh&&r.collection===3?'<span class="justAdded">新增</span>':''}${saveBtn(r)}</div>
 <h3><a href="${urlOf(r)}">${esc(r.title)}</a></h3><p>${esc(r.reason)}</p>
 ${r.heading?`<a class="cJump" href="${urlOf(r)}?p=${r.jump}">${icon('book',16)}<span>直达「${esc(r.heading)}」</span>${icon('next',16)}</a>`:''}</div></article>`;
 document.title='往期精选 · 私人中文阅读';
 $('#main').innerHTML=`<div class="wrap classics">
 <div class="cHead"><div><div class="cTime">2022 年 8 月 — 2026 年 6 月</div><h1>往期精选</h1></div><p>Anthropic、OpenAI 和 Google 的 ${rows.length} 篇往期文章，${ready.length===rows.length?'均已译成中文':'已译完 '+ready.length+' 篇'}。<br>点标题从头读，点「直达」跳到选定的小节。</p></div>
 <nav aria-label="按主题查看往期文章">${tab('','全部',rows.length)}${latest.length?tab('new','本次新增',latest.length):''}${pastTopics.map(([k,t])=>tab(k,t,rows.filter(r=>r.classic===t).length)).join('')}</nav>
 ${headings.filter(([k,t])=>index.some(r=>r.classic===t)).map(([key,t,lead])=>`<section class="cPart"><div><h2>${t}</h2><p>${fresh?leads[key]:lead}</p></div><div class="cRows">${index.filter(r=>r.classic===t).map(row).join('')}</div></section>`).join('')}
 </div>`;
}
function pastLink(){
 const rows=pastRows(),latest=rows.filter(r=>r.collection===3).length,done=rows.filter(r=>r.ready).length;
 return rows.length?`<a class="gPast" href="#classics"><span><strong>往期精选</strong><small>${done===rows.length?'全部已译':'已译 '+done+' 篇'} · 共 ${rows.length} 篇</small></span><span>按主题阅读 ${icon('next',16)}</span></a>${latest?`<a class="gRecent" href="#classics?topic=new">只看本次新增的 ${latest} 篇 ${icon('next',15)}</a>`:''}`:''
}

function about(){
 $('#main').innerHTML=`<div class="wrap about"><h1>收录说明</h1><p>这是个人自用的非官方中文阅读站。全站共收录 ${library.length} 个网址。Anthropic、OpenAI 和 Google 的 ${library.filter(x=>x.site!=='fields').length-pastRows().length} 篇按原站发布日期收录于 2026 年 6 月 26 日至 12 月 26 日，另有 <a href="#classics">${pastRows().length} 篇往期精选</a>。往期的选文、推荐理由和小节入口由本站整理。</p><p>OpenAI 依据<a href="https://openai.com/news/rss.xml">新闻订阅</a>及<a href="https://openai.com/news/">新闻页</a>，包括新闻链接中的两份部署安全系统卡，剔除报名表。Anthropic 对照<a href="https://www.anthropic.com/news">新闻</a>、<a href="https://www.anthropic.com/research">研究</a>、<a href="https://www.anthropic.com/engineering">工程</a>、<a href="https://www.anthropic.com/institute">研究院</a>和<a href="https://alignment.anthropic.com/">对齐博客</a>，并用站点地图检查。</p><p>Google 收录 <a href="https://research.google/blog/">Research</a>、<a href="https://deepmind.google/blog/">DeepMind</a> 和 <a href="https://antigravity.google/blog/">Antigravity</a> 的文章。以官网目录与原页日期为准。DeepMind 目录含跳到其他 Google 官方博客的发布。<a href="#google">精选</a>里可读中文，<a href="#google?view=listing">仅目录</a>只翻译标题。报告摘要在标题单独标明。部分交互图用表格和分步说明呈现。</p><p><a href="#fields">跨领域选读</a>另收八个来源的 ${library.filter(x=>x.site==='fields').length} 篇文章，按主题选取，不限六个月。标有「节选与导读」的是中文短引和本站撰写的阅读提示，不计入译完的篇数。日期以原页为准，哲学百科标示实质修订日，期刊按月标记。</p><p>子代理从英文逐段翻译提取出的文字。已译完 ${library.filter(r=>r.ready&&!r.skipped).length} 篇，另有 ${library.filter(r=>r.ready&&r.skipped).length} 篇有删节。仅目录的条目保留标题与原始网址。点击阅读设置可切换中英文、修改字号或收藏。按 ⌘ K 或 Ctrl K 搜索。</p><p>原网页和图像的权益归原作者。图像直接从来源网站加载，不发送本站网址。收藏保存在本站的本机文件中，阅读位置保存在此浏览器。部分图片内的文字、视频、动态演示、参考文献和完整附件请对照原页。登录与产品试用入口仅展示外观。</p><p><a href="#anthropic">Anthropic 新闻</a>　<a href="#openai">OpenAI 新闻</a>　<a href="#google">Google 精选</a>　<a href="/articles.json" download>下载网址目录</a></p></div>`;
 scrollTo(0,0)
}
async function route(){
 if($('#readingGuide')?.open)$('#readingGuide').close();
 const version=++seq,[kind,id]=location.hash.slice(1).split('?')[0].split('/');
 current=kind==='read'&&idx.has(id)?id:'';
 active=current?idx.get(id).site:Object.hasOwn(labels,kind)?kind:active;
 document.documentElement.classList.remove('pastIntro','terminalMode');
 document.documentElement.dataset.scene=current?isSpecial(idx.get(current)):'';
 $('#progress').style.width='0';screen=track=0;bar();
 if(current){
  await article(idx.get(current),version);
  if(version===seq&&/^\d{1,4}$/.test(getParam('p'))){
   const id='para'+getParam('p'),target=document.getElementById(id);
   if(target){target.classList.add('arrived');target.scrollIntoView({block:'start'});requestAnimationFrame(()=>{if(seq===version)target.scrollIntoView({block:'start'})})}
  }
 }
 else if(kind==='saved'){savedPage();scrollTo(0,history.state?.y||0)}
 else if(kind==='about')about();
 else if(kind==='classics'){classics();scrollTo(0,history.state?.y||0)}
 else{home();const y=history.state?.y||0;scrollTo(0,y)}
}
function showFind(){
 $('#finder').showModal();$('#query').value='';$('#query').focus();lookup()
}
async function lookup(){
 const num=++loadId;const q=$('#query').value.trim();
 let list=q?library.filter(r=>[r.title,r.en,r.topic,...r.tags].join(' ').toLowerCase().includes(q.toLowerCase())):library.filter(r=>r.ready).slice(0,8);
 const show=(caption,items)=>$('#results').innerHTML='<p>'+esc(caption)+'</p>'+items.slice(0,75).map(r=>'<a href="'+urlOf(r)+'"><span>'+publisher(r)+' · '+stamp(r.date)+' · '+good(r)+'</span><strong>'+esc(r.title)+'</strong></a>').join('');
 show(q?'搜索全文中…':'可直接阅读',list);
 if(q){const ids=await fetch('/api/search?q='+encodeURIComponent(q)).then(r=>r.json());if(num!==loadId)return;
 const seen=new Set(list.map(r=>r.id));list=list.concat(ids.filter(id=>!seen.has(id)).map(id=>idx.get(id)).filter(Boolean));
 show('找到 '+list.length+' 篇文章'+(list.length>75?'，显示前 75 篇':''),list)}
}
$('#glass').innerHTML=icon('search');
$('#searchform').onsubmit=e=>{e.preventDefault();$('#results a')?.click()};
$('#close').onclick=()=>$('#finder').close();
$('#finder').addEventListener('close',()=>{if(!$('#readingGuide')?.open)$('#guideOpen')?.focus({preventScroll:true})});
$('#query').oninput=()=>{clearTimeout(lookup.timer);lookup.timer=setTimeout(lookup,220)};
function closeAll(except){
 document.querySelectorAll('.dropdown[open]').forEach(el=>{if(el!==except)el.open=false})
}
document.addEventListener('toggle',e=>{
 const el=e.target;
 if(!el.matches?.('.dropdown[open]'))return;
 closeAll(el);
 const panel=el.querySelector('.panel');panel.style.removeProperty('transform');
 const rect=panel.getBoundingClientRect();
 if(rect.left<12)panel.style.transform='translateX('+(12-rect.left)+'px)';
 else if(rect.right>innerWidth-12)panel.style.transform='translateX('+(innerWidth-12-rect.right)+'px)'
},true);
window.addEventListener('keydown',e=>{
 if(e.key==='Escape')closeAll();
 if($('#readingGuide')?.open)return;
 if(((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'||(e.key==='/'&&!e.shiftKey&&!e.target.matches('input,select')))&&!$('#finder').open){e.preventDefault();closeAll();showFind()}
});
document.addEventListener('click',async e=>{
 if(e.target.closest('#readingGuide,#guideOpen'))return;
 const b=e.target.closest('button,a');closeAll(e.target.closest('.dropdown'));
 if(!b)return;
 const d=b.dataset;
 if(b.closest('#results'))$('#finder').close();
 if(b.closest('.panel')&&!b.closest('#toolbar'))closeAll();
 if(b.matches('a[href^="#read/"]')&&!current)history.replaceState({y:scrollY},'');
 if(d.save){
  await syncSaved(d.save)
 }else if('search'in d)showFind();
 else if('share'in d){try{await navigator.clipboard.writeText(location.href);tip('本机阅读链接已复制')}catch{tip('可以复制浏览器地址栏中的本地链接')}}
 else if(d.oral){
  document.documentElement.classList.toggle('terminalMode',d.oral==='dark');
  document.querySelectorAll('[data-oral]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.oral===d.oral)))
 }
 else if('skip'in d)$('.paper')?.scrollIntoView({behavior:'smooth'});
 else if(d.more)change('n',d.more);
 else if(d.layout)change('layout',d.layout);
 else if('order'in d)change('order',d.order);
 else if('kind'in d)change('kind',d.kind);
 else if(d.rotate){
  screen=(screen+Number(d.rotate)+slideSet.length)%slideSet.length;
  $('.showcase').outerHTML=slides(getParam('section')||'news')
 }else if(d.team){
  const rail=$('.teamtrack');track=(track+Number(d.team)+7)%7;
  rail.scrollTo({left:track*(rail.children[1].offsetLeft-rail.firstElementChild.offsetLeft),behavior:'smooth'});
  $('.teamrail .arrows').outerHTML=arrows(track,7,'team')
 }else if('jump'in d){e.preventDefault();$('#para'+d.jump)?.scrollIntoView({behavior:'smooth'});$('.resume')?.remove();if(innerWidth<1050&&$('#chapters details'))$('#chapters details').open=false}
 else if(d.mode||d.font){
   const first=[...document.querySelectorAll('.piece')].find(n=>n.getBoundingClientRect().bottom>=100);
   let before=first?.getBoundingClientRect().top;
   if(d.font){fontDelta=Math.max(-2,Math.min(10,fontDelta+Number(d.font)));keep('delta',fontDelta)}
   if(d.mode)mode=d.mode;
   renderText(idx.get(current));const after=first&&document.getElementById(first.id);if(after&&scrollY>80)scrollBy(0,after.getBoundingClientRect().top-before);
   if(d.mode)closeAll()
 }
});
document.addEventListener('change',e=>{if(e.target.dataset.param)change(e.target.dataset.param,e.target.value)});
document.addEventListener('input',e=>{
 if(e.target.id!=='localq')return;
 const val=e.target.value,at=e.target.selectionStart;
 change('keyword',val);$('#localq').focus({preventScroll:true});$('#localq').setSelectionRange(at,at)
});
window.addEventListener('scroll',()=>{
 document.documentElement.classList.toggle('pastIntro',scrollY>innerHeight-88);
 if(!current||!$('#copy'))return;
 $('#progress').style.width=Math.min(100,100*scrollY/Math.max(1,$('#copy').getBoundingClientRect().bottom+scrollY-innerHeight))+'%';
 clearTimeout(route.timer);const id=current;route.timer=setTimeout(()=>{
  if(current!==id||scrollY<210)return;
  const node=[...document.querySelectorAll('.piece')].find(el=>el.getBoundingClientRect().bottom>135);
  if(node){places[current]=Number(node.id.slice(4));keep('places',places)}
 },275)
},{passive:true});
function badge(r){
 if(!r?.id)return '';
 if(r.excerpt)return '<span class="translation excerpt" title="英文短引、中文翻译与本站导读">节选与导读</span>';
 const k=r.listing?'listing':r.ready?(r.skipped?'cut':'done'):r.done?'part':'waiting';
 return `<span class="translation ${k}" title="${r.listing?'本篇只提供标题和原始网址':r.ready?(r.skipped?'已译，删节处均有标记':'中文可读'):'已译 '+r.done+' / '+r.count+' 段'}">${r.ready&&!r.skipped?'已译':good(r)}</span>`
}
const guideThemes=[
 {title:'多智能体',tag:'智能体',id:'0bd92d5ec1998d78',
  jumps:[['0bd92d5ec1998d78',9,'智能体在 Anthropic 如何工作'],['42e3253ec9e531e3',83,'多个智能体为什么会协调失灵'],['f87e14ef06b6e708',2,'如何衡量协调能力'],['f854e02452e197ae',16,'智能体越多，结果就越好吗？'],['6b0f99ec695480ad',28,'Teamwork 如何分工验证长证明']],
  extras:['6f8368ac763b7373','ebb413cc5359756b','e94fc2f0f03f5691','b82b64ef90f76e66','8e6b1c07d0ac437b','4fab33da78714cc2']},
 {title:'RSI · 递归自我改进',tag:'递归自我改进',id:'dddb47cfb9befdde',
  jumps:[['10538c022345675d',7,'OpenAI 如何定义 RSI'],['dddb47cfb9befdde',29,'Anthropic 限速试点的结果'],['062ab09e0119b326',34,'如何让人类主导递归自我改进'],['04549386e189060e',17,'AlphaEvolve 如何改进训练基础设施']],
  extras:['10538c022345675d','e0f75446731d598c','a7c183de5112de47','347b65ce144a221e','3ff02964da6b7f4f','a01aee818330be8c','18c4d44b746c5f8c']},
 {title:'日常开发',tag:'开发',id:'69fbec9981f84b43',
  jumps:[['69fbec9981f84b43',13,'迁移到 Rust 后如何验证结果'],['b82b64ef90f76e66',22,'工程师如何分工和审查代码'],['ff44501d216cdf26',12,'智能体时代的版本控制原则'],['de3107dfcb57268b',41,'如何找到优化目标和可靠的评测指标']],
  extras:['69fbec9981f84b43','b82b64ef90f76e66','ff44501d216cdf26','ebb413cc5359756b']}
];
function guideRows(t){
 return library.filter(r=>r.ready&&(r.tags.includes(t.tag)||t.extras.includes(r.id)||t.jumps.some(([id])=>id===r.id)))
}
function guideIndex(){
 const ready=library.filter(r=>r.ready),cut=ready.filter(r=>r.skipped),r=idx.get(current);
 const siteLine=site=>{
  const rows=ready.filter(x=>x.site===site),full=rows.filter(x=>!x.skipped);
  return `<div class="gSite"><a class="gList" href="#${site}?view=ready"><span><strong>${labels[site]}</strong><small>${full.length} 篇已译 · ${site==='google'?'含 1 篇报告摘要':(rows.length-full.length)+' 篇有删节'}</small></span><span>已译列表 ${icon('next',16)}</span></a>${site==='google'?'<a class="gFull" href="#google">看精选</a>':'<a href="#'+site+'?view=full" class="gFull">只看无删节</a>'}</div>`
 };
 const context=r?`<section class="gContext"><small>正在阅读　${esc(publisher(r))}</small><h3>${esc(r.title)} ${badge(r)}</h3><div class="gActions">
 ${r.done||r.excerpt?'<button data-guide-action="body">跳到正文 ↓</button>':''}
 ${$('#chapters details')?'<button data-guide-action="toc">打开目录</button>':''}
 ${doc?'<button data-guide-action="tools">阅读设置</button>':''}${orig(r)}</div></section>`:'';
 return `${context}
 <section class="gFirst"><h3>找已经翻译的文章</h3><p>共 ${ready.length} 篇可以读中文，其中 ${cut.length} 篇有删节。</p>
 <a class="gRecent fieldEntry" href="#fields">跨领域选读 · 科研、工程与管理等八个方向 ${icon('next',15)}</a>
 ${pastLink()}
 <div class="gSites">${siteLine('anthropic')}${siteLine('openai')}${siteLine('google')}${fieldGuide()}</div></section>
 <section><h3>按主题找正文</h3><div class="gThemes">${guideThemes.map((t,i)=>{
   const count=guideRows(t).length;
   return `<button data-guide-topic="${i}"><b>${t.title}</b><span>${count} 篇 ${icon('next',15)}</span></button>`
 }).join('')}</div></section>
 <section><h3>从哪里开始读？</h3><ol class="gSteps"><li>点<strong>文章标题或封面</strong>打开文章。绿色「已译」可以直接读，橙色「有删节」会标出省略处。</li><li>进入文章后，点右下角的<strong>阅读指南 → 跳到正文</strong>，可以越过封面。长文可点「打开目录」直接选小节。</li><li>点「阅读指南」旁的月亮或太阳切换夜间与日间模式。</li><li>点<strong>阅读设置</strong>切换中英对照、调字号或收藏。「翻译中」只显示已完成的段落，「仅目录」只保留原始网址。</li></ol></section>
 <nav class="gLinks"><a href="#anthropic">Anthropic 新闻</a><a href="#anthropic?section=research">研究</a><a href="#anthropic?section=engineering">工程</a><a href="#openai">OpenAI 新闻</a>　<a href="#google">Google 精选</a><a href="#saved">我的收藏</a></nav>`
}
function guideTopic(num){
 const topic=guideThemes[num];
 if(!topic)return guideIndex();
 const rows=guideRows(topic);
 rows.sort((a,b)=>Number(b.id===topic.id)-Number(a.id===topic.id));
 return `<button class="gReturn" data-guide-action="back">${icon('back',16)} 返回指南</button><h3>${topic.title}</h3><p>共 ${rows.length} 篇可读。点标题进入正文。</p>
 <div class="gJumps"><h4>直达重点小节</h4>${topic.jumps.map(([id,para,t])=>{
  const item=idx.get(id);if(!item?.ready)return '';
  return `<a href="${urlOf(item)}?p=${para}"><span><b>${esc(t)}</b><small>${esc(publisher(item))} · ${esc(item.title)}</small></span>${icon('next',17)}</a>`
 }).join('')}</div>
 <a class="gReturn" href="#classics?topic=${pastTopics[num][0]}">往期精选 · ${pastTopics[num][1]} ${icon('next',15)}</a>
 <h4>全部相关文章</h4><div class="gStories">${rows.map(r=>`<a href="${urlOf(r)}"><small>${esc(publisher(r))} · ${stamp(r.date)} ${badge(r)}</small><b>${esc(r.title)}</b></a>`).join('')}</div>`
}
function openGuide(num){
 if(!library.length)return;
 const g=$('#readingGuide');
 closeAll();$('#guideContent').innerHTML=num===undefined?guideIndex():guideTopic(num);
 if(!g.open)g.showModal();
 $('#guideOpen').setAttribute('aria-expanded','true');
 $('#guideContent').scrollTop=0;
 $('#guideClose').focus({preventScroll:true})
}
function guideAction(action){
 if(action==='back'){openGuide();return}
 $('#readingGuide').close();
 if(action==='find'){showFind();return}
 if(action==='body'){
  const start=$('#introText')?.childElementCount?$('#introText'):$('#copy');
  start?.scrollIntoView({block:'start'});return
 }
 if(action==='tools'||action==='toc'){
  const panel=$(action==='tools'?'.readingpanel':'#chapters details');
  if(panel){$('.paper')?.scrollIntoView({block:'start'});panel.open=true;panel.querySelector('summary')?.focus({preventScroll:true})}
 }
}
function setTheme(theme,remember=false){
 const dark=theme==='dark',label=dark?'切换到日间模式':'切换到夜间模式';
 const root=document.documentElement;
 root.dataset.theme=dark?'dark':'light';
 if(!dark&&root.classList.contains('terminalMode')){
  root.classList.remove('terminalMode');
  document.querySelectorAll('[data-oral]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.oral==='light')))
 }
 if(remember)keep('theme',root.dataset.theme);
 document.querySelectorAll('[data-switch-theme]').forEach(el=>{
  el.title=label;
  el.setAttribute('aria-label',label);
  el.innerHTML=icon(dark?'sun':'moon',19);
 })
}
function mountThemes(){
 setTheme(document.documentElement.dataset.theme);
 document.querySelectorAll('[data-switch-theme]').forEach(btn=>{
  btn.onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark',true)
 });
 const system=matchMedia('(prefers-color-scheme: dark)');
 system.addEventListener('change',e=>{if(!storage('theme',null))setTheme(e.matches?'dark':'light')});
 window.addEventListener('storage',e=>{
  if(e.key==='lab:theme'||!e.key)setTheme(initialTheme())
 })
}
mountThemes();
function mountGuide(){
 const box=$('#readingGuide');
 if(!box)return;
 $('#guideOpen').innerHTML=icon('book',18)+'阅读指南';
 $('#guideOpen').onclick=()=>openGuide();
 $('#guideClose').onclick=()=>box.close();
 box.addEventListener('close',()=>$('#guideOpen').setAttribute('aria-expanded','false'));
 box.addEventListener('click',e=>{
  const btn=e.target.closest('button,a');
  if(!btn){
   if(e.target===box){const r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close()}
   return
  }
  if('guideTopic'in btn.dataset)openGuide(Number(btn.dataset.guideTopic));
  else if('guideAction'in btn.dataset)guideAction(btn.dataset.guideAction);
  else if(btn.matches('a')){
   if(btn.hash.startsWith('#read/')&&!current)history.replaceState({y:scrollY},'');
   box.close();
   if(btn.hash===location.hash){const el=document.getElementById('para'+getParam('p'));if(el&&getParam('p'))el.scrollIntoView();else scrollTo(0,0)}
  }
 });
 document.addEventListener('keydown',e=>{
  if((e.key==='?'||e.key==='？'||(e.shiftKey&&e.code==='Slash'))&&(!e.target.matches('input,select,textarea')||e.target.id==='query')&&!$('#finder').open){e.preventDefault();if(box.open)box.close();else openGuide()}
 });
 const args=new URLSearchParams(location.search);
 if(args.has('guide')){
  args.delete('guide');
  history.replaceState(history.state,'',location.pathname+(args.size?'?'+args:'')+location.hash);
  openGuide()
 }
}

async function refresh(){
 const data=await fetch('/api/library').then(r=>r.json());
 const prev=library.map(r=>r.done).join();
 library=data;idx=new Map(data.map(r=>[r.id,r]));
 if(current&&doc&&idx.get(current)?.done>doc.done&&!$('.reload')){
   const b=document.createElement('button');b.className='reload';b.textContent='新译文已到，点击继续阅读';b.onclick=()=>location.reload();$('.sharebar')?.append(b)
 }
 if(prev)await syncSaved();
 if(!prev){
  await syncSaved(null,true);
  pages=await fetch('/pages.json').then(r=>r.json());
  window.addEventListener('hashchange',route);await route();mountGuide()
 }else if(prev!==library.map(r=>r.done).join()&&!current&&!location.hash.startsWith('#about')&&!$('#finder').open&&!$('.dropdown[open]')&&scrollY<80){bar();if(location.hash.startsWith('#classics'))classics();else if(location.hash==='#saved')savedPage();else home()}
}
history.scrollRestoration='manual';
refresh().catch(e=>{console.error(e);$('#main').innerHTML='<p class="loading">连接本地服务失败，请重新打开启动阅读站。</p>'});
setInterval(()=>{if(!document.hidden)refresh().catch(()=>{})},30000);
