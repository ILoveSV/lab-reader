"""Extract reading text, figures and citations from local public-page snapshots."""
from datetime import datetime
from urllib.parse import urljoin, urlsplit
import re

from bs4 import Comment, NavigableString, Tag


def _norm(text):
    return ' '.join(text.split())


def _meta(s, field):
    node = s.find('meta', property=field) or s.find('meta', attrs={'name': field})
    return node.get('content', '').strip() if node else ''


class _Article:
    def __init__(self, soup, url):
        self.url = url
        self.blocks, self.images, self.sources = [], [], []
        self.data = dict(blocks=self.blocks, images=self.images, sources=self.sources, scope='',
                         en=_norm(soup.h1.get_text()), author=_meta(soup, 'author'), date='',
                         cover=_meta(soup, 'og:image'))

    def add(self, kind, text, links=()):
        text = _norm(text)
        if not text or text == '###':
            return
        for link in links:
            dest = urljoin(self.url, link.strip())
            if dest == 'http://osf.io':
                dest = 'https://osf.io'
            if urlsplit(dest).scheme == 'https' and [len(self.blocks), dest] not in self.sources:
                self.sources.append([len(self.blocks), dest])
        self.blocks.append([kind, text])

    def image(self, img, src='', ratio=None):
        src = urljoin(self.url, src or img['src'])
        if ratio is None:
            try:
                ratio = float(img['width']) / float(img['height'])
            except (ValueError, KeyError, ZeroDivisionError):
                ratio = 16/9
        self.images.append([len(self.blocks), src, ratio])


def _cos(s, page):
    posted = s.select_one('.postinner_date').get_text().strip().strip(',').replace('.', '')
    posted = re.sub(r'(?<=\d)(st|th|nd|rd)\b', '', posted)
    for fmt in ('%B %d, %Y', '%b %d, %Y'):
        try:
            page.data['date'] = datetime.strptime(posted, fmt).date().isoformat()
            break
        except ValueError:
            pass
    for para in s.select('#hs_cos_wrapper_post_body :is(p,li,h2,h3,h4)'):
        if para.name == 'p' and para.find_parent('li'):
            continue
        text, links = [], []

        def flush():
            val = _norm(''.join(text))
            if para.name.startswith('h') or val.startswith(('Unpacking model performance',
                    'About ', 'Reproducibility refers to', 'Replicability refers to', 'Robustness refers to')):
                kind = 'h'
            else:
                kind = 'li' if para.name == 'li' else 'p'
            if page.url.endswith('predicting-replicability-challenge-round-1-results-round-2-opportunity'):
                if val.startswith('Replicability refers to'):
                    kind = 'p'
                if val in ('Round 1 Results', 'Opportunity to Participate in Round 2'):
                    kind = 'h'
            page.add(kind, val, links)
            text.clear()
            links.clear()

        for item in para.descendants:
            if isinstance(item, Comment):
                continue
            if isinstance(item, NavigableString):
                text.append(str(item))
            elif item.name == 'br':
                flush()
            elif item.name == 'img':
                flush()
                page.image(item)
            elif item.name == 'a' and item.get('href'):
                links.append(item['href'])
        flush()


def _amazon(s, page):
    page.data.update(en=_norm(s.title.get_text()), date=_meta(s, 'article:published_time')[:10])
    containers = s.select('.articleBody > article > .contentContainer.block')
    if 'Jeffrey P. Bezos' in containers[-2].get_text():
        page.data['author'] = 'Jeffrey P. Bezos'
    elif any('Andy Jassy' in div.get_text() for div in containers):
        page.data['author'] = 'Andy Jassy' + (' · Jeffrey P. Bezos' if 'Jeffrey P. Bezos' in containers[-1].get_text() else '')
    for div in containers:
        links = [a['href'] for a in div.select('a[href]')]
        for img in div.select('img[src]'):
            page.image(img)
            if '1997 letter to shareholders' in img.get('alt', '').lower():
                page.add('h', '1997 letter to shareholders (Reprinted from the 1997 annual report)')
        parts = []
        for node in div.descendants:
            if isinstance(node, Tag) and node.name == 'br':
                parts.append(' ')
            elif isinstance(node, NavigableString) and not isinstance(node, Comment):
                parts.append(f'[{node}]' if node.find_parent('sup') else str(node))
        body = _norm(''.join(parts))
        kind = 'li' if div.li else 'p'
        italic = div.select_one('.italicText')
        bold = div.select_one('.boldText')
        if div.select_one('h2,h3,h4') or (italic and body == _norm(italic.get_text())):
            kind = 'h'
        elif bold and body.startswith(_norm(bold.get_text()) + '.'):
            title = _norm(bold.get_text())
            page.add('h', title)
            body = body[len(title)+1:]
        page.add(kind, body, links)


def extract_fields(s, url):
    page = _Article(s, url)
    host = urlsplit(url).hostname
    if host in {'cos.io', 'www.cos.io'}:
        _cos(s, page)
    elif host in {'aboutamazon.com', 'www.aboutamazon.com'}:
        _amazon(s, page)
    elif host in {'imec-int.com', 'www.imec-int.com'}:
        _imec(s, page)
    else:
        raise ValueError(host)
    if not page.blocks:
        raise ValueError('empty article')
    return page.data


def _imec(s, page):
    from urllib.parse import parse_qs
    root = s.select_one('div.article,div.press')
    date = root.select_one('[class*="sidebar_date"] p:last-child')
    if date:
        page.data['date'] = datetime.strptime(_norm(date.get_text()), '%d %B %Y').date().isoformat()
    names = [_norm(t.get_text()) for t in root.select('[class*="sidebar_authors-item-pname"]')]
    page.data['author'] = ', '.join(names) or 'imec'

    def src(img):
        # Decode the Next.js image wrapper; use the public origin of this page.
        path = img['src']
        original = parse_qs(urlsplit(path).query).get('url', [path])[0]
        if urlsplit(original).hostname == 'drupal.imec-int.com':
            original = urlsplit(original).path
        return urljoin(page.url, original)

    sizes = {src(img): float(img['width']) / float(img['height'])
             for img in root.select('img[src][width][height]') if img.get('height', '').isdigit() and int(img['height'])}
    reading = False
    selectors = ('h1,p,h2,h3,h4,li,[class*="article_hero-summary-title"],'
                 '[class*="imageblock_imageblock-image"] img, [class*="gallery_image__"] img,'
                 '[class*="gallery_image-description"] .wysiwyg,[class*="sidebar_authors-item-top-info"]')
    for node in root.select(selectors):
        if node.name == 'h1':
            reading = True
            continue
        if not reading:
            continue
        val = _norm(node.get_text(' ' if 'sidebar_authors-item-top-info' in ' '.join(node.get('class', [])) else ''))
        if node.find('sup'):
            val = _norm(''.join(('^' if part.find_parent('sup') else '') + str(part)
                                for part in node.strings))
        if node.name == 'h2' and val in {'Read more', 'Discover more'}:
            break
        if node.name == 'img':
            path = src(node)
            page.image(node, path, sizes.get(path))
            continue
        if (node.find_parent(class_=re.compile(r'sidebar_date|sidebar_contactpersons|contact_contact-cta'))
                or val.startswith(('Do you want regular updates', 'Share this article on', 'Contact us'))):
            continue
        kind = 'p'
        if node.name in {'h2', 'h3', 'h4'} or val in {'Summary', 'More:', 'About imec'}:
            kind = 'h'
        elif val.startswith('Figure ') or node.find_parent(class_=re.compile('gallery_image-description')):
            kind = 'caption'
        elif node.name == 'li':
            kind = 'li'
        page.add(kind, val, (a['href'] for a in node.select('a[href]')))
