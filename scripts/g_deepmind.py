"""Parse Google DeepMind blog posts and publication pages without network or file I/O."""
import re
from urllib.parse import urljoin, urlsplit, urlunsplit, parse_qsl, urlencode


def _text(tag):
    if not tag:
        return ''
    # Keep the punctuation around inline anchors, with a space for explicit line breaks.
    pieces = (' ' if t.name == 'br' else str(t) if t.name is None else ''
              for t in tag.descendants if type(t).__name__ != 'Comment')
    return re.sub(r'\s+', ' ', ''.join(pieces)).strip()


def _destination(base, src):
    u = urlsplit(urljoin(base, src))
    if u.scheme != 'https' or not u.hostname:
        return ''
    params = [(k, v) for k, v in parse_qsl(u.query, keep_blank_values=True)
              if not k.startswith('utm_') and k != '_gl']
    return urlunsplit(u._replace(query=urlencode(params)))


def _picture(tag, url):
    if not tag:
        return ''
    src = tag.get('src') or tag.get('data-src')
    return _destination(url, src) if src else ''


def extract_google(s, url):
    main = s.select_one('main')
    if not main or not main.h1:
        raise ValueError('No DeepMind article heading')
    en = _text(main.h1)
    cover = _picture(main.select_one('.section-cover img.picture__image'), url)
    author = _text(main.select_one('.cover__text--authors, .publication-authors__content'))
    blocks, images, videos, sources = [], [], [], []
    seen = {cover, ''}

    def action(tag):
        href = _destination(url, tag.get('href', ''))
        label = _text(tag.select_one('.button__label') or tag)
        if label and href:
            sources.append([len(blocks), href])
            blocks.append(['p', label + ' — ' + href])

    if main.select_one('.publication-abstract'):
        for tag in main.select('.publication-abstract h2, .publication-abstract p, '
                               '.publication-authors h2, .publication-authors__content, '
                               '.publication-venue h2, .publication-venue__content'):
            if _text(tag):
                blocks.append(['h' if tag.name == 'h2' else 'p', _text(tag)])
        for tag in main.select('.publication-actions a.button[href]'):
            action(tag)
    else:
        for tag in main.select('h2,h3,h4,h5,h6,p,li,pre,tr,figcaption,blockquote,'
                               'img.picture__image,video,a.button[href]'):
            if tag.find_parent(['header', 'aside', 'footer', 'nav', 'noscript',
                                'figure-caption', 'blockquote', 'tr', 'figcaption', 'li', 'pre']):
                continue
            if tag.find_parent(class_=['section-cover', 'card-blog', 'share-list']):
                continue
            if tag.name == 'h2' and _text(tag).casefold() in ('related posts', 'related articles'):
                break
            if tag.name == 'img':
                src = _picture(tag, url)
                if src not in seen:
                    w, h = tag.get('width', ''), tag.get('height', '')
                    ratio = round(int(w)/int(h), 3) if w.isdigit() and h.isdigit() and int(h) else 0
                    images.append([len(blocks), src, ratio])
                    seen.add(src)
                continue
            if tag.name == 'video':
                src = _picture(tag.select_one('source[data-src],source[src]') or tag, url)
                if src not in seen:
                    videos.append([len(blocks), src])
                    seen.add(src)
                continue
            if tag.name == 'a':
                action(tag)
                continue
            text = _text(tag)
            if not text:
                continue
            kind = {'li':'li', 'tr':'tr', 'figcaption':'caption', 'blockquote':'quote',
                    'pre':'code'}.get(tag.name, 'p')
            if tag.name.startswith('h') or text.casefold() in ('acknowledgements', 'acknowledgments'):
                kind = 'h'
            elif tag.name == 'p' and text.startswith('“'):
                kind = 'quote'
            elif tag.name == 'tr':
                text = ' | '.join(_text(c) for c in tag.select('th,td'))
            elif tag.name == 'pre':
                text = tag.get_text().strip()
            blocks.append([kind,text])
    if not blocks:
        raise ValueError('No DeepMind article content')
    return dict(en=en, author=author, cover=cover, blocks=blocks, images=images,
                videos=videos, sources=sources)
