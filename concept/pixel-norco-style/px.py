"""Мини-движок пиксельной живописи: сцена 480x270, квантование палитры, апскейл x4, рамка интерфейса."""
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H = 480, 270
S = 4


def rng(seed):
    return np.random.default_rng(seed)


def hexc(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)


def mix(a, b, t):
    a = np.asarray(a, float); b = np.asarray(b, float)
    t = np.asarray(t, float)
    if t.ndim and t.shape[-1] != 1 and a.ndim > 1:
        t = t[..., None]
    return a + (b - a) * t


def noise(h, w, cell, seed, octaves=1):
    """Шум кластерами: ячейки cell пикселей, билинейная интерполяция."""
    r = rng(seed)
    out = np.zeros((h, w)); amp = 1; tot = 0
    for o in range(octaves):
        c = max(1, cell / (2 ** o))
        gh, gw = int(h / c) + 3, int(w / c) + 3
        g = r.random((gh, gw))
        ys = np.arange(h) / c; xs = np.arange(w) / c
        y0 = ys.astype(int); x0 = xs.astype(int); fy = (ys - y0)[:, None]; fx = (xs - x0)[None]
        fy = fy * fy * (3 - 2 * fy); fx = fx * fx * (3 - 2 * fx)
        a = g[y0][:, x0]; b = g[y0][:, x0 + 1]; cc = g[y0 + 1][:, x0]; d = g[y0 + 1][:, x0 + 1]
        out += amp * ((a * (1 - fx) + b * fx) * (1 - fy) + (cc * (1 - fx) + d * fx) * fy)
        tot += amp; amp *= 0.5
    return out / tot


def blocky(h, w, cell, seed):
    r = rng(seed)
    g = r.random((h // cell + 2, w // cell + 2))
    return np.kron(g, np.ones((cell, cell)))[:h, :w]


class Canvas:
    def __init__(self, w=W, h=H):
        self.w, self.h = w, h
        self.c = np.zeros((h, w, 3))
        self.yy, self.xx = np.mgrid[0:h, 0:w].astype(float)

    # --- маски ---
    def _m(self):
        return Image.new('L', (self.w, self.h), 0)

    def poly(self, pts):
        im = self._m(); ImageDraw.Draw(im).polygon([tuple(map(float, p)) for p in pts], fill=255)
        return np.asarray(im) > 0

    def rect(self, x0, y0, x1, y1):
        m = np.zeros((self.h, self.w), bool)
        m[max(0, int(y0)):max(0, int(y1)), max(0, int(x0)):max(0, int(x1))] = True
        return m

    def ellipse(self, cx, cy, rx, ry):
        return ((self.xx - cx) / max(rx, .5)) ** 2 + ((self.yy - cy) / max(ry, .5)) ** 2 <= 1

    def line(self, pts, width=1):
        im = self._m(); ImageDraw.Draw(im).line([tuple(map(float, p)) for p in pts], fill=255, width=width)
        return np.asarray(im) > 0

    def curve(self, p0, p1, sag, n=40, width=1):
        t = np.linspace(0, 1, n)
        x = p0[0] + (p1[0] - p0[0]) * t
        y = p0[1] + (p1[1] - p0[1]) * t + sag * 4 * t * (1 - t)
        return self.line(list(zip(x, y)), width)

    # --- краска ---
    def paint(self, mask, col, alpha=1.0):
        col = np.asarray(col, float)
        if col.ndim == 1:
            col = np.broadcast_to(col, self.c.shape)
        a = np.asarray(alpha, float)
        if a.ndim == 2:
            a = a[..., None][mask]
        elif a.ndim == 1:
            a = a[:, None]
        self.c[mask] = self.c[mask] * (1 - a) + col[mask] * a

    def vgrad(self, stops):
        """stops: [(y, '#hex'),...] -> HxWx3"""
        ys = [s[0] for s in stops]; cs = np.array([hexc(s[1]) for s in stops])
        col = np.stack([np.interp(self.yy[:, 0], ys, cs[:, i]) for i in range(3)], 1)
        return np.broadcast_to(col[:, None, :], self.c.shape).copy()


def shift(m, dx, dy):
    out = np.zeros_like(m)
    h, w = m.shape
    ys = slice(max(0, dy), h + min(0, dy)); yd = slice(max(0, -dy), h + min(0, -dy))
    xs = slice(max(0, dx), w + min(0, dx)); xd = slice(max(0, -dx), w + min(0, -dx))
    out[ys, xs] = m[yd, xd]
    return out


def edge(m, dx, dy, width=1):
    """Пиксели маски, у которых сосед в сторону (dx,dy) вне маски: кромка, смотрящая в ту сторону."""
    e = np.zeros_like(m)
    for k in range(1, width + 1):
        e |= m & ~shift(m, -dx * k, -dy * k)
    return e


BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - 0.47


def quantize(c, ncol=56, dither=7.0, seed=0, extra=None):
    """Палитра медианным сечением по самой картинке + упорядоченный дизеринг малой амплитуды."""
    img = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8))
    q = img.quantize(colors=ncol, method=Image.Quantize.MEDIANCUT, kmeans=2)
    pal = np.array(q.getpalette()[:ncol * 3], float).reshape(-1, 3)
    if extra is not None:
        pal = np.vstack([pal, np.array([hexc(e) for e in extra])])
    h, w, _ = c.shape
    b = np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w][..., None]
    cc = c + b * dither
    flat = cc.reshape(-1, 3)
    out = np.empty(flat.shape[0], int)
    for i in range(0, flat.shape[0], 20000):
        d = ((flat[i:i + 20000, None, :] - pal[None]) ** 2).sum(2)
        out[i:i + 20000] = d.argmin(1)
    return pal[out].reshape(h, w, 3), pal


def upscale(c, s=S):
    return np.kron(np.clip(c, 0, 255), np.ones((s, s, 1))).astype(np.uint8)


# ---------------- интерфейс ----------------
FONT_CYR = '/tmp/spectral-regular-cyrillic.ttf'
FONT_LAT = '/tmp/spectral-regular-latin.ttf'
FONT_ITC = '/tmp/spectral-italic-cyrillic.ttf'
_fc = {}


def font(path, size):
    k = (path, size)
    if k not in _fc:
        _fc[k] = ImageFont.truetype(path, size)
    return _fc[k]


def _has(path, ch):
    from fontTools.ttLib import TTFont
    k = ('cmap', path)
    if k not in _fc:
        _fc[k] = TTFont(path).getBestCmap()
    return ord(ch) in _fc[k]


def text(d, xy, s, size, fill, path=FONT_CYR, spacing=0, caps=False):
    """Текст с подстановкой латинского файла для цифр и знаков; spacing – разрядка."""
    x, y = xy
    if caps:
        s = s.upper()
    for ch in s:
        p = path if _has(path, ch) else FONT_LAT
        f = font(p, size)
        d.text((x, y), ch, font=f, fill=fill)
        x += f.getlength(ch) + spacing
    return x


def text_w(s, size, path=FONT_CYR, spacing=0, caps=False):
    if caps:
        s = s.upper()
    return sum(font(path if _has(path, ch) else FONT_LAT, size).getlength(ch) + spacing for ch in s)


def wrap(s, size, maxw, path=FONT_CYR, spacing=0, caps=False):
    words = s.split(); lines = []; cur = ''
    for wd in words:
        t = (cur + ' ' + wd).strip()
        if text_w(t, size, path, spacing, caps) > maxw and cur:
            lines.append(cur); cur = wd
        else:
            cur = t
    if cur:
        lines.append(cur)
    return lines


BRASS = (176, 132, 78)
BRASS_D = (92, 64, 38)
INK = (14, 11, 12)


def star8(d, cx, cy, r, fill, outline=None):
    import math
    pts = []
    for i in range(16):
        a = math.pi / 8 * i - math.pi / 2
        rr = r if i % 2 == 0 else r * 0.62
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    d.polygon(pts, fill=fill, outline=outline)


def frame(img, loc, scene_box=None):
    """Рамка в духе портового прибора: тёмные поля, двойная латунная линия, звезда сверху, плашка локации снизу."""
    d = ImageDraw.Draw(img)
    Wf, Hf = img.size
    top, bot = 34, 46
    d.rectangle([0, 0, Wf, top], fill=INK)
    d.rectangle([0, Hf - bot, Wf, Hf], fill=INK)
    d.rectangle([0, 0, 14, Hf], fill=INK)
    d.rectangle([Wf - 14, 0, Wf, Hf], fill=INK)
    # двойная линия
    d.rectangle([14, top, Wf - 15, Hf - bot - 1], outline=BRASS_D, width=2)
    d.line([(420, top - 7), (Wf - 420, top - 7)], fill=BRASS_D, width=2)
    # уголки-тюльпаны
    for (x, y, sx, sy) in [(14, top, 1, 1), (Wf - 15, top, -1, 1), (14, Hf - bot - 1, 1, -1), (Wf - 15, Hf - bot - 1, -1, -1)]:
        d.line([(x, y + sy * 40), (x, y), (x + sx * 40, y)], fill=BRASS, width=3)
        d.rectangle([x + sx * 6 - 3, y + sy * 6 - 3, x + sx * 6 + 3, y + sy * 6 + 3], fill=BRASS)
    # верхняя звезда
    cx = Wf // 2
    d.polygon([(cx - 46, 0), (cx + 46, 0), (cx + 30, top + 4), (cx - 30, top + 4)], fill=INK)
    d.line([(cx - 46, 0), (cx - 30, top + 4), (cx + 30, top + 4), (cx + 46, 0)], fill=BRASS_D, width=2)
    star8(d, cx, 16, 11, None, outline=BRASS)
    star8(d, cx, 16, 4, BRASS)
    # плашка локации
    tw = text_w(loc, 25, spacing=5, caps=True)
    pw = max(560, tw + 160)
    x0 = cx - pw // 2; y0 = Hf - bot - 6
    d.polygon([(x0, y0), (x0 + pw, y0), (x0 + pw - 14, Hf - 4), (x0 + 14, Hf - 4)], fill=(20, 15, 14), outline=BRASS_D)
    d.line([(x0 + 30, Hf - 10), (x0 + pw - 30, Hf - 10)], fill=(48, 34, 24), width=1)
    text(d, (cx - tw / 2, y0 + 7), loc, 25, (214, 170, 110), spacing=5, caps=True)
    return d


def hud_extra(img, seed=0, bag=True):
    """Значок сумки снизу справа и астролябия слева сверху – свои, не из образца."""
    d = ImageDraw.Draw(img)
    Wf, Hf = img.size
    # астролябия
    cx, cy, r = 70, 92, 38
    d.ellipse([cx - r - 8, cy - r - 8, cx + r + 8, cy + r + 8], fill=(14, 11, 12, 230), outline=BRASS_D, width=2)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=BRASS, width=3)
    d.ellipse([cx - r + 10, cy - r + 10, cx + r - 10, cy + r - 10], outline=BRASS_D, width=2)
    d.line([(cx - r + 4, cy + 10), (cx + r - 4, cy - 10)], fill=BRASS, width=3)
    star8(d, cx, cy, 8, BRASS)
    d.rectangle([cx + 26, cy - r - 2, cx + 32, cy - r + 4], fill=(120, 200, 150))
    if not bag:
        return d
    # сумка-улики
    x0, y0 = Wf - 196, Hf - 176
    d.polygon([(x0 + 20, y0), (Wf - 24, y0), (Wf - 24, Hf - 60), (x0 + 60, Hf - 60)], fill=(14, 11, 12), outline=BRASS_D)
    for i, (dx, dy) in enumerate([(52, 22), (104, 22), (78, 66)]):
        d.rectangle([x0 + dx, y0 + dy, x0 + dx + 26, y0 + dy + 26], outline=BRASS, width=3)
        if i == 2:
            d.rectangle([x0 + dx + 7, y0 + dy + 7, x0 + dx + 19, y0 + dy + 19], fill=(200, 120, 70))
    return d


def scanlines(img, strength=0.07):
    a = np.asarray(img).astype(float)
    a[1::4] *= (1 - strength)
    a[2::4] *= (1 - strength * 0.4)
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))
