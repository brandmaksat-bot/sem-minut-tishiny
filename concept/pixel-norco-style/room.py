"""Свой персонаж сидит в комнате: кухня-каморка на закате, свет через жалюзи."""
import math
import numpy as np
from PIL import Image
from px import *

c = Canvas(); R = rng(51)
FLOOR = 214
light = np.zeros((H, W, 3)); emit = np.zeros((H, W), bool)

# стена: выцветшие обои в полоску, нижняя панель вагонки
c.paint(c.rect(0, 0, W, FLOOR), hexc('#8a8a6a'))
for x in range(0, W, 10):
    c.paint(c.rect(x, 0, x + 4, 150), hexc('#7e7e60'))
    for y in range(6, 150, 12):
        c.paint(c.rect(x + 7, y, x + 8, y + 2), hexc('#9a9070'))
c.paint(c.rect(0, 150, W, FLOOR), hexc('#5a6a6a'))
for x in range(0, W, 7):
    c.paint(c.rect(x, 150, x + 1, FLOOR), hexc('#465656'))
c.paint(c.rect(0, 148, W, 152), hexc('#d8d0b8'))
c.paint(c.rect(0, FLOOR - 4, W, FLOOR), hexc('#3a3a36'))
# пятна сырости
c.paint((noise(H, W, 14, 2) > 0.7) & (c.yy < 150), hexc('#76765a'), 0.6)
# потолок
c.paint(c.rect(0, 0, W, 14), hexc('#5a5444'))
c.paint(c.rect(0, 14, W, 16), hexc('#d8d0b8'))

# окно с жалюзи справа
WX0, WX1, WY0, WY1 = 300, 400, 34, 132
c.paint(c.rect(WX0 - 5, WY0 - 5, WX1 + 5, WY1 + 6), hexc('#d8d0b8'))
gl = c.rect(WX0, WY0, WX1, WY1)
c.paint(gl, c.vgrad([(WY0, '#e8904a'), (90, '#f8c070'), (WY1, '#ffe2a0')])); emit |= gl
# за окном: силуэт дерева, провода, крыша соседа
tree = (noise(H, W, 4, 9, 2) > 0.66) & (c.xx > 312) & (c.xx < 340) & (c.yy > 40) & (c.yy < 80) & gl
tree |= c.rect(325, 78, 328, WY1) & gl
c.paint(tree, hexc('#5a3a30')); emit &= ~tree
c.paint(c.curve((WX0, 70), (WX1, 60), 8) & gl, hexc('#3a2420')); emit &= ~c.curve((WX0, 70), (WX1, 60), 8)
roof = c.poly([(340, WY1), (360, 104), (400, 96), (400, WY1)]) & gl
c.paint(roof, hexc('#6a3a2e')); emit &= ~roof
for y in range(WY0, WY1, 4):  # планки жалюзи
    sl = c.rect(WX0, y, WX1, y + 2) & (c.yy < 100)
    c.paint(sl, hexc('#c8b890')); emit &= ~sl
c.paint(c.rect(WX0, WY0, WX1, WY0 + 3), hexc('#d8d0b8'))
c.paint(c.line([(WX0 + 30, WY0), (WX0 + 30, 108)]), hexc('#9a8a6a'))
c.paint(c.rect(WX0 - 8, WY1 + 4, WX1 + 8, WY1 + 8), hexc('#c8c0a8'))  # подоконник
# на подоконнике: банка с кистями, кактус, ракушка
c.paint(c.rect(310, 124, 318, 136), hexc('#7aa8a0'), 0.8); c.paint(c.line([(312, 124), (309, 112)]) | c.line([(315, 124), (318, 114)]), hexc('#8a5a2a'))
c.paint(c.poly([(380, 136), (390, 136), (389, 128), (381, 128)]), hexc('#a8583a'))
c.paint(c.ellipse(385, 122, 3, 6), hexc('#4a6a3a'))
c.paint(c.ellipse(362, 134, 5, 3), hexc('#e8c8b0'))

# холодильник слева
fr = c.rect(18, 70, 74, FLOOR)
c.paint(fr, hexc('#c8c4b0'))
c.paint(c.rect(18, 70, 74, 74), hexc('#d8d4c0'))
c.paint(c.rect(18, 124, 74, 126), hexc('#7a786a'))
c.paint(c.rect(66, 90, 69, 116) | c.rect(66, 132, 69, 160), hexc('#8a887a'))
for (mx, my, col) in [(30, 96, '#c83a2a'), (44, 100, '#e8c040'), (36, 140, '#3a6a9a'), (52, 150, '#e8e0d0')]:
    c.paint(c.rect(mx, my, mx + 9, my + 11), hexc(col))  # записки и магниты
    c.paint(c.rect(mx + 1, my + 3, mx + 8, my + 4) | c.rect(mx + 1, my + 6, mx + 6, my + 7), hexc('#5a5a5a'), 0.5)
c.paint(c.rect(20, 52, 70, 70), hexc('#6a4a32'))  # коробки сверху
c.paint(c.rect(26, 40, 58, 52), hexc('#8a6a42'))
c.paint(c.rect(24, 58, 40, 62), hexc('#c8b890'))
# полка с банками и радио
c.paint(c.rect(100, 60, 210, 63), hexc('#6a4a32'))
for k, x in enumerate(range(104, 170, 9)):
    jar = c.rect(x, 46, x + 7, 60)
    c.paint(jar, hexc(['#b8a050', '#8a3a2a', '#c8c0a0', '#5a7a3a', '#a86a2a', '#d8d0b0', '#7a5a8a', '#b85a3a'][k % 8]))
    c.paint(c.rect(x, 44, x + 7, 47), hexc('#a8a090'))
    c.paint(c.rect(x + 1, 50, x + 6, 54), hexc('#e8e0c8'), 0.7)
radio = c.rect(174, 44, 206, 60)
c.paint(radio, hexc('#6a3a2a')); c.paint(c.rect(178, 47, 192, 57), hexc('#c8b080'))
for y in range(48, 57, 2):
    c.paint(c.rect(179, y, 191, y + 1), hexc('#8a6a40'))
c.paint(c.ellipse(199, 52, 3, 3), hexc('#d8c8a0'))
c.paint(c.line([(204, 44), (214, 26)]), hexc('#c8c8c8'))
# календарь и фото на стене
cal = c.rect(110, 82, 140, 120)
c.paint(cal, hexc('#e8e0c8')); c.paint(c.rect(110, 82, 140, 98), hexc('#4a7a8a'))
c.paint(c.ellipse(125, 92, 5, 3), hexc('#e8c070'))
for y in range(101, 118, 3):
    for x in range(112, 139, 4):
        c.paint(c.rect(x, y, x + 2, y + 1), hexc('#8a8a80'))
c.paint(c.rect(127, 107, 130, 110) & ~c.rect(128, 108, 129, 109), hexc('#c83a2a'))
ph = c.rect(150, 86, 170, 104)
c.paint(ph, hexc('#3a2a20')); c.paint(c.rect(152, 88, 168, 102), hexc('#7a9aa0'))
c.paint(c.poly([(152, 102), (158, 94), (164, 98), (168, 92), (168, 102)]), hexc('#3a5a4a'))
# висячая лампа
c.paint(c.line([(250, 16), (250, 40)]), hexc('#2a2420'))
sh_ = c.poly([(240, 48), (260, 48), (255, 40), (245, 40)])
c.paint(sh_, hexc('#3a6a5a'))
bulb = c.ellipse(250, 49, 3, 2)
c.paint(bulb, hexc('#fff0c0')); emit |= bulb

# пол: линолеум в клетку
fl = c.rect(0, FLOOR, W, H)
c.paint(fl, hexc('#8a7a5a'))
for k in range(-20, 30):
    xb = 250 + k * 30
    c.paint(c.line([(250 + (xb - 250) * 0.35, FLOOR), (xb, H)]) & fl, hexc('#6a5a40'))
y = FLOOR + 3.0; st = 4.0; i = 0
while y < H:
    c.paint(c.rect(0, y, W, y + 1) & fl, hexc('#6a5a40')); st *= 1.3; y += st
c.paint(fl & (blocky(H, W, 2, 4) > 0.8), hexc('#9a8a6a'), 0.5)
c.paint(c.ellipse(140, 252, 70, 10), hexc('#5a4a3a'), 0.5)  # протёртое место

# стол и стул
TX0, TX1, TY = 262, 420, 170
top = c.poly([(TX0, TY), (TX1, TY), (TX1 + 16, TY + 14), (TX0 - 12, TY + 14)])
c.paint(top, hexc('#c8a878'))
c.paint(c.rect(TX0 - 12, TY + 14, TX1 + 16, TY + 18), hexc('#8a6a42'))
for x in (TX0 - 6, TX1 + 8, TX0 + 14, TX1 - 10):
    c.paint(c.rect(x, TY + 18, x + 4, FLOOR + (8 if x in (TX0 - 6, TX1 + 8) else 0)), hexc('#6a4a2e'))
# клеёнка в клетку
for x in range(TX0 - 10, TX1 + 16, 6):
    c.paint(c.line([(x, TY + 14), (x + 8, TY)]) & top, hexc('#b89868'), 0.6)
# на столе: кружка, тарелка, газета, гаечный ключ, пепельница-ракушка
c.paint(c.ellipse(350, TY + 7, 12, 3.5), hexc('#e8e4d8')); c.paint(c.ellipse(350, TY + 7, 7, 2), hexc('#c8c0b0'))
c.paint(c.poly([(370, TY + 2), (404, TY + 2), (410, TY + 11), (374, TY + 12)]), hexc('#d8d0b8'))
for y_ in range(TY + 4, TY + 11, 2):
    c.paint(c.rect(376, y_, 404, y_ + 1), hexc('#8a8478'), 0.6)
c.paint(c.line([(318, TY + 11), (336, TY + 6)], 2), hexc('#8a8a90'))
c.paint(c.ellipse(316, TY + 12, 3, 2) & ~c.ellipse(316, TY + 12, 1.4, 1), hexc('#8a8a90'))
# стул (под ним)
CX = 238
c.paint(c.rect(CX - 18, 176, CX + 22, 180), hexc('#7a5a3a'))
for x in (CX - 16, CX + 18):
    c.paint(c.rect(x, 180, x + 3, FLOOR + 4), hexc('#5a3e28'))
c.paint(c.rect(CX - 20, 120, CX - 16, 180), hexc('#5a3e28'))
for y_ in (126, 140, 154):
    c.paint(c.rect(CX - 20, y_, CX - 6, y_ + 2), hexc('#6a4a30'))

# ---------- персонаж: сидит лицом к столу (вправо), вполоборота ----------
SK = hexc('#b9785a'); SKd = hexc('#7a4a3a'); JK = hexc('#5a6a3a'); JKd = hexc('#3a4626'); TR = hexc('#3a3e4a')
u = 12.2
hx, hy = 246, 108
# ноги: бедро вперёд, голень вниз
thigh = c.line([(CX - 4, 172), (CX + 30, 174)], 13)
shin = c.line([(CX + 30, 176), (CX + 34, FLOOR - 4)], 11)
c.paint(thigh | shin, TR)
c.paint(c.line([(CX - 4, 168), (CX + 34, 170)]) & thigh, TR * 1.3)
boot = c.poly([(CX + 27, FLOOR - 6), (CX + 39, FLOOR - 6), (CX + 48, FLOOR + 2), (CX + 48, FLOOR + 5), (CX + 26, FLOOR + 5)])
c.paint(boot, hexc('#4a3020')); c.paint(c.rect(CX + 26, FLOOR + 3, CX + 48, FLOOR + 5), hexc('#2a1a12'))
# корпус чуть наклонён к столу
torso = c.poly([(hx - 20, 128), (hx + 6, 122), (hx + 22, 132), (hx + 22, 160), (hx + 12, 176), (hx - 20, 176), (hx - 24, 150)])
c.paint(torso, mix(JK * 1.1, JKd, np.clip((hx + 20 - c.xx) / 44, 0, 1)[..., None]))
for (a, b) in [((hx - 12, 140), (hx - 16, 174)), ((hx - 2, 146), (hx - 4, 174)), ((hx + 10, 150), (hx + 8, 172))]:
    c.paint(c.line([a, b]) & torso, JKd, 0.8)
c.paint(c.poly([(hx - 24, 150), (hx - 20, 176), (hx - 10, 176), (hx - 14, 150)]) & torso, JKd)
# воротник вельвет и футболка
col_ = c.poly([(hx - 6, 122), (hx + 10, 120), (hx + 18, 130), (hx + 8, 140), (hx, 130)])
c.paint(col_, hexc('#6a4228'))
for k in range(int(hx - 6), int(hx + 18), 2):
    c.paint(c.rect(k, 120, k + 1, 140) & col_, hexc('#5a3420'))
c.paint(c.poly([(hx + 6, 126), (hx + 14, 126), (hx + 10, 140)]), hexc('#2e6a6a'))
# дальняя рука (левая) на колене
c.paint(c.line([(hx - 16, 132), (hx - 14, 156), (hx + 4, 168)], 8), JKd * 0.9)
c.paint(c.ellipse(hx + 8, 168, 4, 3), SKd)
# шея и голова
c.paint(c.rect(hx - 2, hy + 10, hx + 7, 126), SKd)
head = c.ellipse(hx + 2, hy, 9.5, 12)
c.paint(head, mix(SK * 1.08, SKd, np.clip((hx + 8 - c.xx) / 18, 0, 1)[..., None]))
c.paint(c.ellipse(hx + 7, hy + 9, 5, 4) & ~head, SK * 0.95)  # челюсть
jaw = c.ellipse(hx + 6, hy + 7, 6, 5.5)
c.paint(jaw & ~head, SK)
c.paint(c.rect(hx + 11, hy - 1, hx + 13, hy + 4), SK * 1.05)  # нос
c.paint(c.rect(hx + 12, hy + 3, hx + 13, hy + 4), SKd)
c.paint(c.rect(hx + 6, hy - 3, hx + 9, hy - 2), hexc('#2a1a14'))  # глаз
c.paint(c.rect(hx + 5, hy - 5, hx + 10, hy - 4), hexc('#2a1a14'), 0.8)  # бровь
c.paint(c.rect(hx + 8, hy + 7, hx + 12, hy + 8), hexc('#6a2a24'))  # губы
c.paint(c.ellipse(hx - 6, hy + 2, 2, 3.5), SKd)  # ухо
for a in np.linspace(0, 2 * np.pi, 10):
    xx_, yy_ = int(hx - 6 + math.cos(a) * 1.6), int(hy + 7 + math.sin(a) * 2)
    c.c[yy_, xx_] = hexc('#e8c060')
# кудри + бандана
for k in range(90):
    a = R.uniform(-math.pi, 0.05); rr = R.uniform(0.9, 1.15)
    cx_ = hx - 1 + math.cos(a) * 11 * rr; cy_ = hy - 3 + math.sin(a) * 12 * rr
    if cx_ > hx + 6 and cy_ > hy - 6:
        continue
    s = R.uniform(1.4, 2.6)
    c.paint(c.ellipse(cx_, cy_, s, s), hexc('#2a1c18') * R.uniform(0.8, 1.4))
for (cx_, cy_) in [(hx - 7, hy + 6), (hx - 8, hy + 10)]:
    c.paint(c.ellipse(cx_, cy_, 2, 2.4), hexc('#2a1c18'))
band = (c.ellipse(hx, hy - 3, 11.5, 13) & (c.yy > hy - 12 + (c.xx - hx) * 0.15) & (c.yy < hy - 7 + (c.xx - hx) * 0.15))
c.paint(band, hexc('#a8332c'))
c.paint(c.ellipse(hx - 10, hy - 11, 3, 2.4) | c.poly([(hx - 12, hy - 11), (hx - 18, hy - 15), (hx - 16, hy - 8)]), hexc('#8a2a24'))
# ближняя рука на столе, держит кружку
arm = c.line([(hx + 16, 132), (hx + 22, 156), (hx + 50, TY + 2)], 9)
c.paint(arm, JK)
c.paint(c.line([(hx + 22, 156), (hx + 50, TY + 2)]) & arm, JK * 1.25)
c.paint(c.ellipse(hx + 55, TY, 4.5, 3.5), SK)
mug = c.rect(hx + 56, TY - 12, hx + 66, TY + 2)
c.paint(mug, hexc('#c8443a')); c.paint(c.ellipse(hx + 61, TY - 12, 5, 1.6), hexc('#3a1a10'))
c.paint(c.ellipse(hx + 68, TY - 5, 3, 4) & ~c.ellipse(hx + 68, TY - 5, 1.5, 2.4) & ~mug, hexc('#c8443a'))
c.paint(c.rect(hx + 58, TY - 8, hx + 64, TY - 4), hexc('#e8e0d0'))
for k in range(3):  # пар
    c.paint(c.curve((hx + 59 + k * 3, TY - 14), (hx + 60 + k * 3, TY - 26), 0, 10) & (blocky(H, W, 2, k) > 0.3), hexc('#e8e0d0'), 0.5)
fig = torso | head | jaw | arm | thigh | shin | col_
# кот под столом
cat = c.ellipse(380, FLOOR + 6, 14, 6) | c.ellipse(368, FLOOR, 5, 5) | c.poly([(364, FLOOR - 4), (365, FLOOR - 9), (368, FLOOR - 5)]) | c.poly([(370, FLOOR - 5), (372, FLOOR - 9), (373, FLOOR - 4)])
c.paint(cat, hexc('#2a2420'))
c.paint(c.curve((394, FLOOR + 8), (402, FLOOR - 2), -3, 12, 2), hexc('#2a2420'))
c.paint(c.rect(366, FLOOR - 1, 367, FLOOR) | c.rect(370, FLOOR - 1, 371, FLOOR), hexc('#c8d060'))

# ---------- свет ----------
light[:] = np.array([0.38, 0.40, 0.56])
# полосы закатного света из жалюзи на стену, стол и персонажа: проекция влево-вниз
patch = c.poly([(120, 52), (296, 30), (296, 150), (120, 172)])
stripes = (((c.yy + (c.xx - 296) * 0.13) % 6) < 2.6) & patch & ~(head | jaw)
light[stripes] += np.array([0.95, 0.6, 0.3])
light[(head | jaw)] += np.array([0.2, 0.12, 0.06])
d = np.hypot(c.xx - WX1, c.yy - 90)
light += np.array([0.55, 0.32, 0.16]) * (np.clip(1 - d / 300, 0, 1) ** 1.3)[..., None]
d2 = np.hypot(c.xx - 250, (c.yy - 50) * 0.8)
light += np.array([0.5, 0.42, 0.26]) * (np.clip(1 - d2 / 150, 0, 1) ** 1.6)[..., None]
lit = c.c * light
lit[emit] = c.c[emit]
# кромка заката на фигуре со стороны окна и холодная с другой
rim = fig & ~shift(fig, -1, 0)
lit[rim] = mix(lit[rim], hexc('#ffc078'), 0.75)
rimc = fig & ~shift(fig, 1, 0)
lit[rimc] = mix(lit[rimc], hexc('#7ab8c0'), 0.5)
c.c = lit

q, pal = quantize(c.c, ncol=64, dither=6, extra=['#a8332c', '#5a6a3a', '#2e6a6a', '#c8443a', '#ffc078'])
big = Image.fromarray(upscale(q))
big = scanlines(big, 0.05)
frame(big, 'Кухня')
hud_extra(big)
big.save('/home/claude/concept/out/06-v-komnate.png')
print('ok')
