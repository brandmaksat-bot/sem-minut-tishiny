"""Сцена 4: «Семь минут» – видение-коллаж: маяк гаснет, катер уходит под арку, буй мигает, капсула почты."""
import math
import numpy as np
from PIL import Image, ImageDraw
from px import *
from lib_city import skiff, skyline

R = rng(44)


def panel_beacon():
    c = Canvas(110, 205)
    c.c[:] = c.vgrad([(0, '#0e1e22'), (120, '#1e3a3a'), (205, '#2a4a42')])
    for k in range(70):
        x, y = R.integers(0, 110), R.integers(0, 130)
        c.c[y, x] = mix(hexc('#cfe8d8'), c.c[y, x], R.random() * 0.6)
    c.paint(c.curve((-10, 60), (120, 30), -14, 60), hexc('#4a6a5a'))
    # башня маяка
    tw = c.poly([(42, 205), (48, 78), (62, 78), (68, 205)])
    c.paint(tw, hexc('#0c1416'))
    for y in range(90, 205, 14):
        c.paint(c.rect(40, y, 70, y + 4) & tw, hexc('#1a2a2a'))
    c.paint(edge(tw, -1, 0), hexc('#5a8a7a'))
    c.paint(c.rect(44, 72, 66, 78), hexc('#0c1416'))
    lamp = c.rect(47, 58, 63, 72)
    c.paint(lamp, hexc('#2a3a36'))
    for x in range(48, 63, 3):
        c.paint(c.rect(x, 58, x + 1, 72), hexc('#0c1416'))
    c.paint(c.poly([(44, 58), (66, 58), (55, 48)]), hexc('#0c1416'))
    c.paint(c.line([(55, 48), (55, 42)]), hexc('#0c1416'))
    # гаснущий луч: обрывки
    for k, (x0, w) in enumerate([(63, 30), (20, 22)]):
        for j in range(w):
            a = 1 - j / w
            x = x0 + j if k == 0 else x0 + j
            if R.random() < a * 0.8:
                c.paint(c.rect(x, 63 - j * 0.12, x + 1, 67 + j * 0.12), hexc('#a8d0b0'), a * 0.5)
    # провода и птицы
    c.paint(c.curve((0, 150), (42, 140), 6, 40), hexc('#0c1416'))
    c.paint(c.curve((68, 132), (110, 140), 5, 40), hexc('#0c1416'))
    for bx in (14, 22, 86):
        by = 152 if bx < 40 else 135
        c.paint(c.ellipse(bx, by - 2, 1.5, 2) | c.rect(bx - 0.5, by - 5, bx + 1, by - 3), hexc('#0c1416'))
    # рамка-выделение на фонаре, как отметка в деле
    m = c.rect(44, 55, 66, 75) & ~c.rect(45, 56, 65, 74)
    c.paint(m, hexc('#c86a4a'))
    return c.c


def panel_arch():
    c = Canvas(160, 205)
    HZ = 130
    c.c[:] = c.vgrad([(0, '#1a1220'), (70, '#3a2230'), (HZ, '#8a4a3a')])
    # огромная планета низко над морем
    pm = c.ellipse(96, 150, 92, 92)
    band = np.sin((c.yy * 0.9 + c.xx * 0.25) * 0.18 + noise(205, 160, 10, 3) * 2)
    c.paint(pm, mix(hexc('#6a3a3a'), hexc('#b86a4a'), ((band + 1) / 2 * np.clip((150 - c.yy) / 92, 0, 1))[..., None]))
    c.paint(pm & ~c.ellipse(98, 152, 92, 92), hexc('#ffb070'))
    sea = c.rect(0, HZ, 160, 205)
    c.paint(sea, c.vgrad([(HZ, '#6a3a3a'), (205, '#140c14')]))
    for k in range(160):
        y = HZ + 1 + int(R.random() ** 1.4 * 74); x = 96 + R.normal(0, 20 + (y - HZ))
        c.paint(c.rect(x, y, x + R.integers(1, 5), y + 1) & sea, hexc('#d88a5a'), 0.7)
    # уходящий катер: силуэт с парусом
    skiff(c, 70, HZ + 6, 30, '#120a10', '#ff9a5a', sail='#1a1018', seed=2)
    c.paint(c.rect(70, HZ + 8, 104, HZ + 9), hexc('#120a10'), 0.5)
    for k in range(18):  # кильватер
        c.paint(c.rect(60 - k * 2, HZ + 7 + k * 0.6, 66 - k * 2, HZ + 8 + k * 0.6), hexc('#e8a070'), max(0, 0.8 - k * 0.05))
    # арка на переднем плане
    arch = c.rect(0, 0, 160, 205) & ~c.poly([(26, 205), (26, 70), (40, 40), (80, 20), (120, 40), (134, 70), (134, 205)])
    c.paint(arch, hexc('#0e080c'))
    c.paint(edge(arch, 1, 0) | edge(arch, -1, 0) | edge(arch, 0, 1), hexc('#c8683e'))
    # ряд кирпича внутри откоса
    for y in range(80, 205, 6):
        c.paint(c.rect(20, y, 26, y + 1), hexc('#3a2024'))
        c.paint(c.rect(134, y, 140, y + 1), hexc('#3a2024'))
    # знак буквы на замке арки – алиф
    plq = c.rect(74, 6, 86, 18)
    c.paint(plq, hexc('#2a1a14'))
    c.paint(edge(plq, 0, -1) | edge(plq, -1, 0), hexc('#c9a050'))
    c.paint(c.line([(81, 8), (79, 16)], 1), hexc('#ffd890'))
    c.paint(c.rect(81, 7, 82, 8), hexc('#ffd890'))
    # причал снизу, канат
    c.paint(c.rect(0, 190, 160, 205), hexc('#0e080c'))
    c.paint(c.rect(26, 190, 134, 191), hexc('#c8683e'))
    c.paint(c.curve((30, 192), (70, HZ + 9), 8, 40), hexc('#3a2024'))
    return c.c


def panel_buoy():
    c = Canvas(90, 90)
    c.c[:] = c.vgrad([(0, '#141c30'), (50, '#2a3a58'), (90, '#18223a')])
    fog = noise(90, 90, 12, 8, 2)
    c.c += (fog[..., None] - 0.5) * np.array([30, 40, 60])
    c.paint(c.rect(0, 58, 90, 90), hexc('#121a2c'))
    for k in range(60):
        y = 59 + int(R.random() * 30); x = R.integers(0, 90)
        c.paint(c.rect(x, y, x + R.integers(2, 6), y + 1), hexc('#3a4a6a'), 0.7)
    d = np.hypot(c.xx - 45, c.yy - 30)
    c.c += (np.array([255, 90, 70]) * (np.clip(1 - d / 34, 0, 1) ** 2 * 0.7)[..., None])
    by = c.poly([(36, 62), (54, 62), (50, 44), (40, 44)])
    c.paint(by, hexc('#5a1e22'))
    c.paint(c.rect(37, 52, 53, 55) & by, hexc('#d8d0c0'))
    c.paint(c.rect(44, 34, 46, 44), hexc('#1a1a22'))
    c.paint(c.ellipse(45, 31, 3, 3), hexc('#ffb0a0'))
    c.paint(c.ellipse(45, 66, 14, 2.5) & ~c.ellipse(45, 65, 11, 1.5), hexc('#8a3a3a'), 0.7)
    c.paint(edge(by, 1, 0), hexc('#ff8a6a'))
    for k in range(5):
        c.paint(c.ellipse(45, 31, 8 + k * 5, 8 + k * 5) & ~c.ellipse(45, 31, 7 + k * 5, 7 + k * 5) & (c.yy < 58), hexc('#ff7a6a'), 0.35 - k * 0.06)
    return c.c


def panel_capsule():
    c = Canvas(160, 110)
    c.c[:] = c.vgrad([(0, '#1e2a24'), (110, '#2e3a2e')])
    # трубы пневмопочты
    for (y0, r) in [(28, 9), (78, 12)]:
        p = c.rect(0, y0 - r, 160, y0 + r)
        g = np.clip(1 - np.abs(c.yy - y0 + r * 0.35) / r, 0, 1)
        c.paint(p, mix(hexc('#3a4a3a'), hexc('#a8b098'), (g ** 2)[..., None]))
        for x in range(10, 160, 34):
            c.paint(c.rect(x, y0 - r - 1, x + 4, y0 + r + 1), hexc('#7a6a3a'))
            c.paint(c.rect(x, y0 - r - 1, x + 1, y0 + r + 1), hexc('#c9a050'))
    # люк открыт, капсула выходит
    hatch = c.ellipse(96, 78, 7, 12)
    c.paint(hatch, hexc('#0e140e'))
    cap = c.rect(50, 70, 96, 87) | c.ellipse(50, 78.5, 4, 8.5)
    gg = np.clip(1 - np.abs(c.yy - 75) / 9, 0, 1)
    c.paint(cap, mix(hexc('#6a4a24'), hexc('#ffd890'), (gg ** 1.5)[..., None]))
    for x in (60, 80):
        c.paint(c.rect(x, 70, x + 2, 87), hexc('#5a3a1a'))
    c.paint(c.rect(66, 76, 76, 80), hexc('#d8d0b8'))  # ярлык
    c.paint(c.line([(67, 78), (75, 78)]), hexc('#3a2a1a'))
    # синяя варежка, зацепилась за шов
    mit = c.poly([(78, 86), (92, 86), (94, 100), (88, 106), (80, 104), (76, 96)]) | c.ellipse(77, 92, 3, 4)
    c.paint(mit, hexc('#2e4a8a'))
    for y in range(88, 106, 3):
        c.paint(c.rect(76, y, 94, y + 1) & mit, hexc('#3e5aa8'))
    c.paint(c.rect(78, 86, 92, 89), hexc('#d8d0c0'))
    c.paint(edge(mit, -1, 0), hexc('#7a9ad8'))
    # стрелка «против хода» на трубе
    for k in range(3):
        ax = 140 - k * 12
        c.paint(c.poly([(ax, 24), (ax - 6, 28), (ax, 32)]), hexc('#c86a4a'))
    return c.c


def q(img, n, seed):
    out, _ = quantize(img, ncol=n, dither=5)
    return Image.fromarray(upscale(out))


Wf, Hf = 1920, 1080
img = Image.new('RGB', (Wf, Hf), (10, 9, 10))
d = ImageDraw.Draw(img)
# тонкая сетка фона, как карта
for x in range(0, Wf, 40):
    d.line([(x, 0), (x, Hf)], fill=(18, 16, 16))
for y in range(0, Hf, 40):
    d.line([(0, y), (Wf, y)], fill=(18, 16, 16))
P = [((70, 120), q(panel_beacon(), 28, 1)), ((540, 120), q(panel_arch(), 40, 2)), ((1270, 110), q(panel_buoy(), 24, 3)), ((1210, 560), q(panel_capsule(), 32, 4))]
for (x, y), im in P:
    img.paste(im, (x, y))
d = ImageDraw.Draw(img)
for (x, y), im in P:
    w, h = im.size
    d.rectangle([x - 4, y - 4, x + w + 3, y + h + 3], outline=BRASS_D, width=3)
    d.rectangle([x - 1, y - 1, x + w, y + h], outline=(40, 30, 22), width=1)
# октагон поверх буя
x, y = 1270, 110; w = h = 360; k = 70
oct_ = [(x + k, y), (x + w - k, y), (x + w, y + k), (x + w, y + h - k), (x + w - k, y + h), (x + k, y + h), (x, y + h - k), (x, y + k)]
mask = Image.new('L', (Wf, Hf), 255); ImageDraw.Draw(mask).polygon(oct_, fill=0)
cover = Image.new('RGB', (Wf, Hf), (10, 9, 10))
region = Image.new('L', (Wf, Hf), 0); ImageDraw.Draw(region).rectangle([x - 6, y - 6, x + w + 6, y + h + 6], fill=255)
from PIL import ImageChops
m2 = ImageChops.multiply(mask, region)
img.paste(cover, (0, 0), m2)
d = ImageDraw.Draw(img)
d.polygon(oct_, outline=BRASS, width=3)
# соединительные линии-нити
d.line([(1270 + 180, 470), (1270 + 180, 556)], fill=BRASS_D, width=3)
d.line([(1180, 300), (1270, 300)], fill=BRASS_D, width=3)
d.line([(510, 940), (510, 958), (1200, 958)], fill=BRASS_D, width=2)
for (cx, cy) in [(1450, 470), (1180, 300), (510, 940)]:
    star8(d, cx, cy, 8, BRASS)
# подписи-время
text(d, (80, 966), '03:17 – маяк гаснет', 28, (200, 170, 120), path=FONT_ITC)
text(d, (1222, 1016 - 22), 'капсула шла против хода почты', 26, (160, 150, 120), path=FONT_ITC)
text(d, (1650, 360), 'буй', 26, (160, 150, 160), path=FONT_ITC)
img = scanlines(img, 0.05)
frame(img, '03:17 – 03:24')
img.save('/home/claude/concept/out/04-sem-minut.png')
print('ok')
