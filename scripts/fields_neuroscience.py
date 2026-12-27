"""Extract Janelia research news, retaining original captions and study links."""
import re
from urllib.parse import urljoin
from datetime import datetime
from html import unescape


def extract_fields(s, url):
    title = s.select_one('h1').get_text(' ', strip=True)
    node = s.select_one('.field-name-body .field-item')
    date = next(x for x in s.stripped_strings if re.fullmatch(r'\d\d/\d\d/\d\d\s*\|', x))
    blocks, images, embeds, sources = [], [], [], []
    for el in node.find_all(['p', 'h2', 'h3', 'iframe']):
        if el.name == 'iframe':
            src = el['src'].replace('embed//','embed/')
            if src.startswith('https://www.youtube.com/embed/'):
                embeds.append([len(blocks),src,1.778])
            continue
        if el.img:
            im = el.img
            images.append([len(blocks),urljoin(url,im['src']),round(int(im['width'])/int(im['height']),3)])
            if im.get('title'):
                cap = re.sub('<[^>]+>', '', unescape(unescape(im['title'])))
                blocks.append(['caption',' '.join(cap.split())])
        text = ' '.join(el.get_text().split())
        if not text or text == '###':
            continue
        kind = 'caption' if embeds and len(blocks)==embeds[-1][0] else 'h' if el.name != 'p' or text=='Citation:' else 'p'
        if 'DOI:' in text:
            doi = re.search(r'DOI:\s*(10\.\d+/[^\s]+)',text)
            if doi:
                sources.append([len(blocks),'https://doi.org/'+doi[1].rstrip('.')])
        blocks.append([kind,text])
    if not blocks:
        raise ValueError('Empty news post')
    return dict(en=title,author='HHMI Janelia Research Campus',
                cover=s.select_one('meta[property="og:image"]')['content'],
                date=datetime.strptime(date.split()[0], '%m/%d/%y').date().isoformat(),
                blocks=blocks,images=images,embeds=embeds,sources=sources)
