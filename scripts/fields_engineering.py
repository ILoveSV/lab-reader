"""Pure HTML extraction for the Go Blog and AWS Builders' Library (Builder Center)."""
from datetime import datetime
from urllib.parse import urljoin, urlsplit
import re


def _flat(tag):
    return " ".join(tag.get_text().replace("\ufeff", "").replace("\u200b", "").split())


def _ratio(img):
    size = re.search(r"[?&]imgSize=(\d+)x(\d+)", img["src"])
    try:
        w, h = size.groups() if size else (img["width"], img["height"])
        return round(float(w) / float(h), 4)
    except (ValueError, KeyError, ZeroDivisionError):
        return round(16/9, 4)


def extract_fields(s, url):
    """Extract displayed text, code, figures and paragraph-level citations in DOM order."""
    blocks, sources, images = [], [], []
    base = url
    host = urlsplit(url).hostname
    if host == "go.dev":
        article = s.select_one("main .Article")
        body = article.select_one(".markdown")
        en = _flat(article.select_one("h1:not(.small)"))
        *names, stamp = article.select_one(".author").stripped_strings
        author = ", ".join(names)
        try:
            date = datetime.strptime(stamp, "%d %B %Y").date().isoformat()
        except ValueError:
            author, date = ", ".join([*names, stamp]), ""
    elif host in ("aws.amazon.com", "builder.aws.com"):
        body = s.select_one("main .slate-editor")
        en = _flat(s.select_one("main h1"))
        base = s.select_one('meta[property="og:url"]')["content"]
        author = s.select_one('meta[name="author"]')["content"]
        profile = s.select_one('main a[href^="/community/@"]')
        if profile and " " not in author:
            author += " (" + profile["href"].rsplit("/", 1)[-1] + ")"
        stamp = s.select_one('meta[property="article:published_time"]')
        date = stamp["content"][:10] if stamp else ""
        subtitle = s.select_one('meta[name="description"]')
        if subtitle and subtitle["content"] in _flat(s.main):
            blocks.append(["p", subtitle["content"]])
    else:
        raise ValueError("Unsupported engineering article host")
    if not body:
        raise ValueError("Missing article body")

    def add(kind, tag, prefix=""):
        text = tag.get_text().strip("\n") if kind == "code" else _flat(tag)
        if kind == "tr":
            text = " | ".join(_flat(x) for x in tag.select("td, th"))
        if not text:
            return
        pos = len(blocks)
        blocks.append([kind, prefix + text])
        for a in tag.select("a[href]"):
            target = urljoin(base, a["href"])
            if urlsplit(target).scheme in ("http", "https") and [pos, target] not in sources:
                sources.append([pos, target])

    def walk(parent, item=False):
        for tag in parent.find_all(recursive=False):
            name = tag.name
            if name in ("nav", "script", "style", "aside", "button", "form"):
                continue
            if name in ("pre", "tr", "figcaption", "caption"):
                add({"pre": "code", "tr": "tr"}.get(name, "caption"), tag)
            elif name in ("h2", "h3", "h4", "h5", "h6"):
                add("h", tag)
            elif name == "li" and tag.find(["p", "pre"], recursive=False):
                walk(tag, item=True)
            elif name == "div" and tag.find(["ol", "ul"], recursive=False):
                walk(tag)
            elif name in ("p", "li", "img") or (
                name == "div" and {"slate-p", "slate-img"}.intersection(tag.get("class", []))
            ):
                for img in ([tag] if name == "img" else tag.select("img[src]")):
                    src = urljoin(base, img["src"])
                    if urlsplit(src).scheme == "https":
                        images.append([len(blocks), src, _ratio(img)])
                        if img.get("alt") and not img.find_parent("figure"):
                            blocks.append(["caption", img["alt"]])
                add("li" if item or name == "li" else "p", tag)
            else:
                walk(tag)

    walk(body)
    return dict(url=url, en=en, date=date, author=author, images=images, cover="",
                blocks=blocks, sources=sources, scope="")
