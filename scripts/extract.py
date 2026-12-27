"""Extract text blocks and table rows only. Never run or publish third-party markup."""
from shared import *
from bs4 import BeautifulSoup
from urllib.parse import urljoin
from collections import Counter
import html

def plain(node):
    return re.sub(r'\s+',' ',node.get_text('',strip=False).replace('\u2060','').replace('\u200b','')).strip()
def oral_history(s):
    """Join the runs separated by illustration anchors in the oral history."""
    prefix='self.__next_f.push('
    chunks=[]
    for tag in s.select('script'):
        raw=tag.get_text().strip().rstrip(';')
        if not raw.startswith(prefix):continue
        try:packet=json.loads(raw[len(prefix):-1])
        except ValueError:continue
        if len(packet)>1 and packet[0]==1:chunks.append(packet[1])
    data=None
    for row in ''.join(chunks).splitlines():
        if 'featureClaudeCodeHistory' not in row:continue
        try:content=json.loads(row.split(':',1)[1])[3]['data']
        except (ValueError,KeyError,IndexError,TypeError):continue
        if content.get('chapters'):
            data=content
            break
    if not data:raise ValueError('未找到访谈正文')
    blocks=[['p',data['meta']['seoDescription']]]
    images=[];aside=[];speakers=[]
    for chapter in data['chapters']:
        blocks.append(['h',chapter['title']])
        sequence=chapter['content']
        i=0
        while i<len(sequence):
            b=sequence[i]
            if b.get('_type')!='block':raise ValueError(b['_type'])
            line=''.join(k['text'] for k in b['children'])
            i+=1
            if not line.strip():continue
            if b.get('style')=='h4':
                speakers.append(len(blocks))
                blocks.append(['speaker',line.strip()])
                continue
            media=[]
            while i<len(sequence) and sequence[i]['_type']!='block':
                entry=sequence[i]
                media.append(entry)
                line+=entry.get('inlineLinkText') or entry.get('videoLinkText') or entry.get('photoLinkText') or ''
                i+=1
                if i<len(sequence) and sequence[i].get('style')=='normal':
                    line+=''.join(k['text'] for k in sequence[i]['children'])
                    i+=1
            blocks.append(['p',line.strip()])
            for entry in media:
                if entry['_type']=='historySlackBlock':
                    aside.append(len(blocks))
                    blocks.append(['quote',entry['user']+' · '+entry['time']+'\n'+entry['message']])
                    continue
                image=entry.get('image') or entry.get('video',{}).get('thumbnail')
                if image:images.append([len(blocks),image['url'],round(image['width']/image['height'],3)])
                cap=entry.get('caption') or (image or {}).get('description')
                if cap:blocks.append(['caption',cap])
    blocks.append(['caption',data['footer']['bodyText']])
    assert len(speakers)>0 and images and aside
    return blocks,images

def extract(item,source,folder='inputs'):
    is_a=source=='anthropic'
    url=item['url']
    loc=url
    raw=page(loc)
    if not raw.exists():return
    s=BeautifulSoup(raw.read_text(encoding='utf8',errors='replace'),'lxml')
    if source=='fields':
        from fields_neuroscience import extract_fields as neuroscience
        from fields_practice import extract_fields as practice
        from fields_engineering import extract_fields as engineering
        from fields_philosophy import extract_fields as philosophy
        reader={'www.janelia.org':neuroscience, 'www.cos.io':practice,
                'www.aboutamazon.com':practice,'www.imec-int.com':practice,
                'go.dev':engineering,'aws.amazon.com':engineering,
                'plato.stanford.edu':philosophy}[urlsplit(url).hostname]
        blocks=reader(s,url)['blocks']
    elif source=='google':
        from g_deepmind import extract_google as deepmind
        from g_research import extract_google as research
        from g_antigravity import extract_google as antigravity
        reader={'deepmind.google':deepmind,'research.google':research,'antigravity.google':antigravity}[urlsplit(url).hostname]
        blocks=reader(s,url)['blocks']
    elif url.rstrip('/').endswith('/features/making-of-claude-code'):
        blocks,_=oral_history(s)
    else:
        blocks=standard_blocks(s,is_a,url,item['title'])
    total=''.join(t for k,t in blocks if k!='code')
    id=key(url)
    post=dict(**item,id=id,source=source,length=len(total),blocks=blocks)
    save(WORK/folder/(id+'.json'),post)
    return post

def standard_blocks(s,is_a,url,title):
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
        if el.find_parent('tr') and (el.name=='button' or el.get('aria-hidden')=='true'):continue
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
        if not txt or txt==prev or txt==title or (not ('text-h2' in tag.get('class', []) and txt.isdecimal()) and re.fullmatch(r'(?:\d+:\d+|\d+年\d+月\d+日|[A-Za-z]+ \d+, 20\d\d|\d+|Share|分享|查看更多|查看全部|Read more|View all|Back to top|返回顶部|[←→ ↗]+)',txt)): continue
        if txt in ('继续阅读','Keep reading','Continue reading','相关阅读') and len(blocks)>4: break
        kind={'h2':'h','h3':'h','h4':'h','h5':'h','h6':'h','li':'li','tr':'tr','figcaption':'caption','blockquote':'quote','pre':'code'}.get(tag.name,'p')
        if tag.name=='p' and tag.find_parent('li'):kind='li'
        if tag.name=='p' and tag.find_parent('blockquote'):kind='quote'
        blocks.append([kind,txt])
        prev=txt
    return blocks
