"""Свой персонаж в манере детализированного пиксель-арта: портрет по грудь, 120x150, на белом фоне."""
import numpy as np
from PIL import Image, ImageDraw
from px import hexc, mix, noise, quantize, upscale, shift

PW, PH = 120, 150
yy, xx = np.mgrid[0:PH, 0:PW].astype(float)
R = np.random.default_rng(5)


def ell(cx, cy, rx, ry, h=1.0, rot=0.0):
    x = xx - cx; y = yy - cy
    if rot:
        ca, sa = np.cos(rot), np.sin(rot)
        x, y = x * ca + y * sa, -x * sa + y * ca
    d = 1 - (x / rx) ** 2 - (y / ry) ** 2
    return np.where(d > 0, np.sqrt(np.clip(d, 0, 1)) * h, -1.0)


def lift(e, off):
    return np.where(e > -0.5, e + off, -1.0)


def polym(pts):
    im = Image.new('L', (PW, PH)); ImageDraw.Draw(im).polygon(pts, fill=255)
    return np.asarray(im) > 0


z = np.full((PH, PW), -99.0)
alb = np.zeros((PH, PW, 3)); rough = np.zeros((PH, PW)); spec_k = np.zeros((PH, PW))


def put(zz, col, mask=None, r=1.0, sk=0.0, force=False):
    global z
    m = zz > -0.5
    if mask is not None:
        m &= mask
    if not force:
        m &= zz >= z
    z = np.where(m, zz, z)
    c = np.asarray(col, float)
    alb[m] = c if c.ndim == 1 else c[m]
    rough[m] = r; spec_k[m] = sk
    return m


SKIN = hexc('#b9785a'); HAIR = hexc('#2a1c18'); JACK = hexc('#5a6a3a'); CORD = hexc('#6a4228'); SHIRT = hexc('#2e6a6a'); BAND = hexc('#a8332c')
HX, HY = 58, 64   # центр головы; лицо повернуто вправо от зрителя на 3/4

# --- куртка: силуэт плеч ---
jm = polym([(36, 96), (82, 96), (100, 108), (114, 126), (119, 150), (0, 150), (4, 128), (16, 108)])
jz = np.where(jm, 6 + np.sqrt(np.clip(1 - ((xx - 60) / 62) ** 2, 0, 1)) * 10 - np.clip(yy - 100, 0, None) * 0.03, -1.0)
# шов рукава и складки
for (a, b, k) in [((24, 112), (14, 150), -1.2), ((96, 112), (106, 150), -1.2), ((40, 128), (36, 150), -0.8), ((84, 124), (90, 150), -0.8)]:
    t = np.clip(((xx - a[0]) * (b[0] - a[0]) + (yy - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2), 0, 1)
    dist = np.hypot(xx - (a[0] + t * (b[0] - a[0])), yy - (a[1] + t * (b[1] - a[1])))
    jz = np.where(jm & (dist < 2.2), jz + k * (1 - dist / 2.2), jz)
jcol = JACK * (0.92 + (noise(PH, PW, 2, 3)[..., None] - 0.5) * 0.18)  # фактура холста
put(jz, jcol, r=1)
# футболка в вырезе
vm = polym([(46, 96), (72, 96), (64, 124), (56, 124)])
put(np.where(vm, 15.5, -1), SHIRT, r=1, force=True)
# вельветовый воротник – два отворота
for pts in ([(36, 95), (50, 95), (58, 122), (44, 116), (30, 104)], [(68, 95), (84, 95), (92, 104), (76, 116), (62, 122)]):
    cm = polym(pts)
    cz = np.where(cm, 17 + np.sin(xx * 1.6) * 0.35, -1)
    put(cz, CORD, r=1, force=True)
# --- шея ---
put(lift(ell(60, 92, 13, 12, 10), 2), SKIN * 0.85, r=0.6)
# --- голова: череп, челюсть, скулы, нос ---
head = ell(HX, HY, 20, 25, 19, rot=-0.06)
put(head, SKIN, r=0.55, sk=0.5)
jaw = ell(HX + 3, HY + 14, 15, 13, 14)
put(np.where(jaw > -0.5, jaw + 3, -1), SKIN, r=0.55, sk=0.5)
hm = (z > -0.5) & (alb == SKIN).all(2)
for (cx, cy, rx, ry, h) in [(HX + 4, 57, 14, 3.5, 2.8), (HX - 7, 68, 6, 5, 2.2), (HX + 13, 68, 4.5, 4.5, 1.6)]:  # надбровье, скулы
    z = np.where(hm, z + np.clip(ell(cx, cy, rx, ry, h), 0, None), z)
nose = ell(HX + 9, 69, 3.6, 8.5, 6, rot=0.12)
z = np.where(hm, z + np.clip(nose, 0, None), z)
z = np.where(hm, z + np.clip(ell(HX + 10, 76.5, 4.5, 2.2, 2), 0, None), z)  # крылья носа
for (cx, cy) in [(HX - 1, 63.5), (HX + 14, 63.5)]:  # глазницы
    s = ell(cx, cy, 5.2 if cx < HX else 3.8, 3.4, 2.6)
    z = np.where(hm & (s > 0), z - s, z)
z = np.where(hm, z + np.clip(ell(HX + 8, 83, 6, 2.4, 1.4), 0, None), z)  # губы
z = np.where(hm, z + np.clip(ell(HX + 6, 89, 6, 4, 1.6), 0, None), z)  # подбородок
# ухо слева (дальняя от зрителя сторона повернута к нам)
put(lift(ell(HX - 18, 68, 3.5, 6.5, 6), 6), SKIN * 0.95, r=0.6)
# --- волосы: кудри из множества шариков ---
for k in range(260):
    a = R.uniform(-np.pi * 1.05, 0.15)
    rr = R.uniform(0.85, 1.12)
    cx = HX - 2 + np.cos(a) * 22 * rr
    cy = HY - 4 + np.sin(a) * 26 * rr
    if cy > HY + 22 or (cx > HX + 6 and cy > HY - 10):
        continue
    s = R.uniform(2.2, 4.2)
    put(lift(ell(cx, cy, s, s, s * 0.9), 15 + R.uniform(0, 4)), HAIR * R.uniform(0.85, 1.25), r=0.75, sk=0.25)
# пряди у виска и на лоб
for (cx, cy) in [(HX - 12, 72), (HX - 14, 78), (HX + 2, 50), (HX + 8, 49)]:
    put(lift(ell(cx, cy, 2.6, 3.2, 2.5), 17), HAIR, r=0.75, sk=0.25)
# --- бандана, узел сверху ---
bm = (yy < HY - 13 + (xx - HX) * 0.1) & (yy > HY - 22 + (xx - HX) * 0.1)
bz = lift(ell(HX - 1, HY - 6, 23, 26, 21), 1.2)
bcol = BAND * (0.9 + 0.2 * (np.sin(xx * 0.9 + yy * 0.9) > 0.6)[..., None])
put(bz, bcol, mask=bm, r=1, force=True)
put(lift(ell(HX - 17, HY - 22, 5, 4, 4), 20), BAND, r=1)
put(lift(ell(HX - 23, HY - 26, 4, 2.5, 3, rot=0.6), 19), BAND * 0.9, r=1)
put(lift(ell(HX - 21, HY - 17, 3.5, 2.5, 3, rot=-0.5), 19), BAND * 0.9, r=1)

# ---------- освещение ----------
zz = np.where(z < -0.5, -40, z)
gx = np.gradient(zz, axis=1); gy = np.gradient(zz, axis=0)
n = np.dstack([-gx, -gy, np.full_like(zz, 1.25)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
key = np.array([0.72, -0.38, 0.58]); key /= np.linalg.norm(key)       # закат справа-сверху
rim = np.array([-0.92, -0.15, 0.22]); rim /= np.linalg.norm(rim)      # холодный контровой слева
dk = np.clip((n * key).sum(2), 0, 1)
dr = np.clip((n * rim).sum(2), 0, 1) ** 2.5
band_k = np.floor(dk * 4.2) / 4.2 * 0.55 + dk * 0.45  # частичная постеризация – мазки ступенями
col = alb * (0.2 + 1.15 * band_k)[..., None] * np.array([1.18, 0.9, 0.66])
col += alb * 0.12 * np.array([0.6, 0.7, 1.2])  # фиолетово-синий амбиент
col += dr[..., None] * np.array([70, 170, 185]) * np.where(spec_k > 0.4, 0.35, 1.0)[..., None] * (1.1 - 0.5 * rough[..., None])
hv = key + np.array([0, 0, 1]); hv /= np.linalg.norm(hv)
col += (np.clip((n * hv).sum(2), 0, 1) ** 30 * spec_k * 120)[..., None] * np.array([1, 0.9, 0.7])
ao = np.clip((z + 6) / 16, 0.35, 1)
col *= ao[..., None]


def px(x, y, c, a=1.0):
    x, y = int(round(x)), int(round(y))
    if 0 <= y < PH and 0 <= x < PW:
        col[y, x] = col[y, x] * (1 - a) + hexc(c) * a


# глаза: дальний уже, ближний шире
for (ex, w_, iris) in [(HX - 1, 4, -0.5), (HX + 14, 3, 0.3)]:
    for dx in range(-w_, w_ + 1):
        px(ex + dx, 64, '#d8c8b8' if abs(dx) < w_ else '#6a3a2a', 0.85)
    px(ex + iris, 64, '#2a1a14'); px(ex + iris + 1, 64, '#3a2a1e')
    px(ex + iris + 1, 63, '#ffffff', 0.6)
    for dx in range(-w_ - 1, w_ + 1):
        px(ex + dx, 63 - (abs(dx) < w_ - 1), '#3a1e16', 0.9)  # веко, ресницы
    for dx in range(-w_, w_ + 1):
        px(ex + dx, 66, '#7a4434', 0.35)  # мешки под глазами
# брови
for (bx, ln, tilt) in [(HX - 1, 6, 0.05), (HX + 14, 4, -0.2)]:
    for dx in range(-ln, ln + 1):
        px(bx + dx, 58.5 + dx * tilt - (abs(dx) < 2) * 0.6, '#2a1a14', 0.9)
# губы
for dx in range(-4, 6):
    px(HX + 7 + dx, 83, '#6a2a24', 0.85)
for dx in range(-3, 5):
    px(HX + 7 + dx, 84, '#9a4a3a', 0.6)
px(HX + 3, 82, '#5a2620', 0.6)
# ноздря и складка у носа
px(HX + 12, 77, '#4a2218'); px(HX + 8, 77, '#5a2a20', 0.6)
for k in range(5):
    px(HX + 15 + k * 0.4, 76 + k, '#7a3a2a', 0.45)
# веснушки и шрам
for k in range(18):
    x = R.uniform(HX + 2, HX + 18); y = R.uniform(68, 76)
    px(x, y, '#8a4a34', 0.45)
for k in range(6):
    px(HX - 9 + k * 0.4, 76 + k, '#e0a080', 0.6)
# серьга-кольцо
for a in np.linspace(0, 2 * np.pi, 14):
    px(HX - 18 + np.cos(a) * 2.4, 77 + np.sin(a) * 3, '#e8c060')
# значок на воротнике, швы и заплатка на куртке
for (x, y, c) in [(86, 104, '#d0d0c0'), (87, 104, '#e85a3a'), (86, 105, '#e85a3a'), (87, 105, '#d0d0c0')]:
    px(x, y, c)
patch = polym([(18, 128), (34, 126), (35, 140), (19, 142)])
col[patch] = mix(col[patch], col[patch] * np.array([0.7, 0.55, 0.45]) + np.array([30, 18, 8]), 0.7)
for t in np.linspace(0, 1, 9):
    px(18 + t * 16, 128 - t * 2, '#c8b890', 0.6); px(19 + t * 16, 142 - t * 2, '#c8b890', 0.6)
for y in range(108, 150, 3):
    px(26 - (y - 108) * 0.28, y, '#2a3018', 0.6); px(95 + (y - 108) * 0.24, y, '#2a3018', 0.6)
# фон белый, по краю силуэта – тёмная линия на теневой стороне, как у кисти
bg = z < -0.5
col[bg] = 255
sil = ~bg
out_r = sil & ~shift(sil, -1, 0)   # правый край (к свету)
out_l = sil & ~shift(sil, 1, 0)
col[out_l & ~bg] = mix(col[out_l & ~bg], hexc('#1a1a2a'), 0.5)
col = np.clip(col, 0, 255)

# квантование только фигуры, фон остаётся чисто белым
q, pal = quantize(col, ncol=40, dither=3)
q[bg] = 255
S_ = 6
big = Image.fromarray(upscale(q, S_))
canvas = Image.new('RGB', (1080, 1080), (255, 255, 255))
canvas.paste(big, ((1080 - PW * S_) // 2, 1080 - PH * S_ - 60))
canvas.save('/home/claude/concept/out/05-personazh.png')
Image.fromarray(upscale(q, 4)).save('/tmp/char4.png')
print('ok')
