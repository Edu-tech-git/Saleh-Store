#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Ingest saleh_products.txt + assets/products/* into data/products.json and public/img/.

Repeatable pipeline (same every run):
  1. parse  saleh_products.txt  -> one record per product
  2. map    each product to its photos in assets/products/ by slug prefix
  3. cut    the product off its background, plate it on the shop backdrop
            (#EAEAEA, 1200x900, fit 1080x820 from y=48, soft shadow),
            export <name>.webp + <name>-600.webp
  4. diff   against the live data/products.json and print what changes
  5. write  only with --accept

Usage:
  python3 scripts/ingest-products.py                      # dry run, no writes
  python3 scripts/ingest-products.py --accept             # write data + images
  python3 scripts/ingest-products.py --dir /tmp/fixture --out /tmp/out --accept

Exit codes: 0 ok / dry run, 2 input problems (nothing written), 3 photo needs a manual cut.
"""
import argparse, json, os, re, sys, unicodedata
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ---------------------------------------------------------------- image recipe
CANVAS = (1200, 900)
BACKDROP = (234, 234, 234)
FIT = (1080, 820)      # max product box
TOP = 48               # product top edge
SHADOW_OFFSET = 4
SHADOW_BLUR = 16
SHADOW_ALPHA = 0.13
WEBP_QUALITY = 82
THUMB_W = 600
IMG_EXTS = ('.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif', '.avif')

# ---------------------------------------------------------------- txt format
# key aliases, Arabic or English. value may be inline or a "|" block.
KEYS = {
    'name':      ['name', 'product', 'الاسم', 'اسم المنتج', 'اسم'],
    'slug':      ['slug', 'الرابط', 'السلج', 'الاسم-بالانجليزي'],
    'price':     ['price', 'السعر', 'سعر'],
    'short':     ['short', 'short_description', 'shortdesc', 'الوصف القصير', 'وصف قصير', 'الوصف-القصير'],
    'long':      ['long', 'long_description', 'description', 'الوصف', 'الوصف الطويل', 'التفاصيل'],
    'category':  ['category', 'الفئة', 'القسم', 'section'],
    'group':     ['group', 'المجموعة', 'مجموعة'],
    'variants':  ['variants', 'colors', 'colours', 'الألوان', 'الالوان', 'ألوان'],
    'condition': ['condition', 'الحالة'],
    'images':    ['images', 'photos', 'الصور', 'صور'],
    'chips':     ['chips', 'chip', 'المميزات', 'مميزات', 'نقاط'],
    'chips_en':  ['chips_en'],
    'specs':     ['specs', 'spec', 'المواصفات', 'مواصفات'],
    'points':    ['points', 'points_list', 'النقاط'],
    'title':     ['title', 'العنوان'],
    'brand':     ['brand', 'الماركة', 'ماركة'],
    'name_en':   ['name_en', 'name-en', 'english_name'],
    'short_en':  ['short_en', 'short-en'],
    'long_en':   ['long_en', 'long-en'],
}
ALIAS = {a.lower(): k for k, al in KEYS.items() for a in al}
# keys that start a new block when they repeat inside one chunk
BLOCK_START = ('name', 'slug')

AR_DIGITS = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')
AR2LAT = {
    'ا': 'a', 'أ': 'a', 'إ': 'e', 'آ': 'a', 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'g',
    'ح': 'h', 'خ': 'kh', 'د': 'd', 'ذ': 'z', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh',
    'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'k',
    'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'و': 'w', 'ي': 'y', 'ى': 'a',
    'ة': 'a', 'ء': '', 'ئ': 'e', 'ؤ': 'o',
}


def norm(s):
    """lowercase, keep latin+digits only -> used to match his slug to the live one."""
    s = unicodedata.normalize('NFKD', str(s or ''))
    return re.sub(r'[^a-z0-9]', '', s.lower())


def slugify(s):
    s = (s or '').strip()
    latin = re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()).strip('-')
    if latin and re.search(r'[a-z]', latin):
        return re.sub(r'-+', '-', latin)
    tr = ''.join(AR2LAT.get(ch, ch) for ch in s)
    tr = re.sub(r'[^a-z0-9]+', '-', tr.lower()).strip('-')
    return re.sub(r'-+', '-', tr) or 'product'


# ---------------------------------------------------------------- parsing
def read_text(path):
    for enc in ('utf-8-sig', 'utf-8', 'cp1256', 'cp1252'):
        try:
            with open(path, encoding=enc) as f:
                return f.read()
        except UnicodeDecodeError:
            continue
    raise SystemExit('cannot decode ' + path)


def split_blocks(text):
    chunks, cur = [], []
    for raw in text.splitlines():
        line = raw.rstrip()
        if re.match(r'^\s*(-{3,}|={3,}|\*{3,})\s*$', line):
            if cur:
                chunks.append(cur)
            cur = []
            continue
        if not line.strip():
            if cur:
                chunks.append(cur)
            cur = []
            continue
        if line.lstrip().startswith('#'):
            continue
        cur.append(raw)
    if cur:
        chunks.append(cur)
    # a chunk may still hold several products when there were no blank lines
    out = []
    for ch in chunks:
        seen, part = set(), []
        for line in ch:
            m = re.match(r'^\s*([^:：]{1,30})\s*[:：]\s*(.*)$', line)
            key = ALIAS.get(m.group(1).strip().lower()) if m else None
            if key in BLOCK_START and key in seen and part:
                out.append(part)
                part = []
                seen = set()
            if key:
                seen.add(key)
            part.append(line)
        if part:
            out.append(part)
    return out


def parse_block(lines, idx):
    rec, warn = {}, []
    i = 0
    while i < len(lines):
        line = lines[i]
        m = re.match(r'^\s*([^:：]{1,30})\s*[:：]\s*(.*)$', line)
        if not m:
            if rec.get('_last'):
                rec[rec['_last']] += '\n' + line.strip()
            else:
                warn.append('line ignored (no "key: value"): ' + line.strip()[:60])
            i += 1
            continue
        raw_key, val = m.group(1).strip().lower(), m.group(2).strip()
        key = ALIAS.get(raw_key)
        if not key:
            warn.append('unknown key "%s" ignored' % raw_key)
            i += 1
            continue
        if val in ('|', '>', '|-'):
            buf = []
            i += 1
            while i < len(lines):
                nxt = lines[i]
                if re.match(r'^\s*([^:：]{1,30})\s*[:：]\s*', nxt) and ALIAS.get(re.match(r'^\s*([^:：]{1,30})\s*[:：]', nxt).group(1).strip().lower()):
                    break
                if not nxt.strip():
                    if buf:
                        buf.append('')
                    i += 1
                    continue
                if not nxt.startswith((' ', '\t')):
                    break
                buf.append(nxt.strip())
                i += 1
            rec[key] = '\n'.join(buf).strip()
            rec['_last'] = key
            continue
        rec[key] = val
        rec['_last'] = key
        i += 1
    rec.pop('_last', None)
    rec['_block'] = idx
    rec['_warnings'] = warn
    return rec


def parse_price(raw):
    """-> (price:int|None, warning|None). Only a single plain number is accepted."""
    if raw is None:
        return None, None
    t = str(raw).translate(AR_DIGITS).replace(',', ' ').strip()
    if t in ('', '-', '—', 'لا يوجد', 'none', 'n/a', 'NA'):
        return None, None
    nums = re.findall(r'\d+(?:\.\d+)?', t)
    if not nums:
        return None, 'price has no number: %r' % raw
    if len(nums) > 1:
        return None, 'price looks like a range or a list (%r) - needs one number' % raw
    if re.search(r'من|إلى|الي|تبدأ|starting|from', t):
        return None, 'price has "from/to" wording (%r) - needs one number' % raw
    v = float(nums[0])
    return (int(v) if v == int(v) else v), None


def parse_list(raw):
    if not raw:
        return []
    return [x.strip() for x in re.split(r'[,\n،]+', str(raw)) if x.strip()]


# ---------------------------------------------------------------- photo mapping
def list_assets(adir):
    if not os.path.isdir(adir):
        return []
    return sorted(f for f in os.listdir(adir) if f.lower().endswith(IMG_EXTS))


def photos_for(slug, files, explicit=None):
    """Deterministic: <slug>-1.jpg, <slug>-2.jpg ... or any file whose stem starts with <slug>-"""
    if explicit:
        want = [w.lower() for w in explicit]
        hits = [f for f in files if f.lower() in want]
        missing = [w for w in want if w not in [h.lower() for h in hits]]
        return hits, missing, []
    stem_of = lambda f: os.path.splitext(f)[0].lower()
    exact = [f for f in files if stem_of(f) == slug.lower()]
    pref = [f for f in files if re.match(r'^' + re.escape(slug.lower()) + r'[-_][a-z0-9]', stem_of(f))]
    hits = exact + pref
    order = {}
    for f in hits:
        m = re.search(r'[-_](\d+)$', stem_of(f))
        order[f] = (0, int(m.group(1))) if m else (1, stem_of(f))
    hits.sort(key=lambda f: order[f])
    return hits, [], []


def view_token(fname):
    s = os.path.splitext(os.path.basename(fname))[0].lower()
    for tok in ('front', 'back', 'side', 'top', 'open', 'box', 'pack', 'قدام', 'ورا'):
        if re.search(r'(^|[-_])' + tok + r'($|[-_])', s):
            return tok
    return ''


# ---------------------------------------------------------------- image pipeline
def border_pixels(rgb, w=6):
    a = np.asarray(rgb).astype(np.int16)
    h, wd, _ = a.shape
    ring = np.concatenate([
        a[:w].reshape(-1, 3), a[h - w:].reshape(-1, 3),
        a[:, :w].reshape(-1, 3), a[:, wd - w:].reshape(-1, 3)])
    return ring


def cut_out(path):
    """Return (RGBA, meta) or (None, meta) when the photo needs a manual cut."""
    try:
        im = Image.open(path)
    except Exception:
        # HEIC/AVIF from a phone: Pillow cannot read those here, ImageMagick can
        import shutil, subprocess, tempfile
        conv = shutil.which('convert') or '/opt/instinct/media/bin/convert'
        tmp = tempfile.mktemp(suffix='.png')
        subprocess.run([conv, path, tmp], check=True, capture_output=True)
        im = Image.open(tmp)
        path = tmp
    im = im.convert('RGB')
    w, h = im.size
    if max(w, h) > 2400:
        im.thumbnail((2400, 2400), Image.LANCZOS)
        w, h = im.size
    smooth = im.filter(ImageFilter.GaussianBlur(1.6))
    ring = border_pixels(smooth)
    bg = np.median(ring, axis=0)
    spread = float(np.percentile(np.abs(ring - bg).max(axis=1), 75))
    flat = spread <= 26          # is the background flat enough to trust?
    tol = int(max(14, min(60, 4 * spread + 10)))
    a = np.asarray(smooth).astype(np.int16)
    cand = (np.abs(a - bg).max(axis=2) <= tol)      # background-like pixels
    meta = {'bg': [int(v) for v in bg], 'spread': round(spread, 1), 'flat': flat, 'tol': tol}
    if not cand.any():
        meta['why'] = 'no background-like pixels found - needs a manual cut'
        return None, meta
    # keep only the background that is actually reachable from the frame edge
    mi = Image.fromarray(np.repeat((cand * 255).astype(np.uint8)[:, :, None], 3, axis=2), 'RGB')
    step = max(8, min(w, h) // 60)
    seeds = [(x, 0) for x in range(0, w, step)] + [(x, h - 1) for x in range(0, w, step)] + \
            [(0, y) for y in range(0, h, step)] + [(w - 1, y) for y in range(0, h, step)]
    for s in seeds:
        if cand[s[1], s[0]]:
            ImageDraw.floodfill(mi, s, (0, 255, 0), thresh=0)
    bgmask = (np.asarray(mi) == np.array([0, 255, 0], dtype=np.uint8)).all(axis=2)
    fg = ~bgmask
    frac = float(fg.mean())
    meta['fg_fraction'] = round(frac, 3)
    ys, xs = np.where(fg)
    if not len(ys):
        meta['why'] = 'nothing found in front of the background'
        return None, meta
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    meta['bbox'] = [int(x0), int(y0), int(x1), int(y1)]
    border_fg = (fg[0].mean() + fg[-1].mean() + fg[:, 0].mean() + fg[:, -1].mean()) / 4
    meta['border_contact'] = round(float(border_fg), 3)
    box_fill = frac / max(1e-6, ((x1 - x0 + 1) * (y1 - y0 + 1)) / float(w * h))
    meta['box_fill'] = round(float(box_fill), 3)
    if not flat:
        meta['why'] = 'background is not flat (spread %.0f) - needs a manual cut' % spread
        return None, meta
    if frac < 0.04:
        meta['why'] = 'almost nothing separated from the background (%.1f%%) - needs a manual cut' % (frac * 100)
        return None, meta
    if frac > 0.88:
        meta['why'] = 'background fill leaked (%.0f%% kept) - needs a manual cut' % (frac * 100)
        return None, meta
    if border_fg > 0.06:
        meta['why'] = 'the product touches the frame edge (%.0f%%) - reshoot with margin' % (border_fg * 100)
        return None, meta
    if box_fill < 0.18:
        meta['why'] = 'subject is scattered in the frame (box fill %.2f) - needs a manual cut' % box_fill
        return None, meta
    alpha = Image.fromarray((fg * 255).astype(np.uint8), 'L').filter(ImageFilter.GaussianBlur(1.1))
    alpha = alpha.point(lambda v: 0 if v < 24 else (255 if v > 232 else v))
    out = im.convert('RGBA')
    out.putalpha(alpha)
    return out.crop((x0, y0, x1 + 1, y1 + 1)), meta


def plate(rgba):
    """Place the cut product on the shop backdrop with the standard soft shadow."""
    w, h = rgba.size
    s = min(FIT[0] / float(w), FIT[1] / float(h))
    nw, nh = max(1, int(round(w * s))), max(1, int(round(h * s)))
    prod = rgba.resize((nw, nh), Image.LANCZOS)
    x = (CANVAS[0] - nw) // 2
    y = (CANVAS[1] - nh) // 2
    # shadow: the product silhouette squashed and blurred, sitting just under it
    sw, shh = max(1, int(nw * 0.94)), max(1, int(nh * 0.16))
    sm = prod.getchannel('A').resize((sw, shh), Image.LANCZOS).filter(ImageFilter.GaussianBlur(max(3, nw // 70)))
    sarr = np.asarray(sm).astype(np.float32) / 255.0 * SHADOW_ALPHA
    shadow_layer = Image.new('RGBA', (sw, shh), (0, 0, 0, 0))
    shadow_layer.putalpha(Image.fromarray((sarr * 255).astype(np.uint8), 'L'))
    canvas = Image.new('RGBA', CANVAS, BACKDROP + (255,))
    sx = (CANVAS[0] - sw) // 2
    sy = y + nh - int(shh * 0.35) + SHADOW_OFFSET
    canvas.alpha_composite(shadow_layer, (sx, sy))
    layer = Image.new('RGBA', CANVAS, (0, 0, 0, 0))
    layer.paste(prod, (x, y), prod)
    return Image.alpha_composite(canvas, layer).convert('RGB')


def write_image(img, outdir, stem):
    os.makedirs(outdir, exist_ok=True)
    full = os.path.join(outdir, stem + '.webp')
    img.save(full, 'WEBP', quality=WEBP_QUALITY, method=6)
    tw = THUMB_W
    th = max(1, int(round(img.size[1] * tw / float(img.size[0]))))
    img.resize((tw, th), Image.LANCZOS).save(os.path.join(outdir, stem + '-%d.webp' % tw), 'WEBP', quality=WEBP_QUALITY, method=6)
    return os.path.getsize(full)


# ---------------------------------------------------------------- data generation
def icon_for(text):
    t = (text or '').lower()
    for k, ic in (('ram', 'ram'), ('رام', 'ram'), ('ssd', 'disk'), ('هارد', 'disk'), ('معالج', 'cpu'), ('core', 'cpu'),
                  ('كارت', 'gpu'), ('شاشة', 'laptop'), ('واتساب', 'chat'), ('whatsapp', 'chat')):
        if k in t:
            return ic
    return 'check'


def chips_from(short, explicit, explicit_en):
    if explicit:
        ar = parse_list(explicit)
        en = parse_list(explicit_en) if explicit_en else ar
        return {'ar': ar[:5], 'en': en[:5]}
    # his own words, split on the separators Arabic copy actually uses
    frags = [f.strip(' .،') for f in re.split(r'[،,·]| و(?=\S)', short or '') if f.strip(' .،')]
    frags = [f for f in frags if len(f) <= 28][:4]
    if not frags and short and short.strip():
        frags = [short.strip()[:28]]
    return {'ar': frags, 'en': frags} if frags else None


def specs_from(block):
    out = []
    for line in (block or '').splitlines():
        line = line.strip()
        if not line or '=' not in line:
            continue
        left, right = line.split('=', 1)
        k_ar, _, k_en = left.partition('|')
        v_ar, _, v_en = right.partition('|')
        k_ar, v_ar = k_ar.strip(), v_ar.strip()
        out.append({'k': {'ar': k_ar, 'en': (k_en.strip() or k_ar)},
                    'v': {'ar': v_ar, 'en': (v_en.strip() or v_ar)}})
    return out


def points_from(block, short, lang):
    lines = [l.strip() for l in (block or '').splitlines() if l.strip()]
    if not lines:
        return []
    out = []
    for l in lines:
        b = re.match(r'^([-•*–]|\d+[.)])\s*', l)
        t = l[b.end():].strip() if b else l
        if t:
            out.append({'i': icon_for(t), 't': t})
    return out


def versions_for(prod, variants, live):
    """One version per colour when colours are given, else the single standard version."""
    name = prod['name']
    if variants:
        out = []
        for v in variants:
            key = slugify(v) or v
            img = next((im for im in prod['images'] if ('-' + key + '-') in (im['src'] + '-')), None)
            if not img:
                continue            # a colour with no photo stays out of the picker
            out.append({'id': key, 'ram': 0, 'gpu': 'none',
                        'label': {'ar': v, 'en': v},
                        'sub': {'ar': '', 'en': ''},
                        'img': {'src': img['src'], 'thumb': img['thumb'],
                                'alt': {'ar': '%s اللون %s' % (name, v), 'en': '%s in %s' % (name, v)}},
                        'msg': {'ar': 'عايز أسأل عن %s، اللون: %s' % (name, v),
                                'en': 'Hi, I would like to ask about the %s, colour: %s' % (name, v)}})
        if out:
            return out
    live_v = (live or {}).get('versions') or []
    if live_v and len(live_v) == 1 and not live_v[0].get('img'):
        v = json.loads(json.dumps(live_v[0]))
        v['msg'] = {'ar': 'عايز أسأل عن %s' % name, 'en': 'Hi, I would like to ask about the %s' % name}
        return [v]
    return [{'id': 'std', 'ram': 0, 'gpu': 'none',
             'label': {'ar': 'نسخة واحدة', 'en': 'Single version'},
             'sub': {'ar': '', 'en': ''},
             'msg': {'ar': 'عايز أسأل عن %s' % name, 'en': 'Hi, I would like to ask about the %s' % name}}]


def faq_for(price, live):
    if (live or {}).get('faq'):
        return live['faq']
    if price is None:
        return []
    n = '{:,}'.format(price)
    return [{'q': {'ar': 'السعر كام؟', 'en': 'How much is it?'},
             'a': {'ar': '%s ج.م. دوس اطلب على واتساب والرسالة بتوصلنا ومعاها اسم المنتج.' % n,
                   'en': 'EGP %s. Tap order on WhatsApp and the message reaches us with the product name.' % n}}]


def long_sections(text, lang):
    """Free text -> the renderer's [{h, items:[{i,t}]}] shape without inventing facts."""
    lines = [l.strip() for l in (text or '').splitlines()]
    items = []
    for l in lines:
        if not l:
            continue
        bullet = re.match(r'^([-•*–]|\d+[.)])\s*', l)
        t = l[bullet.end():].strip() if bullet else l
        if t:
            items.append({'i': icon_for(t), 't': t})
    if not items:
        return []
    return [{'h': 'التفاصيل' if lang == 'ar' else 'Details', 'items': items}]


def seo_for(name, short, lang, brand=None):
    if lang == 'ar':
        title = ('%s | الصالح للكمبيوتر' % name)[:70]
        desc = re.sub(r'\s+', ' ', short or '')[:158]
    else:
        title = ('%s | Al-Saleh Computer' % name)[:70]
        desc = re.sub(r'\s+', ' ', short or '')[:158]
    return {'title': title, 'desc': desc}


def build_record(rec, photos, live, site):
    """Merge his record over the live product (keeps URLs/ids stable)."""
    warn = list(rec['_warnings'])
    name = rec.get('name', '').strip()
    if not name:
        raise ValueError('block %d has no name' % rec['_block'])
    slug_in = (rec.get('slug') or '').strip()
    live_by_norm = {norm(p.get('name')): p for p in live}
    match = None
    if slug_in:
        match = next((p for p in live if p.get('slug') == slug_in or p.get('id') == slug_in), None)
    if not match:
        match = live_by_norm.get(norm(name))
    if not match and photos:
        stem = os.path.splitext(photos[0])[0]
        for p in live:
            if stem.lower().startswith(p.get('slug', 'x').lower()):
                match = p
                break
    base = json.loads(json.dumps(match)) if match else None
    slug = (base or {}).get('slug') or slug_in or slugify(name)
    if slug_in and base and norm(slug_in) != norm(base['slug']):
        warn.append('his slug "%s" maps to the live URL slug "%s" (kept, so the page URL does not change)' % (slug_in, base['slug']))
    price, pw = parse_price(rec.get('price'))
    if pw:
        warn.append(pw)
    cat = (rec.get('category') or '').strip().lower()
    if cat:
        cat = 'laptops' if re.search(r'laptop|لابتوب', cat) else ('accessories' if re.search(r'access|اكسسوار|أكسسوار', cat) else cat)
    elif base:
        cat = base.get('category')
    else:
        cat = 'laptops' if re.search(r'laptop|لابتوب|notebook', name, re.I) else 'accessories'
        warn.append('category not given - guessed "%s" from the name' % cat)
    if cat not in site.get('categories', []):
        warn.append('category "%s" is not one of %s' % (cat, site.get('categories')))
    grp = (rec.get('group') or '').strip().lower() or (base or {}).get('group', '')
    if cat == 'accessories' and not grp:
        if re.search(r'playstation|ps[234]|بلايستيشن', name, re.I):
            grp = 'playstation'
        elif re.search(r'wireless|لاسلكي|2\.4', name, re.I):
            grp = 'wireless'
        else:
            grp = 'wired'
        warn.append('group not given - guessed "%s"' % grp)
    variants = parse_list(rec.get('variants')) or (base or {}).get('variants') or []
    rec_out = {
        'id': (base or {}).get('id') or slug,
        'slug': slug,
        'published': True,
        'category': cat,
        'brand': (rec.get('brand') or (base or {}).get('brand') or name.split()[0]),
        'name': name,
        'title': {'ar': (rec.get('title') or name).strip(), 'en': (rec.get('title') or name).strip()},
        'short': {'ar': (rec.get('short') or '').strip(), 'en': (rec.get('short_en') or '').strip()},
        'long': {'ar': long_sections(rec.get('long'), 'ar'), 'en': long_sections(rec.get('long_en'), 'en')},
        'seo': {'ar': seo_for(name, rec.get('short'), 'ar'), 'en': seo_for(name, rec.get('short_en') or rec.get('short'), 'en')},
        'condition': (rec.get('condition') or (base or {}).get('condition') or ('used' if cat == 'laptops' else 'new')),
        'group': grp,
        'images': [],
        'points': {'ar': [], 'en': []},
        'faq': [],
        'versions': [],
        'variants': variants,
    }
    rec_out['chips'] = chips_from(rec.get('short'), rec.get('chips'), rec.get('chips_en'))
    rec_out['specs'] = specs_from(rec.get('specs'))
    for k in ('cpuFamily', 'cpu', 'storage', 'screen', 'sort'):
        if base and k in base:
            rec_out[k] = base[k]
    if cat == 'accessories':
        rec_out.setdefault('cpuFamily', '-')
        rec_out.setdefault('cpu', '-')
        rec_out.setdefault('storage', '-')
        rec_out.setdefault('screen', '0')
    if not rec_out['short']['ar']:
        warn.append('short description is empty')
    if not rec_out['long']['ar']:
        warn.append('long description is empty')
    if not rec_out['short']['en']:
        warn.append('no English short description - the EN page needs one before it goes live')
    if not rec_out['long']['en']:
        warn.append('no English long description - the EN page needs one before it goes live')
    if price is not None:
        rec_out['price'] = price
    return rec_out, match, warn


def finalize(prod, rec, match, price):
    """Fill the fields that depend on the finished photo list."""
    prod['versions'] = versions_for(prod, parse_list(rec.get('variants')) or (match or {}).get('variants') or [], match)
    prod['faq'] = faq_for(price, match)
    pts_ar = points_from(rec.get('points'), rec.get('short'), 'ar')
    if not pts_ar:
        for sec in prod['long']['ar']:
            pts_ar.extend(sec['items'][:5])
    prod['points']['ar'] = pts_ar[:6]
    prod['points']['en'] = (points_from(rec.get('points'), rec.get('short'), 'en') or prod['points']['ar'])[:6]
    if not prod['points']['ar']:
        prod['points']['ar'] = [{'i': 'check', 't': prod['short']['ar']}] if prod['short']['ar'] else []
        prod['points']['en'] = [{'i': 'check', 't': prod['short']['en']}] if prod['short']['en'] else []
    return prod


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dir', default=ROOT, help='repo root holding saleh_products.txt')
    ap.add_argument('--assets', default=None, help='photo folder (default <dir>/assets/products)')
    ap.add_argument('--out', default=None, help='image output folder (default <dir>/public/img)')
    ap.add_argument('--data', default=None, help='data folder (default <dir>/data)')
    ap.add_argument('--accept', action='store_true', help='write data and images')
    ap.add_argument('--report', default=None, help='write a JSON report here')
    args = ap.parse_args()

    txt = os.path.join(args.dir, 'saleh_products.txt')
    assets = args.assets or os.path.join(args.dir, 'assets', 'products')
    outdir = args.out or os.path.join(args.dir, 'public', 'img')
    data_dir = args.data or os.path.join(args.dir, 'data')
    report = {'source': txt, 'assets': assets, 'accepted': bool(args.accept), 'products': [], 'problems': [], 'orphans': []}

    if not os.path.exists(txt):
        report['problems'].append('saleh_products.txt is not in the repo yet')
        print('MISSING: %s' % txt)
        files = list_assets(assets)
        print('assets/products: %d file(s)%s' % (len(files), (' -> ' + ', '.join(files[:10])) if files else ''))
        if args.report:
            json.dump(report, open(args.report, 'w'), ensure_ascii=False, indent=2)
        return 2

    live = []
    lf = os.path.join(data_dir, 'products.json')
    if os.path.exists(lf):
        live = json.load(open(lf, encoding='utf-8'))
    site = json.load(open(os.path.join(data_dir, 'site.json'), encoding='utf-8')) if os.path.exists(os.path.join(data_dir, 'site.json')) else {}
    files = list_assets(assets)
    recs = [parse_block(b, i) for i, b in enumerate(split_blocks(read_text(txt)))]
    print('%d product block(s) in %s' % (len(recs), os.path.basename(txt)))
    print('%d photo file(s) in %s' % (len(files), assets))
    used = set()
    fatal = False
    built = []          # records that are safe to write
    for rec in recs:
        explicit = parse_list(rec.get('images'))
        name = rec.get('name', '').strip()
        slug_in = (rec.get('slug') or '').strip() or slugify(name)
        photos, missing, _ = photos_for(slug_in, files, explicit)
        used.update(photos)
        row = {'slug_in': slug_in, 'name': name, 'photos': photos, 'warnings': list(rec['_warnings']), 'images': []}
        print('\n- %s  [%s]' % (name or '(no name)', slug_in))
        if missing:
            row['warnings'].append('listed photos not found: %s' % ', '.join(missing))
        if not photos:
            row['warnings'].append('no photos match %s-* in assets/products' % slug_in)
        print('  photos: %s' % (', '.join(photos) if photos else 'NONE'))
        try:
            prod, match, warn = build_record(rec, photos, live, site)
        except ValueError as e:
            row['warnings'].append(str(e))
            report['products'].append(row)
            fatal = True
            continue
        row['warnings'].extend(warn)
        # English is written from his Arabic and goes to the owner for review before it publishes,
        # so a product whose EN copy is still to be written is flagged, never filled silently.
        row['needs_en'] = not (prod['short']['en'] and prod['long']['en'])
        row['slug'] = prod['slug']
        row['price'] = prod.get('price')
        row['live'] = None
        if match:
            row['live'] = {'slug': match.get('slug'), 'price': match.get('price'), 'name': match.get('name')}
            diffs = []
            if (match.get('price') or None) != (prod.get('price') or None):
                diffs.append('price %s -> %s' % (match.get('price'), prod.get('price')))
            if norm(match.get('name')) != norm(prod.get('name')):
                diffs.append('name %r -> %r' % (match.get('name'), prod.get('name')))
            row['diff'] = diffs
            print('  live: %s price=%s  %s' % (match.get('slug'), match.get('price'), ('; '.join(diffs) if diffs else 'no change to price/name')))
        else:
            row['diff'] = ['new product']
            print('  live: NEW')
        # images
        for i, f in enumerate(photos):
            src = os.path.join(assets, f)
            rgba, meta = cut_out(src)
            tok = view_token(f)
            row['images'].append({'file': f, 'cut': bool(rgba), 'meta': meta})
            if not rgba:
                print('    %s -> needs a manual cut: %s' % (f, meta.get('why')))
                row['warnings'].append('%s needs a manual cut: %s' % (f, meta.get('why')))
                continue
            img = plate(rgba)
            if i == 0:
                stem = prod['slug'] + ('-' + tok if tok else '')
            else:
                stem = '%s-%d' % (prod['slug'], i + 1)
            alt_ar = prod['name'] + (' من قدام' if tok == 'front' else ' من ورا' if tok == 'back' else ' - صورة %d' % (i + 1))
            alt_en = prod['name'] + (' front' if tok == 'front' else ' back' if tok == 'back' else ' - photo %d' % (i + 1))
            prod['images'].append({'src': '/img/%s.webp' % stem, 'thumb': '/img/%s-%d.webp' % (stem, THUMB_W),
                                   'alt': {'ar': alt_ar, 'en': alt_en}})
            row['images'][-1]['out'] = stem
            print('    %s -> /img/%s.webp  (%s)' % (f, stem, 'ok' if meta.get('flat') else 'check'))
            if args.accept:
                size = write_image(img, outdir, stem)
                row['images'][-1]['bytes'] = size
        prod = finalize(prod, rec, match, prod.get('price'))
        if not prod['images']:
            row['warnings'].append('no usable photo - product not written')
        if prod['images'] and all(i['cut'] for i in row['images']):
            built.append(prod)
        elif photos:
            row['warnings'].append('held back: not every photo passed the cut check')
            fatal = True
        report['products'].append(row)
    en_todo = [r['slug'] for r in report['products'] if r.get('needs_en')]
    if en_todo:
        print('\nEN copy still to be written and sent for review: %s' % ', '.join(en_todo))
    orphans = [f for f in files if f not in used]
    if orphans:
        report['orphans'] = orphans
        print('\n%d photo(s) in assets/products match no product: %s' % (len(orphans), ', '.join(orphans[:12])))
    for row in report['products']:
        for w in row['warnings']:
            print('WARN %s: %s' % (row['slug_in'], w))

    if args.accept:
        # replace matched products in place (order kept), append the new ones at the end
        by_slug = {p['slug']: p for p in built}
        live_slugs = {p.get('slug') for p in live}
        rebuilt = [by_slug.get(p.get('slug'), p) for p in live]
        for p in built:
            if p['slug'] not in live_slugs:
                rebuilt.append(p)
        json.dump(rebuilt, open(lf, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
        print('\nwrote %s (%d products: %d updated, %d new, %d untouched)' % (
            lf, len(rebuilt), len([p for p in built if p['slug'] in live_slugs]),
            len([p for p in built if p['slug'] not in live_slugs]), len(live) - len([p for p in built if p['slug'] in live_slugs])))
    else:
        print('\ndry run - nothing written. Re-run with --accept to write.')
    if args.report:
        json.dump(report, open(args.report, 'w'), ensure_ascii=False, indent=2)
    return 3 if fatal else 0


if __name__ == '__main__':
    sys.exit(main())
