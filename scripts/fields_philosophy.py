"""Extract SEP entry text, excluding navigation and end matter."""
import re
from datetime import datetime
from urllib.parse import urljoin
from bs4 import Comment, NavigableString


def _text(node):
    """Keep inline formatting boundaries and the variables in inference rules."""
    if isinstance(node, Comment):
        return ''
    if isinstance(node, NavigableString):
        return str(node)
    if node.name == 'br':
        return ' '
    text = ''.join(_text(n) for n in node.children)
    if node.name == 'sub':
        return text.translate(str.maketrans('0123456789+ijn', '₀₁₂₃₄₅₆₇₈₉₊ᵢⱼₙ'))
    return text


def _plain(tag):
    return ' '.join(_text(tag).split())


def extract_fields(s, url):
    """Return independent reading blocks and source metadata from an SEP page."""
    en = _plain(s.select_one('#article h1'))
    dates = _plain(s.select_one('#pubinfo'))
    revised = re.search(r'(?:substantive revision|First published) \w+ (\w+ \d+, \d+)$', dates)
    if not revised:
        raise ValueError('Unrecognized SEP publication date: ' + dates)
    date = datetime.strptime(revised.group(1), '%b %d, %Y').date().isoformat()
    credit = _plain(s.select_one('#article-copyright'))
    author = credit.split(' by ', 1)[1].split('<', 1)[0].strip()
    blocks, images, sources = [], [], []
    for part in s.select('#preamble, #main-text'):
        for tag in part.select('h2,h3,h4,h5,h6,p,blockquote,li,dt,figcaption,img,tr'):
            if tag.find_parent(['blockquote','tr','li','figcaption']):
                continue
            n = len(blocks)
            if tag.name == 'img':
                w, h = tag.get('width',''), tag.get('height','')
                ratio = round(int(w)/int(h), 3) if w.isdigit() and h.isdigit() and int(h) else 0
                images.append([n, urljoin(url, tag['src']), ratio])
                continue
            kind = {'li':'li', 'blockquote':'quote', 'dt':'quote',
                    'figcaption':'caption', 'tr':'tr'}.get(tag.name, 'p')
            if tag.name.startswith('h'):
                kind = 'h'
            text = _plain(tag)
            if tag.name == 'dt':
                text += '  ' + _plain(tag.find_next_sibling('dd'))
            if tag.name == 'tr':
                text = ' | '.join(_plain(t) for t in tag.select('td,th'))
            if not text:
                continue
            for a in tag.select('a[href]'):
                if not a['href'].startswith('#'):
                    sources.append([n, urljoin(url, a['href'])])
            blocks.append([kind, text])
    if not blocks:
        raise ValueError('No SEP article body')
    return dict(url=url, en=en, date=date, author=author, blocks=blocks, images=images,
                cover='', sources=sources)
