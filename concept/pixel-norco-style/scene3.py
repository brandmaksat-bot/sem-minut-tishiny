"""Сцена 3: Башня маяка. Диалог с Часовщиком: портрет и панель реплик."""
import math
import numpy as np
from PIL import Image, ImageDraw
from px import *
from lib_city import skyline, person
import portrait

cv = Canvas(); c = cv
R = rng(33)
FLOOR = 206
light = np.zeros((H, W, 3)); emit = np.zeros((H, W), bool)

# стена башни: каменная кладка, изгиб цилиндра
wall = c.rect(0, 0, W, FLOOR)
c.paint(wall, hexc('#7a5a48'))
for row, y in enumerate(range(0, FLOOR, 5)):
    off = (row % 2) * 6
    for x in range(-off, W, 12):
        c.paint(c.rect(x + 1, y + 1, x + 12, y + 5), hexc('#7a5a48') * (0.82 + R.random() * 0.3))
        if R.random() < 0.3:
            c.paint(c.rect(x + 2, y + 1, x + R.integers(4, 10), y + 2), hexc('#9a7a60'), 0.7)
    c.paint(c.rect(0, y, W, y + 1), hexc('#3a2820'))
cyl = np.clip(1 - np.abs(c.xx - 200) / 320, 0, 1) ** 0.7
c.c *= (0.65 + 0.35 * cyl)[..., None]
# пояс плитки с орнаментом
band = c.rect(0, 22, W, 30)
c.paint(band, hexc('#2e5a5a'))
for x in range(0, W, 8):
    c.paint(c.poly([(x, 26), (x + 4, 22.5), (x + 8, 26), (x + 4, 29.5)]), hexc('#c9a050'))
    c.paint(c.rect(x + 3, 25, x + 5, 27), hexc('#b8463a'))
c.paint(c.rect(0, 0, W, 12), hexc('#2a1c16'))
for bx in range(0, W, 40):
    c.paint(c.rect(bx, 0, bx + 8, 14), hexc('#3a281c'))

# окно со стрельчатым верхом: закат над морем
WX0, WX1, WY0, WY1 = 26, 112, 40, 172
wo = c.poly([(WX0 - 6, WY1 + 4), (WX0 - 6, WY0 + 22), ((WX0 + WX1) / 2, WY0 - 12), (WX1 + 6, WY0 + 22), (WX1 + 6, WY1 + 4)])
wg = c.poly([(WX0, WY1), (WX0, WY0 + 24), ((WX0 + WX1) / 2, WY0 - 4), (WX1, WY0 + 24), (WX1, WY1)])
c.paint(wo, hexc('#5a3e30'))
c.paint(edge(wo, -1, 0) | edge(wo, 0, -1), hexc('#8a6a50'))
sky = c.vgrad([(WY0 - 4, '#4a2a50'), (80, '#a84a4a'), (118, '#ec8a40'), (134, '#ffd27a')])
c.paint(wg, sky); emit |= wg
cl = noise(H, W, 7, 5, 2)
c.paint(wg & (cl > 0.62) & (c.yy < 120), hexc('#7a3a4a'))
c.paint(wg & (cl > 0.62) & ~shift(cl > 0.62, 0, -1) & (c.yy < 120), hexc('#ffb060'))
c.paint(c.ellipse(84, 130, 7, 7) & wg, hexc('#fff0c0'))
sea = wg & (c.yy >= 134)
c.paint(sea, c.vgrad([(134, '#e8904a'), (150, '#7a3a4a'), (WY1, '#3a2438')]))
for k in range(60):
    y = 135 + int(R.random() ** 1.5 * 36); x = 84 + R.normal(0, 3 + (y - 134) * 0.4)
    c.paint(c.rect(x, y, x + R.integers(1, 4), y + 1) & sea, hexc('#ffd890'))
city, cw = skyline(c, WX0, WX1, 134, 8, 2, 7, landmarks=[('spire', 46, 0.5)])
c.paint(city & wg, hexc('#7a3a4a'))
# переплёт и подоконник
mull = (c.rect((WX0 + WX1) / 2 - 1, WY0 - 4, (WX0 + WX1) / 2 + 1, WY1) | c.rect(WX0, 104, WX1, 106) | c.rect(WX0, 140, WX1, 141)) & wg
c.paint(mull, hexc('#2a1c16')); emit &= ~mull
c.paint(c.rect(WX0 - 8, WY1 + 2, WX1 + 8, WY1 + 6), hexc('#8a6a50'))
for k, (ox, col) in enumerate([(WX0 + 2, '#5a3a2a'), (WX0 + 10, '#2e5a6a')]):
    c.paint(c.rect(ox, WY1 - 6, ox + 6, WY1 + 2), hexc(col))  # банки с маслом

# колокол на балке
BX, BY = 150, 66
c.paint(c.rect(BX - 20, 34, BX + 20, 38), hexc('#3a281c'))
c.paint(c.line([(BX, 38), (BX, BY - 14)], 2), hexc('#2a1c16'))
bell = c.poly([(BX - 5, BY - 14), (BX + 5, BY - 14), (BX + 8, BY - 4), (BX + 13, BY + 6), (BX - 13, BY + 6), (BX - 8, BY - 4)])
c.paint(bell, mix(hexc('#e0a858'), hexc('#5a3a1e'), np.clip((c.xx - BX + 10) / 22, 0, 1)[..., None]))
c.paint(c.rect(BX - 13, BY + 3, BX + 13, BY + 5), hexc('#8a5a2a'))
c.paint(c.rect(BX - 10, BY - 6, BX + 10, BY - 5) & bell, hexc('#8a5a2a'))
c.paint(c.ellipse(BX, BY + 8, 2, 2), hexc('#3a2a1a'))
c.paint(c.line([(BX - 6, BY - 10), (BX - 9, BY + 2)]) & bell, hexc('#ffe0a0'))
# пружинный завод колокола
for k in range(5):
    c.paint(c.ellipse(BX + 26, 54, 6 - k, 6 - k) & ~c.ellipse(BX + 26, 54, 5 - k, 5 - k), hexc('#b8904a'))
c.paint(c.line([(BX + 20, 54), (BX + 10, BY - 8)]), hexc('#8a6a3a'))

# механизм маяка: линза Френеля на барабане, колонна с шестернями
LX, LY = 262, 52
cage = c.rect(LX - 46, LY - 36, LX + 46, LY + 40)
c.paint(cage, hexc('#3a281c'))
lens = c.ellipse(LX, LY + 2, 38, 34)
c.paint(lens, hexc('#2e5a5a'))
for k in range(9):
    rr = 36 - k * 4
    ringm = c.ellipse(LX, LY + 2, rr, rr * 0.9) & ~c.ellipse(LX, LY + 2, rr - 1.4, (rr - 1.4) * 0.9)
    c.paint(ringm, mix(hexc('#9ad0c8'), hexc('#ffb060'), np.clip((LX - c.xx) / 50 + 0.4, 0, 1)[..., None]), 0.8)
c.paint(c.ellipse(LX - 8, LY - 4, 5, 6), hexc('#ffe0a0'), 0.7); emit |= c.ellipse(LX - 8, LY - 4, 4, 5)
for x in range(LX - 46, LX + 47, 8):
    c.paint(c.rect(x, LY - 36, x + 2, LY + 40), hexc('#8a6a3a'))
c.paint(c.rect(LX - 50, LY - 40, LX + 50, LY - 34) | c.rect(LX - 50, LY + 38, LX + 50, LY + 44), hexc('#b8904a'))
c.paint(c.rect(LX - 50, LY + 43, LX + 50, LY + 44), hexc('#5a3a1e'))
col_ = c.rect(LX - 14, LY + 44, LX + 14, FLOOR + 6)
c.paint(col_, hexc('#5a3e28'))
c.paint(c.rect(LX - 14, LY + 44, LX - 11, FLOOR + 6), hexc('#8a6a40'))


def gear(cx, cy, r, teeth, col, hole=True):
    a = np.arctan2(c.yy - cy, c.xx - cx); d = np.hypot(c.xx - cx, c.yy - cy)
    m = d <= r - 1.5 + 1.5 * (np.sin(a * teeth) > 0)
    if hole:
        m &= ~(d < r * 0.25)
    spokes = (d < r * 0.75) & (d > r * 0.3) & (np.abs(np.sin(a * 3)) > 0.35)
    m &= ~spokes
    c.paint(m, hexc(col))
    c.paint(m & ~shift(m, 1, 1), hexc('#ffd08a'), 0.6)
    c.paint(m & ~shift(m, -1, -1), hexc('#2a1a10'), 0.6)
    return m


gear(LX - 30, 128, 16, 14, '#b8904a')
gear(LX - 8, 148, 10, 10, '#c9a050')
gear(LX + 26, 120, 20, 16, '#9a7a3a')
gear(LX + 6, 172, 12, 12, '#b8904a')
# катушка записи на стенде
RX, RY = 160, 168
c.paint(c.rect(RX - 2, RY, RX + 2, FLOOR), hexc('#3a281c'))
c.paint(c.rect(RX - 14, FLOOR - 2, RX + 14, FLOOR + 2), hexc('#3a281c'))
reel = c.ellipse(RX, RY, 12, 12)
c.paint(reel, hexc('#3a2a24'))
c.paint(c.ellipse(RX, RY, 9, 9), hexc('#6a4a3a'))
for k in range(3):
    a = k * 2.09
    c.paint(c.ellipse(RX + math.cos(a) * 5, RY + math.sin(a) * 5, 2, 2), hexc('#1a1210'))
c.paint(reel & ~shift(reel, 1, 1), hexc('#e0a868'))
c.paint(c.curve((RX + 10, RY + 6), (LX - 14, 150), 6, 30), hexc('#5a3a2a'))
# полка с инструментами на стене за катушкой
peg = c.rect(150, 96, 196, 140)
c.paint(peg, hexc('#6a4a32'))
for y in range(99, 139, 4):
    for x in range(153, 195, 4):
        c.c[y, x] = hexc('#3a281c')
for k, x in enumerate(range(156, 194, 6)):
    kind = k % 4
    if kind == 0:
        c.paint(c.rect(x, 100, x + 1, 118), hexc('#c8c0b0')); c.paint(c.rect(x - 1, 100, x + 2, 104), hexc('#8a3a2a'))
    elif kind == 1:
        c.paint(c.ellipse(x, 106, 2.5, 2.5) & ~c.ellipse(x, 106, 1.2, 1.2) | c.rect(x, 108, x + 1, 120), hexc('#b8b0a0'))
    elif kind == 2:
        c.paint(c.poly([(x - 2, 100), (x + 2, 100), (x + 1, 116), (x - 1, 116)]), hexc('#a8a090')); c.paint(c.rect(x - 1, 116, x + 2, 122), hexc('#6a3a1a'))
    else:
        c.paint(c.ellipse(x, 126, 3, 3) & ~c.ellipse(x, 126, 2, 2), hexc('#c9a050'))
c.paint(c.rect(150, 140, 196, 143), hexc('#8a6a4a'))
for k, x in enumerate(range(154, 192, 7)):
    c.paint(c.rect(x, 133, x + 5, 140), hexc(['#5a3a2a', '#2e4a5a', '#6a5a2a', '#3a2a24', '#7a4a2a', '#2e5a5a'][k % 6]))

# пол: доски, люк винтовой лестницы слева
floor = c.rect(0, FLOOR, W, H)
c.paint(floor, hexc('#6a4430'))
for k in range(-18, 30):
    xb = 200 + k * 26
    c.paint(c.line([(200 + (xb - 200) * 0.3, FLOOR), (xb, H)]) & floor, hexc('#3e2618'))
c.paint(floor & (blocky(H, W, 2, 7) > 0.75), hexc('#7a5038'), 0.6)
hole = c.poly([(0, 236), (44, 232), (70, H), (0, H)])
c.paint(hole, hexc('#140e0c'))
c.paint(edge(hole, 0, -1) | edge(hole, 1, 0), hexc('#8a6a4a'))
for k in range(4):
    c.paint(c.poly([(4 + k * 10, 244 + k * 6), (24 + k * 12, 242 + k * 6), (26 + k * 12, 246 + k * 6), (4 + k * 10, 248 + k * 6)]), hexc('#4a3020'))
rail = c.line([(2, 210), (48, 216), (66, 240)], 2)
c.paint(rail, hexc('#b8904a'))
for x in (6, 22, 38, 54):
    c.paint(c.rect(x, 212 + (x - 6) * 0.15, x + 1, 238), hexc('#8a6a3a'))
# педаль с замочной скважиной
PDX, PDY = 280, 238
ped = c.poly([(PDX - 12, PDY + 3), (PDX + 12, PDY + 3), (PDX + 9, PDY - 3), (PDX - 9, PDY - 3)])
c.paint(c.rect(PDX - 15, PDY + 3, PDX + 15, PDY + 6), hexc('#3a281c'))
c.paint(ped, hexc('#c9a050'))
c.paint(c.rect(PDX - 1, PDY - 1, PDX + 1, PDY + 2), hexc('#1a1210'))
c.paint(edge(ped, 0, -1), hexc('#ffe0a0'))
c.paint(c.line([(PDX - 6, PDY - 1), (PDX - 2, PDY - 1)]) | c.line([(PDX + 3, PDY + 1), (PDX + 7, PDY + 1)]), hexc('#8a6a30'))
c.paint(c.line([(PDX + 12, PDY), (LX + 4, FLOOR + 4)]), hexc('#5a3e28'))
# масленка, ящик с инструментом, шестерня на полу
c.paint(c.ellipse(160, 236, 5, 3.5) | c.poly([(160, 232), (167, 223), (168, 224), (162, 234)]), hexc('#7a2e24'))
tb = c.rect(310, 222, 344, 240)
c.paint(tb, hexc('#2e4a5a')); c.paint(c.rect(310, 222, 344, 225), hexc('#3e6a7a'))
c.paint(c.rect(323, 218, 331, 222) & ~c.rect(325, 219, 329, 222), hexc('#c9a050'))
gear(150, 252, 7, 9, '#9a7a3a')

# ---------- персонажи ----------
from lib_city import figure
_, hd = figure(c, 222, 238, 86, '#8a2e24', '#3a1410', '#c08060', light_dir=-1, facing=-1, hat='skullcap', beard='#dcd4c8', seed=11, arm_pose='forward')
key = c.line([(hd[0] - 3, hd[1]), (hd[0] - 9, hd[1] - 1)]) | c.ellipse(hd[0] - 10, hd[1] - 1, 1.6, 1.6)
c.paint(key, hexc('#ffd070'))
_, hd2 = figure(c, 104, 246, 82, '#3f5a3c', '#1d2a20', '#c88a62', light_dir=-1, facing=1, hat='helmet', trim='#c9a052', seed=12)
tub = c.line([(92, 190), (112, 218)], 3)
c.paint(tub, hexc('#8a5234')); c.paint(edge(tub, -1, 0), hexc('#ffc078'))
# висячая масляная лампа у механизма
from lib_city import lantern
c.paint(c.line([(192, 12), (192, 106)]), hexc('#2a1c16'))
lantern(c, 192, 112, 4, '#ffe2a0', halo=False)
emit |= c.poly([(188, 109), (196, 109), (195, 116), (189, 116)])
# ---------- свет ----------
light[:] = np.array([0.30, 0.30, 0.42])
shaft = c.poly([(WX0, WY0), (WX1, WY0 + 10), (WX1 + 190, H), (WX0 + 60, H)])
sf = np.clip(1 - np.abs((c.xx - (WX0 + WX1) / 2) - (c.yy - WY0) * 0.9) / 70, 0, 1)
light += (np.array([0.85, 0.55, 0.3]) * (0.35 + 0.65 * sf)[..., None]) * shaft[..., None]
d = np.hypot(c.xx - 84, c.yy - 130)
light += np.array([0.5, 0.3, 0.16]) * (np.clip(1 - d / 220, 0, 1) ** 1.5)[..., None]
d2 = np.hypot(c.xx - 192, (c.yy - 112) * 1.1)
light += np.array([0.95, 0.7, 0.42]) * (np.clip(1 - d2 / 110, 0, 1) ** 1.4)[..., None]
lit = c.c * light
lit[emit] = c.c[emit]
for k in range(60):
    x = int(R.integers(60, 260)); y = int(R.integers(60, 230))
    if shaft[y, x]:
        lit[y, x] = mix(lit[y, x], hexc('#ffe0a0'), 0.6)
c.c = lit

q, pal = quantize(c.c, ncol=64, dither=6, extra=['#3f5a3c', '#7a2c24', '#c9a050', '#9ad0d0', '#2e5a5a', '#d8d0c4'])
img = Image.fromarray(upscale(q)).convert('RGBA')
img = scanlines(img.convert('RGB'), 0.05).convert('RGBA')

# ---------- интерфейс диалога ----------
ov = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
PX0 = 1384
d.rectangle([PX0, 30, 1906, 1034], fill=(12, 10, 12, 226))
d.line([(PX0, 30), (PX0, 1034)], fill=BRASS_D + (255,), width=2)
img = Image.alpha_composite(img, ov)
# портрет
p = portrait.render()
pq, _ = quantize(p, ncol=36, dither=4)
pim = Image.fromarray(upscale(pq, 4))
PXp, PYp = 1056, 62
img.paste(pim, (PXp, PYp))
d = ImageDraw.Draw(img)
pw, ph = pim.size
d.rectangle([PXp - 4, PYp - 4, PXp + pw + 3, PYp + ph + 3], outline=BRASS, width=4)
d.rectangle([PXp - 10, PYp - 10, PXp + pw + 9, PYp + ph + 9], outline=BRASS_D, width=2)
for (x, y) in [(PXp - 10, PYp - 10), (PXp + pw + 9, PYp - 10), (PXp - 10, PYp + ph + 9), (PXp + pw + 9, PYp + ph + 9)]:
    star8(d, x, y, 9, BRASS)
# текст
TX = PX0 + 46; TW = 1906 - TX - 40
y = 78
GREY = (128, 116, 104); WHITE = (226, 214, 196); GOLD = (222, 172, 96); TEAL = (120, 196, 176); GREEN = (150, 186, 120)
blocks = [
    ('Часовщик', 'Это моя педаль. Я сделал её для ремонта: она отключает маяк и пускает в эфир старую запись.', 'old'),
    ('Картограф', 'А нажать её можно только ключом?', 'old'),
    ('Часовщик', 'Да. Запасной ключ я давно отдал сестре.', 'cur'),
]
for who, line, st in blocks:
    name_col = GOLD if who == 'Часовщик' else GREEN
    nc = tuple(int(v * (0.55 if st == 'old' else 1)) for v in name_col)
    tc = GREY if st == 'old' else WHITE
    d.line([(TX - 26, y + 18), (TX - 12, y + 18)], fill=BRASS_D, width=2)
    x = text(d, (TX, y), who + ':', 27, nc, spacing=2, caps=True)
    lines = wrap(line, 30, TW - (x - TX) - 10)
    first = True
    for ln in wrap(line, 30, TW):
        pass
    # первая строка после имени, остальные с начала
    words = line.split(); cur = ''; out = []; avail = TW - (x - TX) - 12
    for w_ in words:
        t = (cur + ' ' + w_).strip()
        if text_w(t, 30) > avail and cur:
            out.append(cur); cur = w_; avail = TW
        else:
            cur = t
    out.append(cur)
    text(d, (x + 12, y - 2), out[0], 30, tc)
    for ln in out[1:]:
        y += 40
        text(d, (TX, y - 2), ln, 30, tc)
    y += 66
# вопрос и выборы
y += 6
text(d, (TX, y), 'О чём попросить Часовщика?', 30, (200, 180, 150), path=FONT_ITC)
y += 62
d.line([(TX - 20, y - 14), (TX - 20, y + 150)], fill=BRASS_D, width=2)
for i, opt in enumerate(['Позвать сестру на разговор', 'Записать его рассказ']):
    sel = i == 0
    d.line([(TX - 20, y + 18), (TX + 4, y + 18)], fill=BRASS if sel else BRASS_D, width=2)
    if sel:
        d.polygon([(TX + 8, y + 10), (TX + 20, y + 18), (TX + 8, y + 26)], fill=TEAL)
    text(d, (TX + 30, y), '«' + opt + '»', 29, TEAL if sel else (90, 140, 128), spacing=1)
    y += 70
# кнопка «дальше»
d.polygon([(1846, 960), (1870, 976), (1846, 992)], fill=BRASS_D)
img = img.convert('RGB')
frame(img, 'Башня маяка')
hud_extra(img, bag=False)
img.save('/home/claude/concept/out/03-bashnya-mayaka.png')
Image.fromarray(q.astype(np.uint8)).save('/home/claude/concept/out/03-native.png')
print('ok')
