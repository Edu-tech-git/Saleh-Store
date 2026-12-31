#!/usr/bin/env python3
"""Audit the built static site without network requests or third-party dependencies.

Run after build: python3 scripts/audit-static.py dist
Exits nonzero for errors, provides URL-specific findings, and optionally writes a JSON report.
This is a static output check, not a browser, Lighthouse, or Google indexing test.
"""
import argparse
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path, PurePosixPath
import re
from urllib.parse import unquote, urljoin, urlsplit, urlunsplit
import xml.etree.ElementTree as ET


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.tags = []
        self.title = []
        self.h1 = []
        self.schemas = []
        self.stack = []
        self.capture = None
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self.tags.append((tag, a))
        if tag in ('title', 'h1') or tag == 'script' and a.get('type') == 'application/ld+json':
            self.capture = tag
            self.stack = []
        if tag == 'h1':
            self.h1.append('')

    def handle_data(self, data):
        if self.capture:
            self.stack.append(data)

    def handle_endtag(self, tag):
        if tag != self.capture:
            return
        value = ''.join(self.stack).strip()
        if tag == 'title':
            self.title.append(value)
        elif tag == 'h1':
            self.h1[-1] = value
        else:
            self.schemas.append(value)
        self.capture = None

    def attrs(self, tag):
        return [a for t, a in self.tags if t == tag]

    def meta(self, name):
        return [a.get('content', '') for a in self.attrs('meta')
                if a.get('name') == name or a.get('property') == name]

    def rel(self, kind):
        return [a for a in self.attrs('link') if kind in a.get('rel', '').split()]


def url_clean(url):
    p = urlsplit(url)
    return urlunsplit((p.scheme, p.netloc, p.path, '', ''))


def run(root):
    issues, pages, assets = [], {}, set()
    def err(page, check, detail):
        issues.append({'url': page, 'check': check, 'detail': detail})

    try:
        sitemap = ET.parse(root / 'sitemap.xml').getroot()
        urls = [e.text.strip() for e in sitemap.findall('.//{*}loc') if e.text]
    except (ET.ParseError, OSError) as e:
        return {'pages': 0, 'assets': 0, 'errors': [{'url': 'sitemap.xml', 'check': 'sitemap', 'detail': str(e)}]}
    if not urls:
        return {'pages': 0, 'assets': 0, 'errors': [{'url': 'sitemap.xml', 'check': 'sitemap', 'detail': 'no URLs'}]}
    base = urlsplit(min(urls, key=lambda u: len(urlsplit(u).path)))
    prefix = base.path.rstrip('/') + '/'
    known = set(urls)
    for u, count in Counter(urls).items():
        if count > 1:
            err(u, 'duplicate-sitemap-url', str(count))

    def local_target(url, raw):
        if not raw or raw.startswith(('data:', 'mailto:', 'tel:', 'javascript:', 'blob:')):
            return None
        resolved = urlsplit(urljoin(url, raw))
        if resolved.netloc != base.netloc or resolved.scheme != base.scheme:
            return None
        # Same host outside project is not a valid internal project asset/page reference.
        if not resolved.path.startswith(prefix):
            return (resolved, None)
        rel = unquote(resolved.path[len(prefix):])
        parts = PurePosixPath(rel).parts
        if any(part == '..' for part in parts):
            return (resolved, None)
        path = root.joinpath(*parts)
        if resolved.path.endswith('/') or path.is_dir():
            path = path / 'index.html'
        return resolved, path

    for url in urls:
        p = urlsplit(url)
        target = local_target(url, url)
        if p.scheme != 'https' or p.netloc != base.netloc or p.query or p.fragment or not p.path.endswith('/'):
            err(url, 'sitemap-canonical-url', 'must be clean project HTTPS URL ending in slash')
        if not target or target[1] is None or not target[1].is_file():
            err(url, 'missing-page', 'no output file in build directory')
            continue
        try:
            pages[url] = Page(target[1].read_text(encoding='utf-8'))
        except (OSError, UnicodeError, ValueError) as e:
            err(url, 'parse', str(e))

    titles, descriptions = {}, {}
    for url, page in pages.items():
        expected_lang = 'en' if urlsplit(url).path[len(prefix):].startswith('en/') else 'ar'
        html = page.attrs('html')
        expected_dir = 'ltr' if expected_lang == 'en' else 'rtl'
        if len(html) != 1 or html[0].get('lang') != expected_lang or html[0].get('dir') != expected_dir:
            err(url, 'locale', f'expected {expected_lang}/{expected_dir}')
        if len(page.h1) != 1 or not page.h1[0].strip():
            err(url, 'h1', f'expected one nonempty H1; found {len(page.h1)}')
        for key, vals, seen in [('title', page.title, titles), ('description', page.meta('description'), descriptions)]:
            if len(vals) != 1 or not vals[0].strip():
                err(url, key, 'expected one nonempty value')
            elif vals[0].strip() in seen:
                err(url, 'duplicate-' + key, 'also on ' + seen[vals[0].strip()])
            else:
                seen[vals[0].strip()] = url
        canonical = [a.get('href') for a in page.rel('canonical')]
        if canonical != [url]:
            err(url, 'canonical', repr(canonical))
        if any('noindex' in v.lower() for v in page.meta('robots')):
            err(url, 'indexability', 'sitemap page contains noindex')

        alternates = [(a.get('hreflang'), a.get('href')) for a in page.rel('alternate') if a.get('hreflang')]
        other_url = url.replace(prefix + 'en/', prefix, 1) if expected_lang == 'en' else url[:len(base.scheme+'://'+base.netloc+prefix)]+'en/'+url[len(base.scheme+'://'+base.netloc+prefix):]
        ar, en = (other_url, url) if expected_lang == 'en' else (url, other_url)
        expected = {'ar': ar, 'en': en, 'x-default': ar}
        if len(alternates) != 3 or dict(alternates) != expected or not {ar, en} <= known:
            err(url, 'hreflang', f'expected {expected}, got {dict(alternates)}')

        if page.meta('og:url') != [url]:
            err(url, 'og:url', 'must match canonical')
        og_images = page.meta('og:image')
        if len(og_images) != 1 or not og_images[0]:
            err(url, 'og:image', 'missing/duplicate image')
        if not page.schemas:
            err(url, 'json-ld', 'no JSON-LD block')
        for block in page.schemas:
            try:
                value = json.loads(block)
                if not isinstance(value, (dict, list)):
                    err(url, 'json-ld', 'expected object or array')
            except json.JSONDecodeError as e:
                err(url, 'json-ld', str(e))
        ids = [a['id'] for _, a in page.tags if a.get('id')]
        for duplicate, count in Counter(ids).items():
            if count > 1:
                err(url, 'duplicate-id', duplicate)

        refs = [(x, 'og:image') for x in og_images]
        for tag, a in page.tags:
            if tag == 'img' and 'alt' not in a:
                err(url, 'image-alt', a.get('src', '(no src)'))
            if tag in ('img', 'script', 'source', 'video', 'audio', 'iframe'):
                if a.get('src'):
                    refs.append((a['src'], tag + ':src'))
                if a.get('poster'):
                    refs.append((a['poster'], tag + ':poster'))
                if a.get('srcset') and not a['srcset'].startswith('data:'):
                    refs.extend((v.strip().split()[0], tag + ':srcset') for v in a['srcset'].split(',') if v.strip())
            if tag == 'link' and any(k in a.get('rel','').split() for k in ['stylesheet','icon','preload','manifest','apple-touch-icon']):
                if a.get('href'):
                    refs.append((a['href'], 'link:' + a.get('rel','')))
            if tag == 'a' and a.get('href') and a['href'] != '#':
                refs.append((a['href'], 'a:href'))
        for raw, kind in refs:
            target = local_target(url, raw)
            if target is None:
                continue
            resolved, file = target
            if file is None or not file.is_file():
                err(url, 'broken-local-reference', kind + ' ' + raw)
                continue
            if kind != 'a:href':
                assets.add(str(file.relative_to(root)))
            elif resolved.fragment:
                clean = url_clean(resolved.geturl())
                page_to = pages.get(clean)
                if page_to and not any(a.get('id') == unquote(resolved.fragment) for _, a in page_to.tags):
                    err(url, 'broken-anchor', raw)
    return {'pages': len(pages), 'assets': len(assets), 'errors': issues}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path, nargs='?', default=Path('dist'))
    parser.add_argument('--json', type=Path, dest='report')
    args = parser.parse_args()
    result = run(args.directory.resolve())
    for e in result['errors']:
        print(f"FAIL [{e['check']}] {e['url']}: {e['detail']}")
    print(f"Checked {result['pages']} sitemap pages, {result['assets']} unique local assets; {len(result['errors'])} errors.")
    if args.report:
        args.report.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    raise SystemExit(bool(result['errors']))

