"""Extract the article from a Google Research blog page, without I/O or script execution."""
import re
from datetime import datetime
from urllib.parse import urljoin, urlsplit

from bs4 import Comment, NavigableString


# This blog template often omits image dimensions. The values below are the
# intrinsic sizes read from the public PNG IHDR and MP4 video track headers.
_SIZES = {
    'Science-One-1-final.width-1250.png': (1250, 539),
    'Science-One-2.width-1250.jpg': (1250, 502),
    'Science-One-3-Final.width-1250.png': (1250, 280),
    'Science-One-4-Final.width-1250.png': (1250, 342),
    'AgentScaling1_Summary.width-1250.png': (1250, 537),
    'AgentScaling2_Comparison.width-1250.png': (1250, 443),
    'AgentScaling3_TaskPerformanceHERO.width-1250.png': (900, 664),
    'AgentScaling4_Reliability.width-1250.png': (777, 378),
    'AIforSE-Hero1.width-1250.png': (1250, 795),
    'AIforSE-LineGraph2.width-1250.png': (430, 360),
    'AIforSE-FunnelFinal4.width-1250.png': (1250, 559),
    'AntigravityTeamwork_HillClimbing_1x.mp4': (700, 904),
    'AI_code_migrations-MP4-1.mp4': (1080, 1080),
    'AI_code_migrations-MP4-2.mp4': (1920, 1080),
    'AIforSE-ExampleIDE3.mp4': (1536, 864),
}
_SKIP = {'button', 'script', 'style', 'nav', 'noscript', 'svg', 'input', 'aside'}
_KINDS = {
    'h2': 'h', 'h3': 'h', 'h4': 'h', 'h5': 'h', 'h6': 'h',
    'p': 'p', 'li': 'li', 'pre': 'code', 'tr': 'tr',
    'blockquote': 'quote', 'figcaption': 'caption', 'dt': 'p', 'dd': 'p',
}


def _text(node, notes):
    """Keep inline spaces, replace footnote UUID placeholders, omit controls."""
    def parts(el):
        if isinstance(el, Comment):
            return
        if isinstance(el, NavigableString):
            yield str(el)
        elif el and el.name not in _SKIP:
            if el.name == 'footnote' and el.get('id') in notes:
                yield '[' + str(notes[el['id']]) + ']'
            elif el.name == 'br':
                yield ' '
            else:
                for child in el.children:
                    yield from parts(child)
    return re.sub(r'\s+', ' ', ''.join(parts(node)).replace('\u200b', '')).strip()


def _media(el, base):
    if not el:
        return ''
    source = el.get('src') or (el.source.get('src') if el.source else '')
    if not source:
        return ''
    link = urljoin(base, source)
    parsed = urlsplit(link)
    if parsed.scheme == 'https' and parsed.hostname in {
        'storage.googleapis.com', 'research.google', 'www.gstatic.com',
        'lh3.googleusercontent.com', 'lh4.googleusercontent.com', 'blogger.googleusercontent.com',
    }:
        return link
    return ''


def _ratio(tag, link):
    width, height = _SIZES.get(urlsplit(link).path.rsplit('/', 1)[-1], (16, 9))
    try:
        w = float(tag.get('data-original-width') or tag.get('width', 0))
        h = float(tag.get('data-original-height') or tag.get('height', 0))
        if w > 0 and h > 0:
            width, height = w, h
    except (TypeError, ValueError):
        pass
    return round(width / height, 4)


def extract_google(s, url):
    """Return plain blocks and zero-based media anchors. Does not mutate s."""
    page = s.select_one('main .blog-detail-page') or s.select_one('.blog-detail-page') or s.main
    if not page or not page.h1:
        raise ValueError('Expected a Google Research blog detail page')
    note_items = page.select('ol.js-footnotes > li, ol.footnotes > li')
    notes = {li.get('id', '').removeprefix('footnote-item-'): j
             for j, li in enumerate(note_items, 1)}
    en = _text(page.h1, notes)
    front = page.select('.basic-hero--blog-detail__description > p')
    author = ' '.join(_text(p, notes) for p in front[1:])
    date = ''
    if front:
        try:
            date = datetime.strptime(_text(front[0], notes), '%B %d, %Y').date().isoformat()
        except ValueError:
            pass
    cover = _media(page.select_one('.basic-hero img'), url)
    cover_video = _media(page.select_one('.basic-hero video'), url)
    blocks, images, videos = [], [], []

    def emit(kind, text):
        if text:
            blocks.append([kind, text])

    summary = page.select_one('.blog-summary__summary')
    if summary:
        for p in summary.find_all('p', recursive=False) or [summary]:
            emit('p', _text(p, notes))

    def walk(el):
        if el.name in _SKIP or el.get('aria-hidden') == 'true':
            return
        if re.search(r'display\s*:\s*none', el.get('style', ''), re.I):
            return
        if el.name == 'table' and 'tr-caption-container' in el.get('class', []):
            for media in el.select('img,video'):
                walk(media)
            for caption in el.select('td.tr-caption'):
                emit('caption', _text(caption, notes))
            return
        if el.name in ('video', 'img'):
            link = _media(el, url)
            if link:
                dst = images if el.name == 'img' else videos
                dst.append([len(blocks), link, _ratio(el, link)])
            return
        kind = _KINDS.get(el.name)
        if kind == 'tr':
            emit(kind, ' | '.join(_text(c, notes) for c in el.find_all(['td', 'th'], recursive=False)))
            return
        if kind == 'code':
            emit(kind, el.get_text().strip())
            return
        if kind == 'li' and el.find(['ol', 'ul'], recursive=False):
            for child in el.children:
                if getattr(child, 'name', '') in ('ol', 'ul'):
                    walk(child)
                else:
                    emit('li', _text(child, notes))
            return
        if kind:
            if el.find_parent(class_='caption') or el.find_parent('figcaption'):
                kind = 'caption'
            emit(kind, _text(el, notes))
            return
        for child in el.find_all(recursive=False):
            walk(child)

    sections = page.select('section.component-as-block') or page.select('.blog-detail-wrapper > .rich-text')
    for section in sections:
        if not section.find_parent('section', class_='component-as-block'):
            walk(section)
    if not blocks:
        raise ValueError('No article blocks in Google Research page')
    if note_items:
        emit('h', 'Footnotes')
        for j, item in enumerate(note_items, 1):
            emit('p', f'[{j}] ' + _text(item, notes))
    return dict(blocks=blocks, images=images, cover=cover, author=author, en=en,
                videos=videos, cover_video=cover_video, date=date)
