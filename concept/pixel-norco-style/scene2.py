"""Сцена 2: Портовый архив. Интерьер: лампа на столе, окно в сумерки, Картограф над дежурной картой."""
import math
import numpy as np
from PIL import Image
from px import *
from lib_city import skyline, lantern

cv = Canvas(); c = cv
R = rng(12)
FLOOR = 196   # линия стыка стены и пола
light = np.zeros((H, W, 3))      # освещённость (множитель)
emit = np.zeros((H, W), bool)    # светящиеся пиксели – не затемнять

# ---------- альбедо ----------
# стена: тёмно-зелёная с орнаментом из тюльпанов
wall = c.rect(0, 0, W, FLOOR)
c.paint(wall, hexc('#4a5a44'))
for ty in range(14, FLOOR - 20, 16):
    for tx in range((ty // 16 % 2) * 8, W, 16):
        t = c.poly([(tx, ty - 4), (tx + 2, ty), (tx, ty + 3), (tx - 2, ty)]) | c.rect(tx, ty + 3, tx + 1, ty + 7)
        c.paint(t, hexc('#5e6e50'))
        c.paint(c.rect(tx - 3, ty + 5, tx - 1, ty + 6) | c.rect(tx + 2, ty + 5, tx + 4, ty + 6), hexc('#56664a'))
# панели внизу стены
c.paint(c.rect(0, 150, W, FLOOR), hexc('#5a3a2a'))
for k in range(0, W, 24):
    p = c.rect(k + 3, 155, k + 21, FLOOR - 4)
    c.paint(edge(p, 0, -1) | edge(p, -1, 0), hexc('#7a5238')); c.paint(edge(p, 0, 1) | edge(p, 1, 0), hexc('#3a2418'))
c.paint(c.rect(0, 148, W, 151), hexc('#7a5238'))
# потолочная балка и карниз
c.paint(c.rect(0, 0, W, 16), hexc('#3a2a22'))
c.paint(c.rect(0, 16, W, 19), hexc('#6a4a32'))
for k in range(0, W, 6):
    c.paint(c.rect(k, 19, k + 3, 21), hexc('#6a4a32'))
for bx in (60, 230, 400):
    c.paint(c.rect(bx, 0, bx + 14, 16), hexc('#4a3426')); c.paint(c.rect(bx, 14, bx + 14, 16), hexc('#2a1c16'))

# окно: стрельчатое, вид на вечерний город
WX0, WX1, WY0, WY1 = 236, 352, 34, 146
wout = c.poly([(WX0, WY1), (WX0, WY0 + 38), (WX0 + 14, WY0 + 14), ((WX0 + WX1) / 2, WY0), (WX1 - 14, WY0 + 14), (WX1, WY0 + 38), (WX1, WY1)])
wgl = c.poly([(WX0 + 6, WY1 - 4), (WX0 + 6, WY0 + 40), (WX0 + 18, WY0 + 20), ((WX0 + WX1) / 2, WY0 + 8), (WX1 - 18, WY0 + 20), (WX1 - 6, WY0 + 40), (WX1 - 6, WY1 - 4)])
c.paint(wout, hexc('#6a4a32'))
skyw = c.vgrad([(WY0, '#1b2140'), (80, '#3a3360'), (112, '#7a4a6a'), (WY1, '#c77a64')])
c.paint(wgl, skyw); emit |= wgl
# в окне: планета, кольцо, город
pl = c.ellipse(268, 74, 22, 22) & wgl
c.paint(pl, mix(hexc('#3a3058'), hexc('#d9b0a0'), np.clip(((c.xx - 262) * 0.7 + (c.yy - 70) * 0.7) / 24 + 0.5, 0, 1)[..., None]))
for k in range(-3, 4):
    c.paint(c.line([(246, 74 + k * 6 + 2), (290, 70 + k * 6)]) & pl, hexc('#7a6a90'), 0.6)
c.paint(c.curve((WX0, 100), (WX1, 92), -26, 60) & wgl, hexc('#e0b0a0'), 0.7)
city, cw = skyline(c, WX0, WX1, 132, 5, 4, 16, landmarks=[('mosque', 318, 0.8), ('tower', 258, 0.7)])
c.paint(city & wgl, hexc('#2a2440'))
for (x, y) in cw:
    if wgl[y, x]:
        c.c[y, x] = hexc('#ffcf7a')
c.paint(c.rect(WX0, 132, WX1, WY1) & wgl, hexc('#3a2a44'))
for k in range(40):
    x = R.integers(WX0 + 6, WX1 - 6); y = R.integers(134, WY1 - 4)
    c.paint(c.rect(x, y, x + R.integers(1, 4), y + 1) & wgl, hexc('#e8a070'), 0.8)
for (sx, sy) in [(300, 50), (320, 62), (250, 46), (336, 80), (290, 40)]:
    if wgl[sy, sx]:
        c.c[sy, sx] = hexc('#ffffff')
# переплёт
mull = (c.rect((WX0 + WX1) / 2 - 1, WY0, (WX0 + WX1) / 2 + 1, WY1) | c.rect(WX0, 96, WX1, 98) | c.rect(WX0, 120, WX1, 121)) & wgl
for k in range(WX0 + 6, WX1 - 6, 19):
    mull |= c.rect(k, WY0 + 30, k + 1, WY1) & wgl
c.paint(mull, hexc('#3a2a22')); emit &= ~mull
c.paint(c.rect(WX0 - 4, WY1, WX1 + 4, WY1 + 4), hexc('#8a6a4a'))  # подоконник
# на подоконнике: горшок с геранью, свёрток
c.paint(c.poly([(WX0 + 6, WY1), (WX0 + 14, WY1), (WX0 + 13, WY1 - 7), (WX0 + 7, WY1 - 7)]), hexc('#a85a3a'))
for j in range(7):
    a = -math.pi / 2 + (j - 3) * 0.4
    c.paint(c.line([(WX0 + 10, WY1 - 7), (WX0 + 10 + math.cos(a) * 8, WY1 - 7 + math.sin(a) * 9)]), hexc('#3a5a2a'))
for (fx, fy) in [(WX0 + 6, WY1 - 15), (WX0 + 13, WY1 - 16), (WX0 + 10, WY1 - 18)]:
    c.paint(c.rect(fx, fy, fx + 2, fy + 2), hexc('#d8403a'))

# левый стеллаж: книги и тубусы
SH0, SH1 = 8, 120
c.paint(c.rect(SH0, 22, SH1, 200), hexc('#5a3a26'))
for sy in range(30, 196, 24):
    c.paint(c.rect(SH0 + 3, sy, SH1 - 3, sy + 20), hexc('#24160f'))
    c.paint(c.rect(SH0, sy + 20, SH1, sy + 23), hexc('#7a5236'))
    x = SH0 + 4
    while x < SH1 - 6:
        kind = R.random()
        if kind < 0.62:  # корешок
            bw = int(R.integers(2, 5)); bh = int(R.integers(13, 20))
            col = hexc(['#7a2e2a', '#2e4a5a', '#6a5a2a', '#3a5a3a', '#8a6a3a', '#5a2e4a', '#a08050', '#3a3a4a'][R.integers(0, 8)])
            col = col * (0.85 + R.random() * 0.3)
            b = c.rect(x, sy + 20 - bh, x + bw, sy + 20)
            c.paint(b, col)
            c.paint(c.rect(x, sy + 20 - bh + 3, x + bw, sy + 20 - bh + 4), hexc('#d8b060'), 0.7)
            if R.random() < 0.15 and bw > 2:
                c.paint(c.rect(x, sy + 20 - bh, x + bw, sy + 20 - bh + 1), col * 1.3)
            x += bw
        elif kind < 0.8:  # стопка тубусов-торцов
            for k in range(3):
                for j in range(2 - (k == 2)):
                    cx_, cy_ = x + 3 + j * 6 + (k == 2) * 3, sy + 17 - k * 5
                    e = c.ellipse(cx_, cy_, 2.6, 2.6)
                    c.paint(e, hexc('#d8c49a')); c.paint(c.ellipse(cx_, cy_, 1, 1), hexc('#8a6a4a'))
            x += 14
        elif kind < 0.9:  # наклонённая книга
            b = c.poly([(x, sy + 20), (x + 3, sy + 20), (x + 10, sy + 6), (x + 7, sy + 5)])
            c.paint(b, hexc('#4a3a5a')); x += 11
        else:
            x += int(R.integers(3, 7))
    # пыль на полке
# лестница
for (a, b) in [((112, 200), (132, 24)), ((124, 200), (144, 24))]:
    c.paint(c.line([a, b], 2), hexc('#8a6240'))
for k in range(8):
    t = k / 8 + 0.06
    c.paint(c.line([(112 + 20 * t, 200 - 176 * t), (124 + 20 * t, 200 - 176 * t)]), hexc('#7a5236'))

# правый шкаф с ячейками и свитками
CX0, CX1 = 372, 474
c.paint(c.rect(CX0, 26, CX1, 200), hexc('#5e3c28'))
for gy in range(34, 140, 15):
    for gx in range(CX0 + 4, CX1 - 6, 14):
        cell = c.rect(gx, gy, gx + 12, gy + 12)
        c.paint(cell, hexc('#22150e'))
        n = R.integers(0, 4)
        for k in range(n):
            ex, ey = gx + 3 + (k % 2) * 6, gy + 9 - (k // 2) * 5
            c.paint(c.ellipse(ex, ey, 2.6, 2.6), hexc(['#e0cfa0', '#d0b888', '#c4a878'][k % 3]))
            c.paint(c.rect(ex, ey, ex + 1, ey + 1), hexc('#8a6a48'))
        if R.random() < 0.15:
            c.paint(c.rect(gx + 2, gy + 6, gx + 10, gy + 8), hexc('#b84a3a'))  # сургуч
# ярлычки
for gy in range(46, 140, 15):
    for gx in range(CX0 + 7, CX1 - 6, 14):
        c.paint(c.rect(gx, gy, gx + 5, gy + 2), hexc('#d8c8a0'))
# ящики внизу шкафа
for dy in range(146, 196, 16):
    dr = c.rect(CX0 + 4, dy, CX1 - 4, dy + 13)
    c.paint(dr, hexc('#6a4430'))
    c.paint(edge(dr, 0, -1), hexc('#8a5c3c'))
    c.paint(c.rect((CX0 + CX1) / 2 - 3, dy + 5, (CX0 + CX1) / 2 + 3, dy + 7), hexc('#c8a05a'))
# армиллярная сфера на шкафу
AC = (424, 10)
# (ниже рисуем на шкафу, т.к. верх срезан рамкой: ставим на полке справа от окна)
ST = (362, 128)
c.paint(c.rect(ST[0] - 6, ST[1], ST[0] + 6, ST[1] + 3), hexc('#8a6a3a'))
c.paint(c.rect(ST[0] - 1, ST[1] - 10, ST[0] + 1, ST[1]), hexc('#b8904a'))
for k, (rx, ry) in enumerate([(9, 9), (9, 3), (3, 9), (8, 5)]):
    ring = c.ellipse(ST[0], ST[1] - 19, rx, ry) & ~c.ellipse(ST[0], ST[1] - 19, rx - 1, ry - 1)
    c.paint(ring, hexc('#c9a050') if k % 2 == 0 else hexc('#9a7a3a'))
c.paint(c.ellipse(ST[0], ST[1] - 19, 2, 2), hexc('#5a8a9a'))

# висячий фонарь сверху
HL = (178, 46)
c.paint(c.line([(HL[0], 16), (HL[0], HL[1] - 10)]), hexc('#2a1c16'))
lamp_body = c.poly([(HL[0] - 6, HL[1] - 6), (HL[0] + 6, HL[1] - 6), (HL[0] + 4, HL[1] + 8), (HL[0] - 4, HL[1] + 8)])
c.paint(lamp_body, hexc('#ffd88a')); emit |= lamp_body
cap = c.poly([(HL[0] - 8, HL[1] - 6), (HL[0] + 8, HL[1] - 6), (HL[0], HL[1] - 14)])
c.paint(cap, hexc('#8a6a3a'))
for k in (-3, 0, 3):
    c.paint(c.rect(HL[0] + k, HL[1] - 6, HL[0] + k + 1, HL[1] + 8), hexc('#7a5a2a')); emit &= ~c.rect(HL[0] + k, HL[1] - 6, HL[0] + k + 1, HL[1] + 8)
c.paint(c.poly([(HL[0] - 4, HL[1] + 8), (HL[0] + 4, HL[1] + 8), (HL[0], HL[1] + 13)]), hexc('#8a6a3a'))

# пол – доски в перспективе
floor = c.rect(0, FLOOR, W, H)
c.paint(floor, hexc('#5a3a28'))
for k in range(-20, 30):
    xb = 240 + k * 28
    c.paint(c.line([(240 + (xb - 240) * 0.25, FLOOR), (xb, H)]) & floor, hexc('#3a2418'))
c.paint(floor & (blocky(H, W, 2, 3) > 0.7), hexc('#6a4632'), 0.5)
# ковёр под столом
rug = c.poly([(70, 214), (410, 214), (460, H), (20, H)])
c.paint(rug, hexc('#7a2a2a'))
for k, col in enumerate(['#c9a052', '#2a3a4a', '#c9a052']):
    inner = c.poly([(80 + k * 6, 217 + k * 3), (400 - k * 6, 217 + k * 3), (448 - k * 6, H), (32 + k * 6, H)])
    c.paint(edge(inner, 0, -1) | edge(inner, -1, 0) | edge(inner, 1, 0), hexc(col))
for k in range(90, 400, 12):
    c.paint(c.poly([(k, 230), (k + 4, 226), (k + 8, 230), (k + 4, 234)]), hexc('#d8a050'), 0.7)

# корзина со свитками слева на полу, тубусы справа
bk = c.poly([(10, H), (14, 226), (50, 226), (54, H)])
c.paint(bk, hexc('#8a6238'))
for yy in range(228, H, 3):
    c.paint(c.rect(12, yy, 54, yy + 1) & bk, hexc('#5a3a1e'))
for k, (sx, ang) in enumerate([(18, -0.4), (26, -0.15), (34, 0.1), (42, 0.35), (30, -0.3)]):
    ln = c.line([(sx, 228), (sx + math.sin(ang) * 24, 228 - math.cos(ang) * 24)], 3)
    c.paint(ln, hexc(['#e2d0a4', '#d8c090', '#e8d8b0'][k % 3]))
    c.paint(c.ellipse(sx + math.sin(ang) * 24, 228 - math.cos(ang) * 24, 1.6, 1.6), hexc('#a8885a'))
    c.paint(c.rect(sx + math.sin(ang) * 12 - 1, 228 - math.cos(ang) * 12, sx + math.sin(ang) * 12 + 2, 229 - math.cos(ang) * 12), hexc('#b84a3a'))
for k in range(3):
    tb = c.rect(430 + k * 9, 206 - k * 2, 437 + k * 9, H)
    c.paint(tb, hexc(['#6a3a2a', '#3a4a5a', '#5a4a2a'][k]))
    c.paint(c.ellipse(433.5 + k * 9, 206 - k * 2, 3.5, 1.5), hexc('#c9a050'))
    c.paint(edge(tb, -1, 0), hexc('#9a7a5a'))
# ---------- Картограф (по пояс, за столом) ----------
PX, PY = 206, 98   # центр головы
skin = hexc('#c98c66'); skin_d = hexc('#8a5a44'); coat = hexc('#3e5a3c'); coat_d = hexc('#243424')
# плечи и корпус
torso = c.poly([(PX - 24, 152), (PX - 22, 128), (PX - 12, 118), (PX + 12, 118), (PX + 22, 128), (PX + 25, 152)])
c.paint(torso, coat)
c.paint(torso & (c.xx < PX - 8), coat_d, 0.5)
for (a, b) in [((PX - 14, 132), (PX - 8, 152)), ((PX + 12, 134), (PX + 9, 152)), ((PX - 18, 130), (PX - 17, 150))]:
    c.paint(c.line([a, b]) & torso, coat_d, 0.7)
c.paint(c.ellipse(PX, 120, 10, 4) & torso, coat_d, 0.6)
# сумка через плечо
c.paint(c.line([(PX - 14, 120), (PX + 18, 152)], 2) & torso, hexc('#6a3a22'))
# воротник-стойка и вышивка
col_ = c.poly([(PX - 7, 116), (PX + 7, 116), (PX + 5, 124), (PX, 128), (PX - 5, 124)])
c.paint(col_, hexc('#c9a052'))
c.paint(c.line([(PX, 128), (PX, 152)]), hexc('#c9a052'))
for yy in range(131, 152, 4):
    c.paint(c.rect(PX - 2, yy, PX + 3, yy + 1), hexc('#c9a052'))
# руки на столе
for sgn in (-1, 1):
    arm = c.poly([(PX + sgn * 20, 126), (PX + sgn * 25, 132), (PX + sgn * 30, 160), (PX + sgn * 18, 164), (PX + sgn * 14, 150)])
    c.paint(arm, coat * (0.85 if sgn < 0 else 1.0))
    cuff = c.poly([(PX + sgn * 30, 156), (PX + sgn * 18, 160), (PX + sgn * 18, 164), (PX + sgn * 30, 160)])
    c.paint(cuff, hexc('#c9a052'))
# шея и голова
c.paint(c.rect(PX - 4, 104, PX + 4, 118), skin_d)
c.paint(c.rect(PX - 4, 108, PX + 4, 111), skin_d * 0.7)
head = c.ellipse(PX, PY, 9, 11)
c.paint(head, skin)
c.paint(head & (c.xx < PX - 4), skin_d, 0.6)
c.paint(head & (c.yy > PY + 6) & ~c.ellipse(PX, PY + 2, 7, 8), skin_d, 0.5)
# лётный шлем: красная кожа, очки-гогглы на лбу, уши
helm = (c.ellipse(PX, PY - 3, 10.5, 10) & (c.yy < PY - 2)) | c.rect(PX - 11, PY - 4, PX - 7, PY + 8) | c.rect(PX + 7, PY - 4, PX + 11, PY + 8)
c.paint(helm, hexc('#8a2e2a'))
c.paint(helm & (c.xx < PX - 3), hexc('#5a1e1e'), 0.6)
c.paint(c.line([(PX - 8, PY - 10), (PX - 2, PY - 13), (PX + 6, PY - 11)]), hexc('#b8483a'))
gog = c.ellipse(PX - 4, PY - 6, 3.2, 2.4) | c.ellipse(PX + 4, PY - 6, 3.2, 2.4) | c.rect(PX - 10, PY - 7, PX + 10, PY - 5)
c.paint(gog, hexc('#6a4a2a'))
c.paint(c.ellipse(PX - 4, PY - 6, 2, 1.5) | c.ellipse(PX + 4, PY - 6, 2, 1.5), hexc('#9ad0d0'))
c.paint(c.rect(PX - 5, PY - 7, PX - 4, PY - 6) | c.rect(PX + 3, PY - 7, PX + 4, PY - 6), hexc('#ffffff'))
# лицо: глаза вниз, на карту
for ex in (PX - 4, PX + 4):
    c.paint(c.rect(ex - 2, PY - 1, ex + 2, PY), hexc('#3a221a'))
    c.paint(c.rect(ex - 2, PY - 2, ex + 2, PY - 1), skin_d, 0.6)
c.paint(c.rect(PX, PY, PX + 1, PY + 4), skin_d, 0.7)
c.paint(c.rect(PX - 1, PY + 4, PX + 2, PY + 5), skin_d)
c.paint(c.rect(PX - 2, PY + 7, PX + 3, PY + 8), hexc('#8a4a3a'))
c.paint(c.ellipse(PX - 5, PY + 3, 1.5, 1), hexc('#d08068'), 0.5)
c.paint(c.ellipse(PX + 5, PY + 3, 1.5, 1), hexc('#d08068'), 0.5)
# пряди волос из-под шлема
c.paint(c.line([(PX - 7, PY - 2), (PX - 8, PY + 6)]) | c.line([(PX + 7, PY - 2), (PX + 8, PY + 5)]), hexc('#2a1a14'))
# ремешок шлема
c.paint(c.line([(PX - 9, PY + 7), (PX - 3, PY + 11), (PX + 3, PY + 11), (PX + 9, PY + 7)]), hexc('#5a1e1e'))

# ---------- стол ----------
T0, T1 = 52, 418
top = c.poly([(T0 + 26, 156), (T1 - 26, 156), (T1, 188), (T0, 188)])
c.paint(top, hexc('#7a4e32'))
for k in range(5):
    c.paint(c.line([(T0 + 26 - k * 2, 160 + k * 6), (T1 - 26 + k * 2, 160 + k * 6)]) & top, hexc('#6a4028'), 0.7)
c.paint(top & (blocky(H, W, 3, 9) > 0.8), hexc('#8a5a3a'), 0.6)
front = c.rect(T0, 188, T1, 214)
c.paint(front, hexc('#4a2e1e'))
c.paint(c.rect(T0, 188, T1, 190), hexc('#9a6a44'))
for dx in (T0 + 10, T1 - 90):
    d_ = c.rect(dx, 194, dx + 80, 208)
    c.paint(edge(d_, 0, -1) | edge(d_, -1, 0), hexc('#6a4430')); c.paint(edge(d_, 0, 1) | edge(d_, 1, 0), hexc('#2a1a10'))
    c.paint(c.rect(dx + 36, 199, dx + 44, 202), hexc('#c8a05a'))
c.paint(c.rect(T0 + 2, 214, T0 + 10, H), hexc('#3a2418')); c.paint(c.rect(T1 - 10, 214, T1 - 2, H), hexc('#3a2418'))
# выдвинутый дежурный ящик справа
dr = c.poly([(300, 190), (380, 190), (392, 206), (290, 206)])
c.paint(dr, hexc('#6a4430'))
c.paint(c.rect(290, 206, 392, 216), hexc('#5a3824'))
c.paint(c.rect(337, 209, 345, 212), hexc('#c8a05a'))
c.paint(c.poly([(304, 192), (376, 192), (384, 203), (296, 203)]), hexc('#2a1a10'))
c.paint(c.poly([(312, 193), (360, 193), (366, 201), (306, 201)]), hexc('#d8c49a'))
c.paint(c.line([(316, 199), (330, 195), (352, 198)]), hexc('#8a2a2a'))

# дежурная карта на столе
MAP = c.poly([(140, 160), (290, 160), (300, 184), (128, 184)])
mcol = hexc('#e2d0a4')
c.paint(MAP, mcol + (noise(H, W, 6, 4)[..., None] - 0.5) * 30)
c.paint(edge(MAP, 0, 1), hexc('#a8885a'))
# линии и кольца на карте
for (cx_, cy_, rx, ry) in [(214, 172, 40, 9), (214, 172, 26, 6), (214, 172, 12, 3)]:
    rg = c.ellipse(cx_, cy_, rx, ry) & ~c.ellipse(cx_, cy_, rx - 1, ry - 0.7)
    c.paint(rg & MAP, hexc('#7a6a5a'))
for a in np.linspace(0, math.pi * 2, 13)[:-1]:
    c.paint(c.line([(214, 172), (214 + math.cos(a) * 44, 172 + math.sin(a) * 10)]) & MAP, hexc('#a8987a'), 0.7)
c.paint(c.line([(178, 176), (196, 170), (224, 168), (262, 164), (282, 168)]) & MAP, hexc('#b8342a'))  # карандашная линия
c.paint(c.ellipse(178, 176, 1.5, 1.5), hexc('#b8342a'))
for (hx, hy, sgn) in [(PX - 22, 164, -1), (PX + 22, 164, 1)]:
    cuff = c.poly([(hx - 7, hy - 4), (hx + 7, hy - 4), (hx + 6, hy + 1), (hx - 6, hy + 1)])
    c.paint(cuff, coat * (0.8 if sgn < 0 else 1.0))
    c.paint(c.rect(hx - 6, hy - 1, hx + 6, hy + 1), hexc('#c9a052'))
for (hx, hy) in [(PX - 22, 166), (PX + 22, 166)]:
    hd = c.ellipse(hx, hy, 4.5, 2.6) | c.rect(hx - 4, hy - 1, hx + 4, hy + 2)
    c.paint(hd, skin * 0.8); c.paint(edge(hd, 0, 1) | edge(hd, -1, 0) | edge(hd, 1, 0), hexc('#5a3020'))
    for f in range(-3, 4, 2):
        c.paint(c.rect(hx + f, hy + 1, hx + f + 1, hy + 3), skin_d, 0.7)
c.paint(c.line([(PX + 20, 166), (PX + 32, 160)]), hexc('#5a3a2a'))  # карандаш
for k in range(8):
    x = 150 + k * 18 + R.integers(-3, 3)
    c.paint(c.rect(x, 163 + R.integers(0, 3), x + 4, 164 + R.integers(0, 3)) & MAP, hexc('#5a4a3a'), 0.7)
# предметы на столе: лупа, чернильница, чайник с пиалами, стопка книг, свеча-лампа
lp = c.ellipse(262, 176, 6, 3.2) & ~c.ellipse(262, 176, 4.5, 2.2)
c.paint(lp, hexc('#c9a050'))
c.paint(c.ellipse(262, 176, 4.5, 2.2), hexc('#f2e6c0'), 0.6)
c.paint(c.line([(267, 179), (278, 184)], 2), hexc('#5a3420'))
ink = c.rect(110, 168, 118, 176) | c.ellipse(114, 168, 4, 1.5)
c.paint(ink, hexc('#2a2a3a')); c.paint(c.line([(116, 168), (124, 154)]), hexc('#e8e0d0'))
# чайник
tp = c.ellipse(356, 170, 9, 7) | c.poly([(364, 168), (372, 160), (373, 162), (366, 172)])
c.paint(tp, hexc('#2e5a6a'))
c.paint(c.ellipse(356, 163, 4, 1.5) | c.rect(355, 160, 357, 163), hexc('#c9a050'))
for k in range(-6, 7, 3):
    c.paint(c.rect(356 + k, 170, 357 + k, 171), hexc('#e8d0a0'))
c.paint(c.ellipse(346, 170, 9, 7) & ~c.ellipse(356, 170, 9, 7) & ~c.ellipse(343, 170, 6, 5.5), hexc('#2e5a6a'))
for (pxx, pyy) in [(384, 178), (330, 180)]:
    pi_ = c.ellipse(pxx, pyy, 4, 2.5) & (c.yy >= pyy - 1)
    c.paint(pi_, hexc('#e8e0d8')); c.paint(c.ellipse(pxx, pyy - 1, 3.5, 1), hexc('#8a4a1a'))
    c.paint(c.rect(pxx - 3, pyy, pxx + 4, pyy + 1), hexc('#2e5a6a'))
# стопка книг слева
for k, col in enumerate(['#3a4a6a', '#7a2e2a', '#5a5a2a', '#2e4a3a']):
    b = c.rect(70 + k * 2, 176 - k * 5, 104 - k, 181 - k * 5)
    c.paint(b, hexc(col)); c.paint(c.rect(104 - k - 3, 177 - k * 5, 104 - k, 180 - k * 5), hexc('#e0d0a8'))
    c.paint(edge(b, 0, -1), hexc(col) * 1.4)
# настольная лампа слева от Картографа
TL = (148, 140)
c.paint(c.rect(TL[0] - 5, 164, TL[0] + 5, 167), hexc('#8a6a3a'))
c.paint(c.rect(TL[0] - 1, TL[1] + 6, TL[0] + 1, 164), hexc('#b8904a'))
shade = c.poly([(TL[0] - 9, TL[1] + 8), (TL[0] + 9, TL[1] + 8), (TL[0] + 5, TL[1] - 4), (TL[0] - 5, TL[1] - 4)])
c.paint(shade, hexc('#ffcf6a')); emit |= shade
c.paint(c.rect(TL[0] - 9, TL[1] + 7, TL[0] + 9, TL[1] + 8), hexc('#b8742a'))

# ---------- свет ----------
amb = np.array([0.32, 0.36, 0.52])  # холодный сумеречный
light[:] = amb
for (lx, ly, rad, col, k) in [(TL[0], TL[1] + 6, 150, (1.25, 0.95, 0.62), 1.0), (HL[0], HL[1], 190, (1.0, 0.75, 0.48), 0.8), (300, 120, 160, (0.42, 0.42, 0.62), 0.6)]:
    d = np.hypot(c.xx - lx, (c.yy - ly) * 1.15)
    f = np.clip(1 - d / rad, 0, 1) ** 1.6 * k
    light += np.array(col)[None, None] * f[..., None]
# окно бросает холодный свет на пол
wp = c.poly([(WX0, FLOOR), (WX1, FLOOR), (WX1 + 60, H), (WX0 + 10, H)])
light[wp] += np.array([0.12, 0.14, 0.24])
# тень от стола на пол
light[c.rect(T0 + 10, 214, T1 - 10, 232)] *= 0.6
light[c.rect(0, 214, W, H)] += np.array([0.16, 0.1, 0.06])
# контровой холодный свет на Картографе от окна
fig = torso | head | helm
rimw = fig & ~shift(fig, -1, 0) & (c.xx > PX)
lit = c.c * light
lit[emit] = c.c[emit]
lit[rimw] = mix(lit[rimw], hexc('#a8b8e0'), 0.55)
# тёплая кромка от лампы слева
riml = fig & ~shift(fig, 1, 0) & (c.xx < PX)
lit[riml] = mix(lit[riml], hexc('#ffc070'), 0.6)
# пылинки в луче
for k in range(40):
    x = R.integers(140, 260); y = R.integers(40, 150)
    if R.random() < 0.6:
        lit[y, x] = mix(lit[y, x], hexc('#ffe0a0'), 0.5)
c.c = lit

np.save('/tmp/s2.npy', c.c)
q, pal = quantize(c.c, ncol=64, dither=6, extra=['#3e5a3c', '#8a2e2a', '#c9a052', '#9ad0d0', '#2e5a6a', '#d8bf94', '#c0a47e', '#a88c6c', '#8e7660', '#e8d2a8'])
big = Image.fromarray(upscale(q))
big = scanlines(big, 0.05)
frame(big, 'Портовый архив')
hud_extra(big)
big.save('/home/claude/concept/out/02-portovy-arhiv.png')
Image.fromarray(q.astype(np.uint8)).save('/home/claude/concept/out/02-native.png')
print('ok')
