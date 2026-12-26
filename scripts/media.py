"""Attach official illustration URLs and page structure, never remote scripts or HTML."""
from index import A, O, soup, sections
from shared import *
from extract import plain, oral_history
from urllib.parse import urljoin
from collections import Counter

HOSTS=('images.ctfassets.net','assets.claude.com','alignment.anthropic.com','cdn.openai.com','cdn.sanity.io','www.anthropic.com','institute.anthropic.com','openai.com','deploymentsafety.openai.com')
records=read(DATA/'articles.json')
lookup={(e['site'],e['slug']):e['id'] for e in records}
exact={e["url"].rstrip("/"):e["id"] for e in records}
def linkid(tag,site):
    if not tag:return
    target=urljoin(A if site=="anthropic" else "https://openai.com/",tag.get('href','')).rstrip('/')
    if target in exact:return exact[target]
    return lookup.get((site,urlsplit(tag.get('href','')).path.rstrip('/').split('/')[-1]))
def img(src,url=''):
    src=urljoin(url,src or '')
    if urlsplit(src).hostname not in HOSTS or not src.startswith('https://') or len(src)>760: return ''
    if urlsplit(src).hostname in HOSTS[:2]:src=re.sub(r'([?&]w=)\d+',r'\g<1>1280',src)
    return src
def image_tag(tag,url=''):
    return img(tag.get('poster','') or tag.get('src',''),url) if tag else ''
def word(soup,box):
    paths=[t.get('d','') for t in soup.select('header svg[viewbox="'+box+'"] path')]
    assert paths and all(re.fullmatch(r'[A-Za-z0-9\.,\s+-]+',p) for p in paths)
    return [box,paths]
def gethub(name,url):
    local=WORK/name
    return soup(local if local.exists() else get(url))
def block_tables(root,lines):
    # This template uses a series of paragraphs in a grid, with no table tag.
    result={};start=0
    for tag in root.select('div[class$="_headerRow"]'):
        children=tag.parent.find_all(recursive=False)
        cols=len(tag.find_all(recursive=False))
        if cols<2 or len(children)<2 or any(len(tr.find_all(recursive=False))!=cols for tr in children):continue
        values=[['p',plain(cell)] for cell in tag.parent.select('p')]
        if len(values)!=len(children)*cols:continue
        for n in range(start,len(lines)-len(values)+1):
            if lines[n:n+len(values)]==values:
                result[n]=[len(children),cols]
                start=n+len(values)
                break
    return result

def build():
    local=read(DATA/'pages.json',{})
    out={r['id']:{} for r in records if not r.get('listing')}
    covers={}
    zh=read(WORK/'teasers.zh.json',local.get('copy',{}))
    en=read(WORK/'teasers.en.json',{})
    english={v:k for k,v in en.items()}
    page_order={};extra={};tracks=[]
    for n,section in [('an','news'),('ar','research'),('ae','engineering')]:
        s=gethub(n,A+section); root=s.main
        if n=='an':
            logos={'anthropic':word(s,'0 0 570 64'),'small':word(s,'0 0 35 24')}
        if n=='ar':
            for i in root.select('[class*="_list-item"] [style*="mask-image"]')[:7]:
                uri=re.search(r'url\(([^)]+)\)',i['style'])
                if uri:tracks.append(img(uri[1]))
        for a in root.select('a[href]'):
            id=linkid(a,'anthropic')
            if id in out and a.img:
                covers[id]=image_tag(a.img,A)
        for p in root.select('p'):
            opt=english.get(p.get_text(' ',strip=True))
            if opt is None:continue
            a=p.find_parent('a') or p.parent.select_one('a[class*="carousel-info-link"],a[class*="metaTitleLink"]')
            id=linkid(a,'anthropic')
            if id in out:out[id]['summary']=opt
        order=[linkid(a,'anthropic') for a in root.select('a[class*="_title-link"],a[class*="_metaTitleLink"]')]
        page_order["a-"+section]=list(dict.fromkeys(filter(None,order)))
    s=gethub('oz','https://openai.com/zh-Hans-CN/news/')
    logos['openai']=word(s,'0 0 292 78')
    def cards(node):
        ids=[]
        for a in node.select('a[href]'):
            id=linkid(a,'openai')
            if not id:continue
            if a.parent.img and len(a.parent.select('a[href]'))==1:
                src=image_tag(a.parent.img,'https://openai.com/')
                if src and id in out:covers.setdefault(id,src)
                ids.append(id)
        return list(dict.fromkeys(ids))
    page_order['openai']=cards(s.main)
    for a in s.main.select('a[href^="/news/"]'):
        u=urljoin('https://openai.com',a['href'])
        if page(u).exists() and a['href']!='/news/':
            page_order[u.rstrip('/').split('/')[-1]]=cards(soup(page(u)).main)
    for u in ['https://openai.com/research/index/','https://openai.com/safety/']:
        if page(u).exists():cards(soup(page(u)).main)
    for a in gethub('an',A+'news').main.select('a[href*="/features/"]'):
        if a.img:
            extra[a['href'].split('/')[-1]]=image_tag(a.img,A)
    for i,r in enumerate(records):
        id=r['id']
        if id not in out:continue
        info=out[id];file=page(r['url'])
        if not file.exists():continue
        s=soup(file)
        top=s.select_one('meta[property="og:image"]')
        og=img(top.get('content',''),r['url']) if top else ''
        if og:info['social']=og
        if r['slug'] in ('conjectures','claude-opus-5-6-and-sonnet-5-6','claude-fable-and-mythos-5-2','claude-mythos-and-fable-5-1','animating-worlds'):
            poster=image_tag(s.select_one('main video[poster]'),r['url'])
            if poster:info['poster']=poster
        if r['slug']=='making-of-claude-code':
            _,figures=oral_history(s)
            info['figures']=[[n,img(u),ratio] for n,u,ratio in figures if img(u)]
            continue
        root=s.select_one('d-article') or s.article or s.main or s.body
        if 'institute.anthropic.com/your-thoughts' in r['url'] or 'deploymentsafety.openai.com' in r['url']:root=s.main or root
        if r['site']=='openai':
            ids=cards(s.main or root)
            if ids:info['related']=ids[:3]
            title=root.find('h1')
            if title:
                header=title.find_parent(class_=re.compile(r'items-center|items-start'))
                if header:
                    tags=[urlsplit(a['href']).path.rstrip('/').split('/')[-1] for a in header.select('a[href*="/news/"]') if a.text.strip()]
                    if tags:info['topics']=tags
                    first=read(WORK/'inputs'/(id+'.json'),{}).get('blocks',[])
                    if first and any(plain(p)==first[0][1] for p in header.select('p')):
                        info['deck']='by' if first[0][1].startswith(('By ','Written by')) else 'text'
        else:
            header=root.find('header',class_=re.compile('_Header'))
            if header and header.find('h1'):
                info['layout']='article'
                src=image_tag(header.select_one('img[class*="CoverImage"]'),A)
                if src:info['hero']=src
                tags=[a['href'].split('topic=')[-1] for a in header.select('a[href*="topic="]')]
                if tags:info['topics']=list(dict.fromkeys(tags))[:5]
            inner=root.select_one('div[class$="_ContentWrapper"]') or root
            if inner.select_one('div[class*="_body"]'):root=inner
        for bad in root.select('script,style,nav,aside,footer,noscript,svg,button,form,[aria-hidden="true"],.section-authors,.byline,d-citation,[role="navigation"],[class*="_ConstellationPanelSlot"],[class*="_Accordion"]'):
            if bad.find_parent('tr') and (bad.name=='button' or bad.get('aria-hidden')=='true'):continue
            bad.decompose()
        lines=read(WORK/'inputs'/(id+'.json'),{}).get('blocks',[])
        if r['site']=='anthropic':
            grids=block_tables(root,lines)
            if grids:info['grids']=grids
        pos=0;figs=[];seen=set();levels={};links={};notes={};refs={};captions={};accent={}
        for t in root.select('img,video[poster],h2,h3,h4,h5,h6,p,li,pre,tr,figcaption,blockquote,dt,dd'):
            if t.name in ('img','video'):
                if t.find_parent(['header','a','pre','tr','nav','button','footer','film-tile-media']):continue
                if t.find_parent(class_=re.compile('logo|related|avatar|profile-image|author-image|carousel-controls',re.I)):continue
                src=image_tag(t,r['url'])
                if not src or src in seen or src==info.get('hero') or src in covers.values() or not (src.startswith('https://')):continue
                width=t.get('width','')
                if width.isnumeric() and int(width)<165:continue
                if len(figs)>=45:continue
                seen.add(src)
                h=t.get('height','')
                ratio=round(int(width)/int(h),3) if width.isnumeric() and h.isnumeric() and int(h)>0 else 0
                figs.append([pos,src,ratio])
                continue
            if t.find_parent(['tr','pre','figcaption']):continue
            txt=' | '.join(plain(v) for v in t.select('td,th')) if t.name=='tr' else t.get_text().strip() if t.name=='pre' else plain(t)
            if not txt:continue
            for n in range(pos,min(len(lines),pos+6)):
                if txt==lines[n][1]:
                    if t.name in ('h3','h4','h5','h6'):levels[n]=int(t.name[1])
                    if txt in ('Authors','Author') and t.name in ('h2','h3','h4'):info['authorAt']=n
                    if txt in ('Footnotes','Footnote') and t.name in ('h2','h3','h4'):info['notesAt']=n
                    footnode=t if t.get('id') else t.find_parent(id=re.compile('^(?:citation-bottom-|footnote-)[0-9]+$'))
                    entry=re.fullmatch(r'(?:citation-bottom-|footnote-)([0-9]+)',footnode.get('id','')) if footnode else None
                    if entry:notes.setdefault(int(entry[1]),n)
                    if t.name=='figcaption':
                        fig=re.search(r'Figure (\d+)',t.get('style',''))
                        if fig:captions[n]=int(fig[1])
                    if t.name in ('p','li'):
                        for a in t.select('sup a[href],a[role=doc-noteref]'):
                            num=re.fullmatch(r'#(?:footnote-|citation-bottom-)(\d+)',a['href'])
                            if num:refs.setdefault(n,[]).append(int(num[1]))
                        if r['slug'] in ('recursive-self-improvement','project-deal'):
                            for sup in t.select('sup'):
                                if plain(sup).isdecimal():refs.setdefault(n,[]).append(int(plain(sup)))
                    if t.name=='p' and t.strong and len(plain(t.strong))>4 and plain(t.strong)==txt:accent[n]='bold'
                    dests=list(dict.fromkeys(linkid(a,r['site']) for a in t.select('a[href]') if a['href'].startswith(('/','https://openai.com/','https://www.anthropic.com/'))))
                    targets=[v for v in dests if v and v!=id and v in out]
                    if targets:links[n]=targets[:3]
                    pos=n+1;break
        if r['slug']=='writing-tools-for-agents':
            captions_zh=read(WORK/'plus-images.zh.json',local.get('articles',{}).get(id,{}).get('imageNotes',{}))
            if captions_zh:info['imageNotes']=captions_zh
        if r['slug']=='project-deal':
            notes={n+1:i for n,i in enumerate(i for i,(kind,t) in enumerate(lines) if kind=='li')}
            figs=[x for x in figs if x[0]>0]
            papers=[img(a['href']) for a in root.select('p a[href$=".pdf"]') if a['href'].startswith('https://assets.claude.com/')]
            if len(papers)==2:info['papers']=papers
        if 'notesAt' in info and not notes:
            start=info['notesAt']+1
            for n in range(start,len(lines)):
                if lines[n][0]=='h' or (r['slug']=='recursive-self-improvement' and lines[n][0]!='li'):break
                notes.setdefault(n-start+1,n)
        if notes:info['notes']=notes
        if refs:info['refs']=refs
        if captions:info['captions']=captions
        if accent:info['accent']=accent
        if levels:info['levels']=levels
        if links:info['links']=links
        if figs:info['figures']=figs
    inserts=read(WORK/'nested.zh.json',{})
    for id,info in out.items():
        prefaces=inserts.get(id,local.get('articles',{}).get(id,{}).get('prefaces',[]))
        if prefaces:info['prefaces']=prefaces
        cover=covers.get(id) or info.get('hero') or info.get('social')
        if cover:info['cover']=cover
        info.pop('social',None)
        if not info.get('summary') and local.get('articles',{}).get(id,{}).get('summary'):info['summary']=local['articles'][id]['summary']
    print('coverage',Counter(key for v in out.values() for key in v),sum(len(v.get('figures',[])) for v in out.values()),'card images',len(covers))
    print('order',[(k,len(v))for k,v in page_order.items()])
    save(DATA/'pages.json',dict(logos=logos,order=page_order,extra=extra,short=read(WORK/"short.zh.json",local.get("short",{})),topics=read(WORK/"topics.zh.json",local.get("topics",{})),copy=zh,tracks=tracks,articles=out))
if __name__=='__main__':build()
