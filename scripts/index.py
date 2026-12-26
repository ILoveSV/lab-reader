"""Discover original dates (never sitemap lastmod) for the six-month edition."""
from shared import *
from bs4 import BeautifulSoup as B
from datetime import datetime
from email.utils import parsedate_to_datetime
from urllib.parse import urljoin
A='https://www.anthropic.com/'
O='https://openai.com/news/rss.xml'
AI='https://alignment.anthropic.com/'
sections=['news','research','engineering','science']+['news/'+t for t in 'announcements features models partnerships policy product safeguards security'.split()]+['research/team/'+t for t in 'alignment economics frontier-red-team interpretability societal-impacts'.split()]
def soup(file,style='lxml'):
    return B(file.read_text(encoding='utf8',errors='replace'),style)
def walker(soup):
    parts=[]
    for script in soup.select('script'):
        if script.text.startswith('self.__next_f.push([1,'):
            try: parts.append(json.loads(script.text.split('push(',1)[1][:-1])[1])
            except (IndexError,ValueError): continue
    raw=''.join(parts); decoder=json.JSONDecoder()
    for match in re.finditer(r'\{"_id":',raw):
        try: obj=decoder.raw_decode(raw,match.start())[0]
        except ValueError:continue
        if obj.get('publishedOn') and obj.get('slug') and obj.get('title') and obj.get('articleType'): yield obj
def openai():
    index=[]
    for i in soup(get(O),'xml').select('item'):
        date=str(parsedate_to_datetime(i.pubDate.text).date())
        if START<=date<=END and '/form/' not in i.link.text:
            index.append(dict(url=i.link.text.rstrip('/')+'/',title=i.title.text,date=date,cat=i.category.text if i.category else ''))
    save(WORK/'openai.json',index)
def anthropic(check=False):
    links=[A+t for t in sections]+[AI,A+'sitemap.xml']
    batch(links,3)
    allurls=[l.text for l in soup(get(A+'sitemap.xml'),'xml').select('loc') if re.fullmatch(r'https://www.anthropic.com/(research|news|institute)/[^/]+',l.text) and l.text not in links]
    data={}
    for dest in links[:-2]:
        if not page(dest).exists(): continue
        for obj in walker(soup(page(dest))):
            slug=obj['slug']['current']
            url=A+obj['articleType']+'/'+slug
            data[url]=dict(url=url,date=obj['publishedOn'][:10],cat=obj.get('category') or 'Research',title=obj['title'].replace('\xa0',' '))
    for item in soup(get(AI)).select('a.paper[href],a.note[href]'):
        if not item.select_one('.meta'):continue
        dt=re.search(r'(\w+) (\d+)(?:th|st|nd|rd)?, (2026)',item.select_one('.meta').text)
        if not dt: continue
        date=datetime.strptime(' '.join(dt.groups()),'%B %d %Y').date()
        url=urljoin(AI,item['href']);data[url]=dict(url=url,date=str(date),cat='Alignment Blog',title=item.h3.get_text(' ',strip=True))
    # The Institute's interactive report is dated in the Research directory.
    report='https://institute.anthropic.com/your-thoughts-on-ai'
    if START<='2026-12-10'<=END:
        data[report]=dict(url=report,date='2026-12-10',title='Your thoughts on AI, 2026',cat='Societal Impacts')
    missing=[url for url in allurls if url not in data]
    print('unlisted',len(missing),'of',len(allurls))
    if check: batch(missing,3)
    for url in missing:
        if not page(url).exists(): continue
        soupitem=soup(page(url))
        dt=soupitem.select_one('time[datetime]')
        if not dt or not soupitem.h1: continue
        cat=soupitem.select_one('article header a[href],article a[href^="/research/team/"],article a[href^="/news/"]')
        data[url]=dict(url=url,date=dt['datetime'][:10],cat=cat.get_text(' ',strip=True) if cat and len(cat.text)<36 else ('Research' if '/research/' in url else 'Announcements'),title=soupitem.h1.get_text(' ',strip=True))
    items=sorted((x for x in data.values() if START<=x['date']<=END),key=lambda x:x['date'],reverse=True)
    print('discovered',len(items),flush=True)
    save(WORK/'anthropic.json',items)
    save(WORK/'unchecked.json',[u for u in allurls if u not in data])
if __name__=='__main__':
    openai()
    anthropic('--verify' in sys.argv)
