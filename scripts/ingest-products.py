#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Ingest saleh_products.txt + assets/products/* into data/products.json and public/img/.

Repeatable pipeline (same every run):
  1. parse  saleh_products.txt  -> one record per product
  2. map    each product to the photos it names in assets/products/
  3. cut    the product off its background, plate it on the shop backdrop
            (#EAEAEA, 1200x900, fit 1080x820, centred, soft shadow),
            export <name>.webp + <name>-600.webp
  4. diff   against the live data/products.json and print what changes
  5. write  only with --accept

The txt format is the one the owner has in his guide:
  - keys are English and lowercase, one per line
  - blocks are separated by a blank line
  - values are Arabic
  - specs:    النوع = سلكي | الماركة = GAMMA
  - chips:    USB 2.0, Dual shock, 12 زرار
  - variants: 8GB = 450 | 16GB = 550
  - photos:   gamma-gt-202-1.jpg, gamma-gt-202-2.jpg
  - a line that is not one of the keys below belongs to the value above it, so a long
    description can run over as many lines as it likes

Usage:
  python3 scripts/ingest-products.py                      # dry run, no writes
  python3 scripts/ingest-products.py --accept             # write data + images
  python3 scripts/ingest-products.py --dir /tmp/fixture --out /tmp/out --accept

Exit codes: 0 ok / dry run, 2 input problems (nothing written), 3 a photo needs a manual cut.
"""
import argparse, hashlib, json, os, re, sys, unicodedata
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ---------------------------------------------------------------- image recipe
CANVAS = (1200, 900)
BACKDROP = (234, 234, 234)
FIT = (1080, 820)      # max product box
TOP = 48               # unused for centring, kept for reference
SHADOW_OFFSET = 4
SHADOW_BLUR = 16
SHADOW_ALPHA = 0.13
WEBP_QUALITY = 82
THUMB_W = 600
MID_W = 800
IMG_EXTS = ('.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif', '.avif')

# ---------------------------------------------------------------- txt keys
# The guide's keys are the English ones. The Arabic spellings stay accepted so a block typed
# in Arabic still lands on the right field instead of being swallowed as prose.
KEYS = {
    'name':     ['name', 'الاسم', 'اسم المنتج', 'اسم'],
    'slug':     ['slug', 'الرابط'],
    'price':    ['price', 'السعر', 'سعر'],
    'category': ['category', 'الفئة', 'القسم'],
    'group':    ['group', 'المجموعة'],
    'short':    ['short', 'الوصف القصير', 'وصف قصير'],
    'long':     ['long', 'الوصف', 'الوصف الطويل', 'التفاصيل'],
    'chips':    ['chips', 'المميزات', 'مميزات'],
    'specs':    ['specs', 'المواصفات'],
    'variants': ['variants', 'الألوان', 'الالوان', 'النسخ'],
    'photos':   ['photos', 'الصور', 'صور'],
    'condition': ['condition', 'الحالة'],
    'title':    ['title', 'العنوان'],
    'brand':    ['brand', 'الماركة'],
    # not in the guide, accepted silently if they ever appear
    'name_en':  ['name_en', 'english_name'],
    'short_en': ['short_en'],
    'long_en':  ['long_en'],
}
ALIAS = {a.lower(): k for k, al in KEYS.items() for a in al}
KEYISH = re.compile(r'^([a-z][a-z_]{0,20})\s*:\s*(.*)$')   # guide keys are lowercase English

CATS = {
    'لابتوب': 'laptops', 'لاب توب': 'laptops', 'laptop': 'laptops', 'laptops': 'laptops',
    'كمبيوتر': 'desktops', 'كمبيوتر مكتبي': 'desktops', 'desktop': 'desktops', 'desktops': 'desktops', 'pc': 'desktops',
    'شاشة': 'monitors', 'شاشه': 'monitors', 'monitor': 'monitors', 'monitors': 'monitors',
    'إكسسوار': 'accessories', 'اكسسوار': 'accessories', 'إكسسوارات': 'accessories', 'اكسسوارات': 'accessories',
    'accessory': 'accessories', 'accessories': 'accessories',
}
# variant names are Arabic, photo files are named in English, so a colour has to be translated
# before the two can meet
COLOR_EN = {
    'أحمر': 'red', 'حمراء': 'red', 'أبيض': 'white', 'بيضاء': 'white', 'أزرق': 'blue', 'زرقاء': 'blue',
    'أسود': 'black', 'سوداء': 'black', 'أخضر': 'green', 'خضراء': 'green', 'أصفر': 'yellow',
    'رمادي': 'grey', 'رصاصي': 'grey', 'بنفسجي': 'purple', 'وردي': 'pink', 'برتقالي': 'orange',
    'فضي': 'silver', 'ذهبي': 'gold', 'بيج': 'beige',
}
GROUPS = {
    'سلكي': 'wired', 'سلكى': 'wired', 'ويرد': 'wired', 'wired': 'wired', 'للpc': 'wired',
    'بلايستيشن': 'playstation', 'playstation': 'playstation', 'ps': 'playstation',
    'لاسلكي': 'wireless', 'وايرلس': 'wireless', 'wireless': 'wireless',
}

AR_DIGITS = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')
AR2LAT = {
    'ا': 'a', 'أ': 'a', 'إ': 'e', 'آ': 'a', 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'g',
    'ح': 'h', 'خ': 'kh', 'د': 'd', 'ذ': 'z', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh',
    'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'k',
    'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'و': 'w', 'ي': 'y', 'ى': 'a',
    'ة': 'a', 'ء': '', 'ئ': 'e', 'ؤ': 'o',
}


def norm(s):
    """lowercase, latin+digits only -> used to match his slug to the live one."""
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
    """One block per product, separated by a blank line (a --- line is tolerated too)."""
    blocks, cur = [], []
    for raw in text.splitlines():
        line = raw.rstrip()
        if re.match(r'^\s*(-{3,}|={3,}|\*{3,})\s*$', line):
            if cur:
                blocks.append(cur)
            cur = []
            continue
        if not line.strip():
            if cur:
                blocks.append(cur)
            cur = []
            continue
        if line.lstrip().startswith('#'):
            continue
        cur.append(raw)
    if cur:
        blocks.append(cur)
    # if he forgets the blank line, a second "name:" still starts a new product
    out = []
    for b in blocks:
        seen, part = False, []
        for line in b:
            m = KEYISH.match(line.strip())
            if m and ALIAS.get(m.group(1)) == 'name' and seen and part:
                out.append(part)
                part = []
            if m and ALIAS.get(m.group(1)) == 'name':
                seen = True
            part.append(line)
        if part:
            out.append(part)
    return out


def parse_block(lines, idx):
    rec, warn = {}, []
    last = None
    i = 0
    while i < len(lines):
        line = lines[i]
        m = KEYISH.match(line.strip())
        key = ALIAS.get(m.group(1)) if m else None
        if m and key is None and not m.group(1).startswith(('ال', 'ا')) and m.group(1) not in ('اسم',):
            # a lowercase English key we do not know: report it, do not guess
            warn.append('unknown key "%s" ignored' % m.group(1))
            last = None
            i += 1
            continue
        if not m or (key is None and not KEYISH.match(line.strip())):
            # not a key line: this is a continuation of the value above it
            if last:
                rec[last] = (rec.get(last, '') + '\n' + line.strip()).strip()
            elif line.strip():
                warn.append('line ignored, no key above it: ' + line.strip()[:50])
            i += 1
            continue
        if key is None:
            if last:
                rec[last] = (rec.get(last, '') + '\n' + line.strip()).strip()
            i += 1
            continue
        val = m.group(2).strip()
        if val in ('|', '>', '|-'):
            buf = []
            i += 1
            while i < len(lines):
                nxt = lines[i]
                nm = KEYISH.match(nxt.strip())
                if nm and ALIAS.get(nm.group(1)):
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
            last = key
            continue
        rec[key] = val
        last = key
        i += 1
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
    if v == 0:
        # the guide's own example used 0000 as a placeholder; a zero is never a real price
        return None, 'a price of 0 is treated as "no price" - leave the price line out instead'
    return (int(v) if v == int(v) else v), None


def parse_list(raw, seps=r'[,\n،]+'):
    if not raw:
        return []
    return [x.strip() for x in re.split(seps, str(raw)) if x.strip()]


def variants_from(raw):
    """'8GB = 450 | 16GB = 550' -> [{'label','price'}]. A plain list of names also works."""
    if not raw:
        return []
    parts = re.split(r'\|', raw) if '|' in raw else re.split(r'[,\n،]+', raw)
    out = []
    for part in parts:
        part = part.strip()
        if not part:
            continue
        if '=' in part:
            lab, _, pr = part.partition('=')
            price, _w = parse_price(pr)
            out.append({'label': lab.strip(), 'price': price})
        else:
            out.append({'label': part, 'price': None})
    return out


def cat_from(raw, name, warn):
    if raw:
        key = re.sub(r'\s+', ' ', raw.strip().lower())
        if key in CATS:
            return CATS[key]
        if raw.strip() in CATS:
            return CATS[raw.strip()]
        warn.append('category "%s" is not one of لابتوب / كمبيوتر / شاشة / إكسسوار' % raw)
        return None
    guess = 'laptops' if re.search(r'laptop|لابتوب|notebook', name, re.I) else \
        'desktops' if re.search(r'desktop|كمبيوتر مكتبي', name, re.I) else 'accessories'
    warn.append('no category line - guessed "%s" from the name' % guess)
    return guess


def group_from(raw, name, cat, warn):
    if cat != 'accessories':
        return ''
    if raw:
        g = GROUPS.get(raw.strip().lower()) or GROUPS.get(raw.strip())
        if g:
            return g
        warn.append('group "%s" is not one of سلكي / بلايستيشن / لاسلكي' % raw)
    if re.search(r'playstation|ps[234]|بلايستيشن', name, re.I):
        g = 'playstation'
    elif re.search(r'wireless|لاسلكي|2\.4', name, re.I):
        g = 'wireless'
    else:
        g = 'wired'
    warn.append('no group line - guessed "%s"' % g)
    return g


# ---------------------------------------------------------------- photo mapping
def list_assets(adir):
    """Return paths relative to the assets root, including product subfolders."""
    if not os.path.isdir(adir):
        return []
    return sorted(os.path.relpath(os.path.join(root, f), adir).replace(os.sep, '/')
                  for root, dirs, names in os.walk(adir, followlinks=False) for f in names
                  if f.lower().endswith(IMG_EXTS) and not os.path.islink(os.path.join(root, f)))


def photos_for(slug, files, explicit=None):
    """Prefer exact relative names, then a unique basename. Never guess between duplicates."""
    by_path = {f.lower(): f for f in files}
    if explicit:
        hits, missing = [], []
        for w in explicit:
            path = str(w).strip().replace('\\', '/')
            direct = by_path.get(path.lower()) if '/' in path else None
            same = [f for f in files if os.path.basename(f).lower() == os.path.basename(path).lower()]
            hit = direct if "/" in path else (same[0] if len(same) == 1 else None)
            if hit:
                hits.append(hit)
            else:
                missing.append(path)
        return list(dict.fromkeys(hits)), missing, []
    scoped = [f for f in files if os.path.dirname(f).lower() == slug.lower()]
    # Dashboard cover uploads are a separate, explicit photo-only operation.
    pool = [f for f in scoped if not f.lower().endswith('-upload.jpg')] or [f for f in files if '/' not in f]
    stem = lambda f: os.path.splitext(os.path.basename(f))[0].lower()
    hits = [f for f in pool if (stem(f) == slug.lower() or re.match(r'^' + re.escape(slug.lower()) + r'[-_][a-z0-9]', stem(f)))]
    def order(f):
        m = re.search(r'[-_](\d+)$', stem(f))
        return (0, int(m.group(1))) if m else (1, stem(f))
    return sorted(hits, key=order), [], []


def dashboard_photos(args, assets, outdir, data_dir):
    """Apply a dashboard cover without touching copy, variants, other photos or prices."""
    lf = os.path.join(data_dir, 'products.json')
    with open(lf, encoding='utf-8') as f:
        products = json.load(f)
    index = {}
    for p in products:
        slug = p.get('slug', '')
        if slug in index:
            print('HOLD: duplicate product slug', slug)
            return 3
        index[slug] = p
    plans, errors = [], []
    for rel in list_assets(assets):
        m = re.fullmatch(r'([a-z0-9][a-z0-9-]{1,80})/\1-upload\.jpg', rel)
        if not m:
            continue
        slug = m.group(1)
        p = index.get(slug)
        if not p:
            print('SKIP: upload has no matching product:', rel)
            continue
        if slug == 'point-p202':
            print('SKIP: protected Point P-202 cover:', rel)
            continue
        try:
            path = os.path.join(assets, rel)
            with Image.open(path) as uploaded:
                if uploaded.format != 'JPEG':
                    raise ValueError('dashboard cover must be a JPEG')
                uploaded.load()
            rgba, meta = cut_out(path)
            if rgba is None:
                raise ValueError(meta.get('why') or 'manual cut needed')
            finished = plate(rgba)
        except (OSError, ValueError) as e:
            errors.append((rel, str(e)))
            continue
        digest = hashlib.sha256(finished.tobytes()).hexdigest()[:12]
        stem = slug + '-dashboard-cover-' + digest
        im = {'src': '/img/' + stem + '.webp', 'thumb': '/img/' + stem + '-600.webp',
              'alt': {'ar': p['name'] + '، الصورة الرئيسية', 'en': p['name'] + ', main photo'}}
        plans.append((p, im, stem, finished))
        print(rel, '->', im['src'])
    if errors:
        for rel, error in errors:
            print('HOLD:', rel, error)
        return 3
    if args.accept and plans:
        for p, im, stem, img in plans:
            write_image(img, outdir, stem)
            p['images'] = [im] + p.get('images', [])[1:]
        tmp = lf + '.tmp'
        with open(tmp, 'w', encoding='utf-8') as f:
            json.dump(products, f, ensure_ascii=False, indent=1)
            f.write('\n')
        os.replace(tmp, lf)
    print('%d dashboard cover(s): %s' % (len(plans), 'applied' if args.accept else 'dry run, nothing written'))
    return 0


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
    return np.concatenate([
        a[:w].reshape(-1, 3), a[h - w:].reshape(-1, 3),
        a[:, :w].reshape(-1, 3), a[:, wd - w:].reshape(-1, 3)])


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
    canvas.alpha_composite(shadow_layer, ((CANVAS[0] - sw) // 2, y + nh - int(shh * 0.35) + SHADOW_OFFSET))
    layer = Image.new('RGBA', CANVAS, (0, 0, 0, 0))
    layer.paste(prod, (x, y), prod)
    return Image.alpha_composite(canvas, layer).convert('RGB')


def write_image(img, outdir, stem):
    os.makedirs(outdir, exist_ok=True)
    full = os.path.join(outdir, stem + '.webp')
    img.save(full, 'WEBP', quality=WEBP_QUALITY, method=6)
    th = max(1, int(round(img.size[1] * THUMB_W / float(img.size[0]))))
    img.resize((THUMB_W, th), Image.LANCZOS).save(os.path.join(outdir, stem + '-%d.webp' % THUMB_W),
                                                 'WEBP', quality=WEBP_QUALITY, method=6)
    # Middle rung: a phone at DPR 1.75 asks for about 660px for a grid card, which without this
    # candidate falls through to the full 1200px file.
    mh = max(1, int(round(img.size[1] * MID_W / float(img.size[0]))))
    img.resize((MID_W, mh), Image.LANCZOS).save(os.path.join(outdir, stem + '-%d.webp' % MID_W),
                                                'WEBP', quality=WEBP_QUALITY, method=6)
    return os.path.getsize(full)


# ---------------------------------------------------------------- data generation
def icon_for(text):
    t = (text or '').lower()
    for k, ic in (('ram', 'ram'), ('رام', 'ram'), ('ssd', 'disk'), ('هارد', 'disk'), ('معالج', 'cpu'), ('core', 'cpu'),
                  ('كارت', 'gpu'), ('شاشة', 'laptop'), ('واتساب', 'chat'), ('whatsapp', 'chat')):
        if k in t:
            return ic
    return 'check'


def chips_from(short, explicit):
    """Comma-separated words. Without a chips line, the short description's own phrases are used."""
    if explicit:
        items = parse_list(explicit)[:5]
        return {'ar': items, 'en': items} if items else None
    frags = [f.strip(' .،') for f in re.split(r'[،,]', short or '') if f.strip(' .،')]
    frags = [f for f in frags if len(f) <= 28][:4]
    if not frags and short and short.strip():
        frags = [short.strip()[:28]]
    return {'ar': frags, 'en': frags} if frags else None


def specs_from(block):
    """'النوع = سلكي | الماركة = GAMMA' -> the specs table. One pair per line also works."""
    out = []
    for chunk in re.split(r'\n|\|', block or ''):
        chunk = chunk.strip()
        if not chunk or '=' not in chunk:
            continue
        k, v = chunk.split('=', 1)
        k, v = k.strip(), v.strip()
        if k:
            out.append({'k': {'ar': k, 'en': k}, 'v': {'ar': v, 'en': v}})
    return out


def points_from(block):
    lines = [l.strip() for l in (block or '').splitlines() if l.strip()]
    out = []
    for l in lines:
        b = re.match(r'^([-•*–]|\d+[.)])\s*', l)
        t = l[b.end():].strip() if b else l
        if t:
            out.append({'i': icon_for(t), 't': t})
    return out


def price_text(n, lang):
    s = '{:,}'.format(n)
    return '%s ج.م' % s if lang == 'ar' else 'EGP %s' % s


def versions_for(prod, variants, live):
    """One version per variant. A variant with a price shows it; a variant with a matching
    photo switches the gallery image. Nothing is dropped for lacking a photo, because a
    version can carry the only price we have."""
    name = prod['name']
    if variants:
        out = []
        for i, v in enumerate(variants):
            lab = v['label']
            key = slugify(lab) or ('v%d' % (i + 1))
            wants = [key] + ([COLOR_EN[lab.strip()]] if lab.strip() in COLOR_EN else [])
            img = None
            for im in prod['images']:
                stem = im['src'].rsplit('/', 1)[-1].rsplit('.', 1)[0].lower()
                if any(w and len(w) > 2 and w in stem for w in wants):
                    img = im
                    break
            price = v.get('price')
            ver = {
                'id': key[:20] or 'v%d' % (i + 1), 'ram': 0, 'gpu': 'none',
                'label': {'ar': lab, 'en': lab},
                'sub': {'ar': price_text(price, 'ar') if price else '', 'en': price_text(price, 'en') if price else ''},
                'msg': {'ar': 'عايز أسأل عن %s، نسخة %s' % (name, lab),
                        'en': 'Hi, I would like to ask about the %s, version: %s' % (name, lab)},
            }
            if price:
                ver['price'] = price
            if img:
                ver['img'] = {'src': img['src'], 'thumb': img['thumb'],
                              'alt': {'ar': '%s نسخة %s' % (name, lab), 'en': '%s, %s version' % (name, lab)}}
            out.append(ver)
        if len(out) == 1:
            out[0]['sub'] = {'ar': '', 'en': ''}
        return out
    live_v = (live or {}).get('versions') or []
    if live_v and len(live_v) == 1 and not live_v[0].get('img'):
        v = json.loads(json.dumps(live_v[0]))
        v['msg'] = {'ar': 'عايز أسأل عن %s' % name, 'en': 'Hi, I would like to ask about the %s' % name}
        if prod.get('price'):
            v['sub'] = {'ar': price_text(prod['price'], 'ar'), 'en': price_text(prod['price'], 'en')}
        return [v]
    return [{'id': 'std', 'ram': 0, 'gpu': 'none',
             'label': {'ar': 'نسخة واحدة', 'en': 'Single version'},
             'sub': {'ar': '', 'en': ''},
             'msg': {'ar': 'عايز أسأل عن %s' % name, 'en': 'Hi, I would like to ask about the %s' % name}}]


def faq_for(price, live):
    if (live or {}).get('faq'):
        return live['faq']
    if not price:
        return []
    return [{'q': {'ar': 'السعر كام؟', 'en': 'How much is it?'},
             'a': {'ar': '%s. دوس اطلب على واتساب والرسالة بتوصلنا ومعاها اسم المنتج.' % price_text(price, 'ar'),
                   'en': '%s. Tap order on WhatsApp and the message reaches us with the product name.' % price_text(price, 'en')}}]


def long_sections(text, lang):
    """Free Arabic prose -> the renderer's [{h, items:[{i,t}]}] shape, without inventing facts."""
    items = []
    for l in [x.strip() for x in (text or '').splitlines()]:
        if not l:
            continue
        b = re.match(r'^([-•*–]|\d+[.)])\s*', l)
        t = l[b.end():].strip() if b else l
        if t:
            items.append({'i': icon_for(t), 't': t})
    if not items:
        return []
    return [{'h': 'التفاصيل' if lang == 'ar' else 'Details', 'items': items}]


def seo_for(name, short, lang):
    title = ('%s | الصالح للكمبيوتر' % name)[:70] if lang == 'ar' else ('%s | Al-Saleh Computer' % name)[:70]
    return {'title': title, 'desc': re.sub(r'\s+', ' ', short or '')[:158]}


def build_record(rec, photos, live, site):
    """Merge his record over the live product (keeps URLs and ids stable)."""
    warn = list(rec['_warnings'])
    name = (rec.get('name') or '').strip()
    if not name:
        raise ValueError('block %d has no name line' % rec['_block'])
    slug_in = (rec.get('slug') or '').strip()
    match = None
    if slug_in:
        match = next((p for p in live if p.get('slug') == slug_in or p.get('id') == slug_in), None)
    if not match:
        match = next((p for p in live if norm(p.get('name')) == norm(name)), None)
    if not match and photos:
        stem = os.path.splitext(photos[0])[0].lower()
        match = next((p for p in live if stem.startswith((p.get('slug') or 'x').lower())), None)
    base = json.loads(json.dumps(match)) if match else None
    slug = (base or {}).get('slug') or slug_in or slugify(name)
    if slug_in and base and norm(slug_in) != norm(base['slug']):
        warn.append('his slug "%s" maps to the live URL slug "%s" (kept, so the page URL does not change)' % (slug_in, base['slug']))
    cat = cat_from(rec.get('category'), name, warn) or (base or {}).get('category') or 'accessories'
    if cat not in site.get('categories', []):
        warn.append('category "%s" is not on the site (%s)' % (cat, ', '.join(site.get('categories', []))))
    grp = group_from(rec.get('group'), name, cat, warn) or (base or {}).get('group', '')
    price, pw = parse_price(rec.get('price'))
    if pw:
        warn.append(pw)
    variants = variants_from(rec.get('variants'))
    vprices = [v['price'] for v in variants if v.get('price')]
    if vprices:
        lo = min(vprices)
        if price is not None and price != lo:
            warn.append('the price line (%s) disagrees with the variant prices (lowest %s) - the variant prices win' % (price, lo))
        price = lo
        if len(variants) > 1 and max(vprices) > lo:
            warn.append('versions carry different prices: the card and the page say "من %s"' % lo)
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
        'variants': None,
    }
    rec_out['chips'] = chips_from(rec.get('short'), rec.get('chips'))
    rec_out['specs'] = specs_from(rec.get('specs'))
    for k in ('cpuFamily', 'cpu', 'storage', 'screen', 'sort'):
        if base and k in base:
            rec_out[k] = base[k]
    if cat != 'laptops':
        rec_out.setdefault('cpuFamily', '-')
        rec_out.setdefault('cpu', '-')
        rec_out.setdefault('storage', '-')
        rec_out.setdefault('screen', '0')
    if not rec_out['short']['ar']:
        warn.append('short description is empty')
    if not rec_out['long']['ar']:
        warn.append('long description is empty')
    if price is not None:
        rec_out['price'] = price
    return rec_out, match, warn, variants, price


def finalize(prod, rec, match, variants, price):
    """Fill the fields that depend on the finished photo list."""
    prod['versions'] = versions_for(prod, variants, match)
    prod['faq'] = faq_for(price, match)
    pts_ar = points_from(rec.get('long'))
    if not pts_ar:
        pts_ar = [{'i': 'check', 't': prod['short']['ar']}] if prod['short']['ar'] else []
    prod['points']['ar'] = pts_ar[:6]
    prod['points']['en'] = pts_ar[:6]
    return prod


# ---------------------------------------------------------------- claim checks
# Descriptions come drafted by ChatGPT from the owner's notes, so every concrete claim is treated
# as proposed, not verified. Anything his own data and photos do not support holds the product and
# goes to one batch for review instead of publishing or asking one question at a time.
PLATFORMS = {
    'PlayStation': ['playstation', 'بلايستيشن', 'بلاى ستيشن'],
    'PS2': ['ps2', 'ps 2'], 'PS3': ['ps3', 'ps 3'], 'PS4': ['ps4'], 'PS5': ['ps5'],
    'Xbox': ['xbox', 'إكس بوكس'], 'Switch': ['switch', 'سويتش'],
    'Android': ['android', 'أندرويد'], 'iOS': ['ios', 'iphone', 'آيفون'],
}
NEVER = [('ضمان', 'warranty'), ('شبكات', 'networks'), ('متوفر', 'availability'),
         ('متوفرة', 'availability'), ('الكمية محدودة', 'scarcity'), ('آخر قطعة', 'scarcity'),
         ('مضمون', 'guarantee')]
STYLE = [('أفضل', 'superlative'), ('الأقوى', 'superlative'), ('أرخص', 'superlative'),
         ('أصلي', 'authenticity claim'), ('100%', 'absolute claim'), ('١٠٠٪', 'absolute claim')]


def claims_check(prod, price, variants, specs):
    """-> (blocking claims, notes). Blocking ones hold the product."""
    block, notes = [], []
    text = ' '.join([prod['short']['ar']] + [i['t'] for sec in prod['long']['ar'] for i in sec['items']])
    low = text.lower()
    known = set()
    if price:
        known.add(int(price))
    for v in variants:
        if v.get('price'):
            known.add(int(v['price']))
    for m in re.finditer(r'(\d[\d,\.]*)\s*(?:ج\.م|جنيه|جنية|EGP|LE)', text, re.I):
        try:
            n = int(re.sub(r'[,.]', '', m.group(1)))
        except ValueError:
            continue
        if known and n not in known:
            block.append('the description says %r but the price data says %s' % (
                m.group(0).strip(), ' / '.join(str(k) for k in sorted(known))))
    if prod['condition'] == 'used' and re.search(r'جديد|زيرو', text):
        block.append('the description says new, this product is used')
    if prod['condition'] == 'new' and re.search(r'مستعمل|استعمال', text):
        block.append('the description says used, this product is new')
    hay = ' '.join([prod['name']] + [x['k']['ar'] + ' ' + x['v']['ar'] + ' ' + x['v']['en'] for x in specs] +
                   ((prod.get('chips') or {}).get('ar') or [])).lower()
    for plat, words in PLATFORMS.items():
        if any(w in low for w in words) and not any(w in hay for w in words):
            block.append('the description claims %s, his specs and photos do not show it' % plat)
    for word, why in NEVER:
        if word in text:
            block.append('the description mentions %s (%s) - we never say that' % (why, word))
    for word, why in STYLE:
        if word in text:
            notes.append('%s (%s)' % (why, word))
    return block, notes


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dir', default=ROOT, help='repo root holding saleh_products.txt')
    ap.add_argument('--assets', default=None, help='photo folder (default <dir>/assets/products)')
    ap.add_argument('--out', default=None, help='image output folder (default <dir>/public/img)')
    ap.add_argument('--data', default=None, help='data folder (default <dir>/data)')
    ap.add_argument('--dashboard-photos', action='store_true', help='prepare dashboard covers without the product text file')
    ap.add_argument('--accept', action='store_true', help='write data and images')
    ap.add_argument('--report', default=None, help='write a JSON report here')
    ap.add_argument('--new-only', action='store_true',
                    help='hold any product that already exists live and report the conflict instead of touching it')
    args = ap.parse_args()

    txt = os.path.join(args.dir, 'saleh_products.txt')
    assets = args.assets or os.path.join(args.dir, 'assets', 'products')
    outdir = args.out or os.path.join(args.dir, 'public', 'img')
    data_dir = args.data or os.path.join(args.dir, 'data')
    if args.dashboard_photos:
        return dashboard_photos(args, assets, outdir, data_dir)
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
    used, fatal, built = set(), False, []
    for rec in recs:
        name = (rec.get('name') or '').strip()
        slug_in = (rec.get('slug') or '').strip() or slugify(name)
        explicit = parse_list(rec.get('photos'))
        photos, missing, _ = photos_for(slug_in, files, explicit)
        used.update(photos)
        row = {'slug_in': slug_in, 'name': name, 'photos': photos, 'warnings': list(rec['_warnings']), 'images': []}
        print('\n- %s  [%s]' % (name or '(no name)', slug_in))
        if missing:
            row['warnings'].append('photos missing or ambiguous in assets/products: %s' % ', '.join(missing))
            fatal = True
            report['products'].append(row)
            continue
        if not photos:
            row['warnings'].append('no photos for this product (add a photos line, or name them %s-1.jpg)' % slug_in)
        print('  photos: %s' % (', '.join(photos) if photos else 'NONE'))
        try:
            prod, match, warn, variants, price = build_record(rec, photos, live, site)
        except ValueError as e:
            row['warnings'].append(str(e))
            report['products'].append(row)
            fatal = True
            continue
        row['warnings'].extend(warn)
        row['needs_en'] = not (prod['short']['en'] and prod['long']['en'])
        row['slug'], row['price'] = prod['slug'], prod.get('price')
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
        if variants:
            print('  versions: %s' % ', '.join('%s%s' % (v['label'], (' = %s' % v['price']) if v.get('price') else '') for v in variants))
        row['held'] = []
        if args.new_only and match:
            row['held'].append('already live as %s - left exactly as it is, nothing written' % match['slug'])
            print('  CONFLICT: %s exists live, held for review' % match['slug'])
        claims, notes = claims_check(prod, price, variants, prod['specs'])
        row['claims'], row['notes'] = claims, notes
        for c in claims:
            row['held'].append(c)
            print('  HOLD: %s' % c)
        for n in notes:
            print('  note: %s' % n)
        if row['held']:
            report['products'].append(row)
            fatal = True
            continue
        for i, f in enumerate(photos):
            rgba, meta = cut_out(os.path.join(assets, f))
            tok = view_token(f)
            row['images'].append({'file': f, 'cut': bool(rgba), 'meta': meta})
            if not rgba:
                print('    %s -> needs a manual cut: %s' % (f, meta.get('why')))
                row['warnings'].append('%s needs a manual cut: %s' % (f, meta.get('why')))
                continue
            img = plate(rgba)
            stem = prod['slug'] + ('-' + tok if tok and i == 0 else '') if i == 0 else '%s-%d' % (prod['slug'], i + 1)
            alt_ar = prod['name'] + (' من قدام' if tok == 'front' else ' من ورا' if tok == 'back' else ' - صورة %d' % (i + 1))
            alt_en = prod['name'] + (' front' if tok == 'front' else ' back' if tok == 'back' else ' - photo %d' % (i + 1))
            prod['images'].append({'src': '/img/%s.webp' % stem, 'thumb': '/img/%s-%d.webp' % (stem, THUMB_W),
                                   'alt': {'ar': alt_ar, 'en': alt_en}})
            row['images'][-1]['out'] = stem
            print('    %s -> /img/%s.webp  (%s)' % (f, stem, 'ok' if meta.get('flat') else 'check'))
            if args.accept:
                row['images'][-1]['bytes'] = write_image(img, outdir, stem)
        prod = finalize(prod, rec, match, variants, price)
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
        print('%d photo(s) in assets/products are not named by any product: %s' % (len(orphans), ', '.join(orphans[:12])))
    for row in report['products']:
        for w in row['warnings']:
            print('WARN %s: %s' % (row['slug_in'], w))

    if args.accept:
        by_slug = {p['slug']: p for p in built}
        live_slugs = {p.get('slug') for p in live}
        rebuilt = [by_slug.get(p.get('slug'), p) for p in live]
        for p in built:
            if p['slug'] not in live_slugs:
                rebuilt.append(p)
        json.dump(rebuilt, open(lf, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
        print('\nwrote %s (%d products: %d updated, %d new, %d untouched)' % (
            lf, len(rebuilt), len([p for p in built if p['slug'] in live_slugs]),
            len([p for p in built if p['slug'] not in live_slugs]),
            len(live) - len([p for p in built if p['slug'] in live_slugs])))
    else:
        print('\ndry run - nothing written. Re-run with --accept to write.')
    if args.report:
        json.dump(report, open(args.report, 'w'), ensure_ascii=False, indent=2)
    return 3 if fatal else 0


if __name__ == '__main__':
    sys.exit(main())
