"""Read public Google Antigravity Blog HTML. No network or file access."""
from urllib.parse import urljoin

from bs4 import NavigableString, Comment


def _text(node):
    """Preserve inline spacing and make hard line breaks legible in a table cell."""
    parts = []
    for child in node.descendants:
        if child.name == "br":
            parts.append(" · ")
        elif isinstance(child, NavigableString) and not isinstance(child, Comment):
            if child.parent.name not in ("style", "script", "svg"):
                if child.parent.name == "sup":
                    parts.append("^" + str(child))
                else:
                    parts.append(str(child))
    return " ".join("".join(parts).split())


def _media(node, url):
    src = node.get("src") or node.get("data-src")
    if not src and node.select_one("source[src]"):
        src = node.select_one("source[src]")["src"]
    if not src:
        raise ValueError("Media source missing")
    try:
        ratio = round(float(node["width"]) / float(node["height"]), 4)
    except (KeyError, ValueError, ZeroDivisionError):
        ratio = round(16/9, 4)
    return urljoin(url, src), ratio


def _figure(section, add):
    """Preserve the authored chart values and each diagram card's expanded text."""
    header = section.find("header")
    if header:
        add("caption", " — ".join(_text(x) for x in header.find_all(["h2", "h3", "p"])))
    groups = section.select("[data-kernel-group]")
    if groups:
        labels = [_text(legend) for legend in section.select(".tpu-chart-legend button")]
        delta = section.select_one("[data-readout-delta]")["data-i18n-template"]
        baseline = _text(section.select_one(".tpu-chart-legend span.legend-pill"))
        add("tr", " | ".join([baseline, *labels, delta.replace("{delta}", "").strip()]))
        for group in groups:
            add("tr", " | ".join(group["data-" + name] for name in
                    ("kernel-label", "carbon", "hydrogen", "delta")))
        return
    cards = section.select("[data-step-card], [data-orch-card]")
    if cards:
        for x in section.select(
            "[data-step-card], [data-orch-card], .loop-banner, .loop-transitions, "
            ".zone-banner, .milestone-chip, .feedback-pill, .flow-arrow, .bi-flow"
        ):
            if x.has_attr("data-step-card") or x.has_attr("data-orch-card"):
                desc = x.get("data-step-summary") or x.get("data-orch-summary")
                fields = " · ".join(x.stripped_strings)
                add("li", fields + (" — " + desc if desc else ""))
            else:
                text = x.get_text(" ", strip=True)
                if any(c.isalpha() for c in text):
                    add("caption", text)
        return
    for part in section.find_all(["p", "li", "figcaption"]):
        if not part.find_parent(["header", "li"]):
            add("caption", _text(part))


def extract_google(s, url):
    """Extract only the article and its byline/hero, never navigation or other posts."""
    root = s.select_one(".post .content-section")
    header = s.select_one(".post .header-section")
    if root is None or header is None:
        raise ValueError("Antigravity blog content missing")
    en = _text(header.select_one("h1"))
    author = " · ".join(_text(x) for x in header.select(".author-name"))
    hero = s.select_one(".post .hero-image-wrapper img")
    hero_video = s.select_one(".post .hero-image-wrapper video")
    blocks, images, videos, embeds = [], [], [], []

    def add(kind, text):
        if text:
            blocks.append([kind, text])

    def add_media(x):
        src, ratio = _media(x, url)
        (videos if x.name == "video" else images).append([len(blocks), src, ratio])
        video_link = x.find_parent(attrs={"data-video-url": True})
        if video_link:
            embeds.append([len(blocks), urljoin(url, video_link["data-video-url"]), ratio])
        if x.get("alt") and not video_link and not x.find_parent("figure"):
            add("caption", x["alt"])

    def walk(parent):
        for x in parent.find_all(recursive=False):
            tag = x.name
            if tag in ("script", "style", "nav", "aside", "button", "form"):
                continue
            if "section-container-sm" in x.get("class", []) and x.select_one("a.download-cta-button"):
                continue
            if tag in ("h2", "h3", "h4", "h5", "h6"):
                add("h", _text(x))
            elif tag in ("p", "figcaption", "caption"):
                for img in x.select("img, video"):
                    add_media(img)
                text = _text(x)
                is_caption = tag != "p" or "caption" in x.get("class", []) or (x.em and text.startswith(("Figure ", "Table ")))
                add("caption" if is_caption else "p", text)
            elif tag in ("img", "video"):
                add_media(x)
            elif tag == "li":
                add("li", _text(x))
            elif tag == "pre":
                add("code", x.get_text().strip("\n"))
            elif tag == "tr":
                add("tr", " | ".join(_text(c) for c in x.find_all(["td", "th"], recursive=False)))
            elif tag == "section" and "post-figure" in parent.get("class", []):
                _figure(x, add)
            elif tag in ("div", "section", "figure", "ul", "ol", "blockquote", "table",
                         "thead", "tbody", "tfoot", "picture", "a"):
                walk(x)

    walk(root)
    out = dict(blocks=blocks, images=images, author=author, en=en,
               cover=_media(hero, url)[0] if hero else "")
    if embeds:
        out["embeds"] = embeds
    if videos:
        out["videos"] = videos
    if hero_video:
        out["cover_video"] = _media(hero_video, url)[0]
    return out
