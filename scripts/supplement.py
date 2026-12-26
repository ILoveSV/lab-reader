"""Recover article credits and intros that sit outside each main text column."""
from media import *
def compact(t):return re.sub(r'\W','',t.casefold())
def discover():
    originals={};extras={};bylines={};kinds=Counter()
    for r in records:
        id=r['id']
        if r.get('listing') or not page(r['url']).exists():continue
        s=soup(page(r['url']));m=s.main or s.body
        if not m:continue
        inputs=read(WORK/'inputs'/(id+'.json'),{}).get('blocks',[])
        if not inputs:continue
        seen=compact(' '.join(t for k,t in inputs))
        def collect(value,kind):
            nonlocal seen
            t=re.sub(r'\s+',' ',value).strip()
            if not t or compact(t) in seen:return
            if len(compact(t))>80 and compact(t)[:33] in seen and compact(t)[-33:] in seen:return
            seen+=compact(t)
            key=hashlib.sha256(t.encode()).hexdigest()[:16]
            originals[key]=t;extras.setdefault(id,[]).append([kind,key]);kinds[kind]+=1
        if r['site']=='openai':
            for h in m.select('h2,h3,h4'):
                if plain(h) not in ('Author','Authors') or not h.find_parent('article'):continue
                text=h.parent.get_text(' ',strip=True)[len(plain(h)):].strip()
                if text and len(text)<450:
                    bylines[id]=text
            for tag in m.select('[data-article-hero-copy-region="support"]'):
                val=plain(tag)
                if len(val)>=38 and not tag.find_parent('button') and tag.name not in ('a','button'):
                    if tag.find('a'):
                        for a in tag.select('a'):
                            value=plain(a).replace('(opens in a new window)','').strip()
                            if value:collect(value,'action')
                    elif tag.name not in ('p','a'):collect(val,'subhead')
            if r['slug']=='how-we-built-intelligent-ui':
                div=m.h1.parent.find_next_sibling('div')
                if div:collect(div.get_text(' ',strip=True),'subhead')
            continue
        if r['slug']=='automated-alignment-researchers':
            for p in m.select('h1 span'):collect(plain(p),'subhead')
            for p in m.select('a[href*="automated-w2s-researcher"]'):
                if plain(p)=='Read the research':collect(plain(p),'action')
        if r['slug']=='multi-agent-research-system':
            for p in m.select('a[href*="skilljar.com"]'):collect(plain(p),'action')
        if r['slug']=='recursive-self-improvement':
            for p in m.select('[class*="_subtitle"]'):collect(plain(p),'subhead')
        if r['slug']=='scaling-agents':
            for p in m.select('header [class*="_subheading"],header [class$="_beat"] p'):
                collect(plain(p),'subhead' if 'subheading' in str(p.get('class')) else 'intro')
        if r['slug']=='measuring-pace-of-ai-development':
            for p in m.select('header [class*="_beat-text"]'):collect(plain(p),'intro')
        if r['slug']=='ebola-response':
            for p in m.select('[class*="_lockup"] p,[class*="_ledeBlock"] p'):collect(plain(p),'intro')
        for p in m.select('.section-authors p'):
            if not re.fullmatch('[A-Za-z]+ [0-9]+, 20[0-9]+',plain(p)):collect(p.get_text(' ',strip=True),'byline')
        for block in m.select('div[class$="_Block"]'):
            if not block.select_one('div[class*="_BlockContent"]'):continue
            group=[]
            for p in block.select('h3,h4,p,li'):
                if p.name=='li' and p.p:continue
                if not plain(p) or compact(plain(p)) in seen:continue
                group.append((plain(p),'title' if p.name in ('h3','h4') else 'credit'))
            if any(k=='credit' for v,k in group):
                for v,k in group:collect(v,k)
    save(WORK/'supp-map.json',extras)
    save(WORK/'bylines.json',bylines)
    save(WORK/'supp.en.json',originals)
    print(len(originals),sum(len(t.split()) for t in originals.values()),len(extras),kinds,len(bylines))
def compile_supplement():
    extras=read(WORK/'supp-map.json')
    bylines=read(WORK/'bylines.json')
    en=read(WORK/'supp.en.json')
    zh=read(WORK/'supp.zh.json')
    assert set(zh)==set(en) and all(isinstance(t,str) and t.strip() for t in zh.values())
    dest={}
    for r in records:
        id=r['id']
        if id in bylines or id in extras:
            item={}
            if id in bylines:item['author']=bylines[id]
            if id in extras:item['extra']=[[k,key,zh[key]] for k,key in extras[id]]
            dest[id]=item
    save(DATA/'supplements.json',dest)
    print('prepared',len(dest))
if __name__=='__main__':
    if '--compile' in sys.argv:compile_supplement()
    else:discover()
