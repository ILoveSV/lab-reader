"""Extract text blocks and table rows only. Never run or publish third-party markup."""
from shared import *
from bs4 import BeautifulSoup
from urllib.parse import urljoin
from collections import Counter
import html

def plain(node):
    return re.sub(r'\s+',' ',node.get_text('',strip=False).replace('\u2060','').replace('\u200b','')).strip()
def extract(item,source,folder='inputs'):
    is_a=source=='anthropic'
    url=item['url']
    loc=url
    raw=page(loc)
    if not raw.exists():return
    s=BeautifulSoup(raw.read_text(encoding='utf8',errors='replace'),'lxml')
    root=s.select_one('d-article') or s.find('article') or s.find('main') or s.body
    if 'institute.anthropic.com/your-thoughts' in url or 'deploymentsafety.openai.com' in url:
        root=s.find('main') or root
    if is_a:
        # The new Anthropic template uses a generated prefix before _body.
        inner=root.select_one('div[class$="_ContentWrapper"]') or root
        if inner.select_one('div[class*="_body"]'):
            for el in inner.select('div[class*="_ConstellationPanelSlot"], div[class*="_Accordion"]'):
                el.decompose()
            root=inner
    for el in root.select('script,style,nav,aside,footer,noscript,svg,button,form,[aria-hidden="true"],.section-authors,.byline, d-citation, [role="navigation"]'):
        el.decompose()
    for el in list(root.find_all(recursive=False)):
        if re.match('^(继续阅读|继续探索|Keep reading|Continue reading|Related articles|更多文章|相关阅读)',plain(el)):el.decompose()
    for sup in root.select('sup'):
        if not sup.find('a') and plain(sup) in ('λ','0.5'):sup.replace_with('^'+plain(sup))
    blocks=[];prev=''
    for tag in root.select('h2,h3,h4,h5,h6,p,li,pre,tr,figcaption,blockquote,dt,dd'):
        if tag.find_parent(['pre','tr','figcaption']): continue
        if tag.name in ('li','blockquote','dd','dt') and tag.select_one('p,li,h2,h3,h4,pre,tr'):continue
        if tag.name=='li' and tag.select_one('a[href^="#"]') and not is_a and tag.find_parent(class_=re.compile('listContent|TableOfContents|toc-list|Navigation')):continue
        if tag.find_parent('header') and is_a:continue
        if tag.name=='pre': txt=tag.get_text().strip()
        elif tag.name=='tr':txt=' | '.join(plain(t) for t in tag.select('td,th'))
        else:txt=plain(tag)
        if not txt or txt==prev or txt==item['title'] or (not ('text-h2' in tag.get('class', []) and txt.isdecimal()) and re.fullmatch(r'(?:\d+:\d+|\d+年\d+月\d+日|[A-Za-z]+ \d+, 20\d\d|\d+|Share|分享|查看更多|查看全部|Read more|View all|Back to top|返回顶部|[←→ ↗]+)',txt)): continue
        if txt in ('继续阅读','Keep reading','Continue reading','相关阅读') and len(blocks)>4: break
        kind={'h2':'h','h3':'h','h4':'h','h5':'h','h6':'h','li':'li','tr':'tr','figcaption':'caption','blockquote':'quote','pre':'code'}.get(tag.name,'p')
        if tag.name=='p' and tag.find_parent('li'):kind='li'
        if tag.name=='p' and tag.find_parent('blockquote'):kind='quote'
        blocks.append([kind,txt])
        prev=txt
    total=''.join(t for k,t in blocks if k!='code')
    id=key(url)
    post=dict(**item,id=id,source=source,length=len(total),blocks=blocks)
    save(WORK/folder/(id+'.json'),post)
    return post
