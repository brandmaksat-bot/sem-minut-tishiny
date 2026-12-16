"""Сцена 1: Седьмой причал на закате. Панорама."""
import math
import numpy as np
from PIL import Image
from px import *
from lib_city import *

cv = Canvas(); c = cv
R = rng(7)
HZ = 170          # горизонт
SUN = (336, 160)
VP = (336, HZ)

# ---------- 1. небо ----------
sky = c.vgrad([(0, '#1f1a33'), (30, '#352447'), (70, '#6b3552'), (105, '#b4524a'), (135, '#e07f3e'), (158, '#f4b257'), (HZ, '#fbdc8e')])
n = noise(H, W, 30, 1, 3)
sky += (n[..., None] - 0.5) * 14
d = np.hypot((c.xx - SUN[0]) * 0.8, c.yy - SUN[1])
sky += (np.array([255, 214, 140]) - sky) * (np.clip(1 - d / 150, 0, 1) ** 2.2 * 0.75)[..., None]
c.c[:] = sky

# планета-гигант
PC = (150, 62); PR = 58
pm = c.ellipse(PC[0], PC[1], PR, PR)
px_, py_ = (c.xx - PC[0]) / PR, (c.yy - PC[1]) / PR
band = np.sin((py_ * 0.95 + px_ * 0.28) * 17 + noise(H, W, 14, 3) * 2.4)
pcol = mix(hexc('#c79a7e'), hexc('#8f6a7a'), ((band + 1) / 2)[..., None])
lit = np.clip((px_ * 0.55 + py_ * 0.75) * 1.2 + 0.25, 0, 1)
pcol = mix(pcol * 0.45, pcol * 1.08, lit[..., None])
fog = np.clip(0.2 + (c.yy / HZ) * 0.6, 0, 1)
c.paint(pm, mix(pcol, sky, fog[..., None] * 0.55))
rimp = pm & ~c.ellipse(PC[0] - 3, PC[1] - 4, PR, PR)
c.paint(rimp, hexc('#ffc98c'), 0.65)

# кольцо орбиты с огнями
ring_pts = []
for t in np.linspace(-0.15, 1.15, 400):
    x = -40 + t * 600
    y = 150 - 118 * math.sin(math.pi * min(max(t, 0), 1)) ** 0.8 + (t - 0.5) * 18
    ring_pts.append((x, y))
ring = c.line(ring_pts, 4)
ring_in = c.line([(x, y + 2) for x, y in ring_pts], 1)
c.paint(ring & ~pm, mix(hexc('#3d2a48'), sky, 0.62))
c.paint(ring & pm, mix(hexc('#3d2a48'), sky, 0.3))
c.paint(ring_in & ring, mix(hexc('#ffcf8a'), sky, 0.3), 0.7)
for i in range(0, 400, 3):
    if R.random() < 0.35:
        x, y = ring_pts[i]
        if 0 <= int(y) - 2 < H and 0 <= int(x) < W:
            c.c[int(y) - 2, int(x)] = mix(hexc('#ffe2a0'), sky[int(y) - 2, int(x)], 0.25)
# опоры-тросы кольца к горизонту
for xa in (30, 222, 438):
    ya = [p for p in ring_pts if abs(p[0] - xa) < 1.6][0][1]
    c.paint(c.line([(xa, ya + 2), (xa + 4, HZ)], 1), mix(hexc('#4a2e44'), sky, 0.55), 0.8)

# облака: вытянутые пряди
cl = noise(H, W // 5, 9, 11, 4)
cl = np.asarray(Image.fromarray((cl * 255).astype(np.uint8)).resize((W, H), Image.BILINEAR)) / 255
cl = cl + noise(H, W, 5, 12) * 0.18
dens = np.interp(c.yy, [40, 70, 110, 140, 162, 170], [0.86, 0.66, 0.7, 0.64, 0.72, 1.0])
cmask = cl > dens
cmask &= ~(np.hypot(c.xx - SUN[0], (c.yy - SUN[1]) * 3) < 22)
core = cl > dens + 0.05
cc = c.vgrad([(40, '#4e2a4c'), (100, '#7e3a4c'), (140, '#b9533f'), (165, '#e08446')])
c.paint(cmask, mix(cc, sky, 0.25))
c.paint(core, mix(cc, hexc('#2a1d3c'), 0.18))
glowx = np.clip(1 - np.abs(c.xx - SUN[0]) / 230, 0, 1)
under = cmask & ~shift(cmask, 0, -2)
under2 = core & ~shift(core, 0, -1)
c.paint(under, mix(hexc('#e9844a'), hexc('#ffd690'), glowx[..., None]))
c.paint(under2, mix(hexc('#c9653f'), hexc('#ffb86a'), glowx[..., None]), 0.8)
c.paint(cmask & ~shift(cmask, 0, 1) & (c.yy < 120), mix(cc, hexc('#2a1d3c'), 0.4))
c.paint(cmask & ~shift(cmask, 2, 0), hexc('#ffd08a'), 0.35 * glowx[cmask & ~shift(cmask, 2, 0)])

# солнце
c.paint(c.ellipse(*SUN, 10, 10), hexc('#fff3c8'))
c.paint(c.ellipse(*SUN, 13, 13) & ~c.ellipse(*SUN, 10, 10), hexc('#ffe39a'), 0.6)

# птицы
for (bx, by) in [(196, 96), (204, 92), (212, 99), (262, 78), (150, 118)]:
    c.paint(c.line([(bx - 2, by - 1), (bx, by), (bx + 2, by - 1)]), hexc('#2b1c2a'))

# ---------- 2. дальний город на том берегу ----------
far, fwin = skyline(c, 140, 480, HZ, 21, 3, 9, landmarks=[('spire', 248, 0.6), ('mosque', 420, 0.55)])
c.paint(far, mix(hexc('#a1505a'), sky, 0.45))
for (wx, wy) in fwin:
    if R.random() < 0.5:
        c.c[wy, wx] = mix(hexc('#ffd98e'), c.c[wy, wx], 0.35)

# средний город – мыс слева: стены, мечеть, ярусная башня
mid, mwin = skyline(c, 0, 230, HZ + 2, 31, 6, 18, landmarks=[('wall', 54, 1.0), ('mosque', 150, 1.15), ('tower', 104, 1.0), ('spire', 26, 1.1)])
mcol = c.vgrad([(110, '#47283f'), (HZ, '#5a3145')])
c.paint(mid, mcol)
c.paint(edge(mid, 1, 0, 1), hexc('#e08a4e'), 0.9)
c.paint(edge(mid, 0, -1, 1) & (c.xx > 60), hexc('#c9714a'), 0.7)
for (wx, wy) in mwin:
    c.c[wy, wx] = hexc('#ffc768')
    if R.random() < 0.3 and wx + 1 < W:
        c.c[wy, wx + 1] = hexc('#e3963f')

# ---------- 3. вода ----------
water = c.yy >= HZ + 2
wcol = c.vgrad([(HZ, '#f2b664'), (HZ + 10, '#c76a48'), (HZ + 35, '#6c3a4a'), (HZ + 70, '#33263d'), (H, '#1c1828')])
c.paint(water, wcol)
# отражение города: дрожащие полосы
refl = np.zeros_like(water)
for y in range(HZ + 2, HZ + 22):
    sy = 2 * (HZ + 2) - y
    off = int(R.integers(-1, 2))
    row = mid[sy] if 0 <= sy < H else np.zeros(W, bool)
    refl[y] = np.roll(row, off) & (R.random(W) < 0.85 - (y - HZ) * 0.03)
c.paint(refl, hexc('#4a2a40'), 0.7)
# солнечная дорожка: короткие штрихи
for k in range(170):
    y = HZ + 2 + int(R.random() ** 1.6 * 95)
    spread = 6 + (y - HZ) * 0.55
    x = SUN[0] + R.normal(0, spread * 0.5)
    ln = int(2 + R.integers(1, 4 + (y - HZ) // 8))
    a = max(0.2, 1 - (y - HZ) / 110)
    c.paint(c.rect(x, y, x + ln, y + 1), mix(hexc('#ffe7a6'), hexc('#f08a4a'), (y - HZ) / 100), a)
# рябь
for k in range(500):
    y = HZ + 6 + int(R.random() ** 0.8 * (H - HZ - 6))
    x = R.integers(0, W)
    ln = int(2 + (y - HZ) / 14 * R.random())
    c.paint(c.rect(x, y, x + ln, y + 1) & water, wcol[min(y, H - 1), 0] * 0.8, 0.6)

# отражения: арка (тёмный столб), фонари (вертикальные мазки)
for y in range(HZ + 3, H):
    t = (y - HZ) / (H - HZ)
    if R.random() < 0.8:
        c.paint(c.rect(150 + R.integers(-2, 3), y, 172 + R.integers(-2, 3), y + 1) & water, hexc('#2a1d2c'), 0.35)
for y in range(HZ + 2, H, 2):
    c.paint(c.rect(0, y, W, y + 1) & water & (blocky(H, W, 3, y) > 0.82), hexc('#f2a25e'), 0.35 * max(0, 1 - (y - HZ) / 80))
# дальние катера с парусами
skiff(c, 196, HZ + 5, 16, '#3a2430', '#f0a25a', sail='#e9c48a', seed=1, mast=0.9)
skiff(c, 244, HZ + 4, 9, '#3a2430', '#f0a25a', sail='#d9a777', seed=2)
skiff(c, 92, HZ + 7, 12, '#3a2430', '#f0a25a', sail='#cf9a72', seed=3)

# ---------- 4. причал ----------
DECK = HZ + 28  # дальний край причала
deck = c.poly([(140, H), (300, DECK), (W, DECK), (W, H)])
dcol = c.vgrad([(DECK, '#8a5a44'), (DECK + 20, '#6a4237'), (H, '#3a2a2c')])
# свет солнца на мокром камне: ближе к оси солнца ярче
sheen = np.clip(1 - np.abs(c.xx - (SUN[0] - (c.yy - DECK) * 0.5)) / 70, 0, 1) * np.clip(1 - (c.yy - DECK) / 90, 0.2, 1)
dcol = mix(dcol, hexc('#e9a15c'), (sheen * 0.55)[..., None])
dcol += (blocky(H, W, 2, 41)[..., None] - 0.5) * 10
c.paint(deck, dcol)
# швы плит: к точке схода + поперечные
for k in range(-14, 24):
    xb = 140 + k * 26
    ln = c.line([(VP[0] + (xb - VP[0]) * ((DECK - VP[1]) / (H - VP[1])), DECK), (xb, H)]) & deck
    c.paint(ln, hexc('#2e2026'), 0.55)
yj = DECK + 2; step = 2.0
while yj < H:
    c.paint(c.rect(0, yj, W, yj + 1) & deck, hexc('#2e2026'), 0.45)
    step *= 1.28; yj += step
# лужи с отражением неба
for (px0, py0, rx, ry) in [(262, 244, 20, 3), (336, 226, 14, 2), (420, 256, 26, 4), (300, 210, 9, 1.5)]:
    pm2 = (c.ellipse(px0, py0, rx, ry) | c.ellipse(px0 + rx * 0.5, py0 + ry * 0.6, rx * 0.6, ry * 0.9) | c.ellipse(px0 - rx * 0.6, py0 - ry * 0.3, rx * 0.4, ry * 0.8)) & deck
    c.paint(pm2, mix(hexc('#f7c27a'), hexc('#c66a46'), np.clip((c.xx - px0) / rx * 0.5 + 0.5, 0, 1)[..., None]))
    c.paint(edge(pm2, 0, 1), hexc('#2e2026'), 0.6)
# лицевая стенка причала к воде
face = c.poly([(140, H), (300, DECK), (300, DECK + 4), (146, H + 12)])
c.paint(face, hexc('#2a1e27'))
c.paint(edge(deck, -1, 0, 1) & deck, hexc('#f2a25e'))

# ---------- 5. седьмая арка ----------
AX0, AX1, ATOP = 300, 374, 70
arch_out = c.rect(AX0, ATOP + 26, AX1, DECK + 1)
arch_open = c.poly([(AX0 + 13, DECK + 1), (AX0 + 13, ATOP + 62), (AX0 + 18, ATOP + 46), (AX0 + 26, ATOP + 37), (AX0 + 37, ATOP + 32), (AX1 - 26, ATOP + 37), (AX1 - 18, ATOP + 46), (AX1 - 13, ATOP + 62), (AX1 - 13, DECK + 1)])
crown = c.poly([(AX0 - 3, ATOP + 26), (AX1 + 3, ATOP + 26), (AX1 + 1, ATOP + 20), (AX0 - 1, ATOP + 20)])
dome = c.ellipse((AX0 + AX1) / 2, ATOP + 20, 13, 14) & (c.yy <= ATOP + 20)
lamp_house = c.rect((AX0 + AX1) / 2 - 5, ATOP - 4, (AX0 + AX1) / 2 + 5, ATOP + 7)
finial = c.line([((AX0 + AX1) / 2, ATOP - 4), ((AX0 + AX1) / 2, ATOP - 14)])
arch = (arch_out | crown | dome | lamp_house | finial) & ~arch_open
acol = c.vgrad([(ATOP, '#3a2532'), (DECK, '#2a1c26')])
c.paint(arch, acol)
# резьба: пояс орнамента, ниши, кирпич
for yy in range(ATOP + 28, DECK, 4):
    c.paint(c.rect(AX0, yy, AX1, yy + 1) & arch & (blocky(H, W, 3, yy)[...] > 0.35), hexc('#46303b'), 0.8)
orn = c.rect(AX0 + 2, ATOP + 28, AX1 - 2, ATOP + 31) & arch
c.paint(orn, hexc('#6a4044'))
for k in range(AX0 + 3, AX1 - 2, 3):
    c.paint(c.rect(k, ATOP + 29, k + 1, ATOP + 30), hexc('#c07848'))
for nx in (AX0 + 4, AX1 - 9):
    nm = c.poly([(nx, DECK - 6), (nx, ATOP + 52), (nx + 2.5, ATOP + 47), (nx + 5, ATOP + 52), (nx + 5, DECK - 6)])
    c.paint(nm, hexc('#20151d'))
    c.paint(edge(nm, 0, 1), hexc('#6a4044'))
# контур арки по проёму: горячая кромка света
c.paint(edge(arch, 1, 0) & ~shift(arch_open, 1, 0) | (arch & shift(arch_open, -1, 0)), hexc('#f7b062'))
c.paint(arch & shift(arch_open, 1, 0), hexc('#f7b062'))
c.paint(arch & shift(arch_open, 0, -1) & (c.yy < ATOP + 64), hexc('#ffd389'))
c.paint(edge(arch, 0, -1), hexc('#e0874d'))
c.paint(edge(arch, -1, 0), hexc('#b8603f'), 0.7)
# табличка с номером и буквой
plq = c.rect((AX0 + AX1) / 2 - 7, ATOP + 23, (AX0 + AX1) / 2 + 7, ATOP + 28)
lantern(c, (AX0 + AX1) / 2, ATOP + 1, 3.2, '#ffe9a8', halo=True)
c.paint(dome & ~shift(dome, -1, 1), hexc('#d98a50'))

# ---------- 6. портовая контора справа ----------
BX = 392
bld = c.rect(BX, 54, W, DECK + 2) | c.poly([(BX - 6, 54), (W, 42), (W, 54)])
c.paint(bld, c.vgrad([(40, '#2d2432'), (DECK, '#231c28')]))
# брёвна / доски
for yy in range(56, DECK, 3):
    c.paint(c.rect(BX, yy, W, yy + 1) & bld, hexc('#1a1520'), 0.55)
c.paint(edge(bld, -1, 0, 1), hexc('#e48c50'))
c.paint(edge(bld, 0, -1, 1), hexc('#c86e44'))
# свес крыши с резьбой
eave = c.poly([(BX - 10, 54), (W, 40), (W, 45), (BX - 8, 58)])
c.paint(eave, hexc('#3b2a2c'))
for k in range(BX - 8, W, 4):
    tooth = c.poly([(k, 58 - (k - BX) * 0.09), (k + 2, 61 - (k - BX) * 0.09), (k + 4, 58 - (k - BX) * 0.09)])
    c.paint(tooth, hexc('#5a3a34'))
c.paint(edge(eave, 0, 1), hexc('#d47e48'))


def window(x, y, w, h, lit=True, seed=0):
    r = rng(seed)
    fr = c.rect(x - 3, y - 4, x + w + 3, y + h + 2)
    top = c.poly([(x - 4, y - 4), (x + w / 2, y - 10), (x + w + 4, y - 4)])
    c.paint(top | fr, hexc('#3f6b74'))  # резной наличник, крашеный
    c.paint(edge(top | fr, 0, -1), hexc('#7fb0aa'))
    for k in range(int(x - 2), int(x + w + 3), 2):
        c.paint(c.rect(k, y - 3, k + 1, y - 2), hexc('#d9e2c8'))
    c.paint(c.rect(x - 1, y + h + 2, x + w + 1, y + h + 4), hexc('#d9e2c8'))
    gl = c.rect(x, y, x + w, y + h)
    gcol = mix(hexc('#ffd27a'), hexc('#d9813e'), ((c.yy - y) / h)[..., None]) if lit else hexc('#2a3142')
    c.paint(gl, gcol)
    c.paint(c.rect(x + w / 2, y, x + w / 2 + 1, y + h) | c.rect(x, y + h / 2, x + w, y + h / 2 + 1), hexc('#3b2a26'))
    if lit:  # силуэт предмета в окне
        if r.random() < 0.6:
            c.paint(c.ellipse(x + w * 0.3, y + h - 2, 2, 2.5), hexc('#8a4a30'))
            c.paint(c.rect(x + w * 0.3 - 1, y + h - 6, x + w * 0.3, y + h - 3), hexc('#2f6a3a'))


window(404, 72, 12, 16, True, 1)
window(438, 72, 12, 16, True, 2)
window(466, 72, 12, 16, False, 3)
window(404, 132, 12, 18, True, 4)
window(438, 132, 12, 18, False, 5)
# балкон с балясинами и горшками
bal = c.rect(BX - 4, 106, W, 109)
c.paint(bal, hexc('#4a3130'))
c.paint(edge(bal, 0, -1), hexc('#e08a4e'))
for k in range(BX - 3, W, 3):
    c.paint(c.rect(k, 109, k + 1, 118), hexc('#3a2628'))
c.paint(c.rect(BX - 4, 118, W, 120), hexc('#4a3130'))
for (gx, gc) in [(400, '#3f6a3a'), (414, '#56733c'), (452, '#3f6a3a')]:
    c.paint(c.poly([(gx - 3, 106), (gx + 3, 106), (gx + 2, 101), (gx - 2, 101)]), hexc('#9a5436'))
    for j in range(6):
        a = -math.pi / 2 + (j - 2.5) * 0.45
        c.paint(c.line([(gx, 101), (gx + math.cos(a) * 6, 101 + math.sin(a) * 7)]), hexc(gc))
    c.paint(c.rect(gx - 1, 94, gx + 1, 96), hexc('#d65a4a'))
# вывеска
sign = c.rect(BX + 6, 160, BX + 44, 170)
c.paint(sign, hexc('#5a2e2a'))
c.paint(edge(sign, 0, -1) | edge(sign, -1, 0), hexc('#d99a52'))
for k in range(BX + 9, BX + 42, 2):
    if R.random() < 0.7:
        c.paint(c.rect(k, 164, k + 1, 166 + int(R.integers(0, 2))), hexc('#e9c27a'))
# дверь со светом
door = c.poly([(452, DECK + 2), (452, 176), (459, 168), (466, 176), (466, DECK + 2)])
c.paint(door, c.vgrad([(168, '#ffcf7a'), (DECK, '#e48a40')]))
c.paint(c.rect(458, 176, 460, DECK + 2), hexc('#8a4a2a'))
# свет из двери на пол
spill = c.poly([(452, DECK + 2), (466, DECK + 2), (480, DECK + 22), (440, DECK + 22)]) & deck
c.paint(spill, hexc('#f2a050'), 0.35)
# водосточная труба и провода на фасаде
c.paint(c.rect(BX + 2, 60, BX + 4, DECK + 1), hexc('#4b3c3c'))
c.paint(c.rect(BX + 2, 60, BX + 3, DECK + 1), hexc('#a8603e'), 0.8)

# ---------- 7. фонари вдоль кромки ----------
lamps = []
for t in (0.18, 0.5, 0.78):
    lx = 300 + (140 - 300) * t + 6
    ly = DECK + (H - DECK) * t
    sc = 0.45 + t * 1.2
    ph = 34 * sc
    pole = c.rect(lx, ly - ph, lx + max(1, sc), ly)
    c.paint(pole, hexc('#24181f'))
    c.paint(c.rect(lx, ly - ph, lx + 1, ly), hexc('#c2734a'), 0.6)
    arm = c.line([(lx, ly - ph), (lx + 6 * sc, ly - ph - 2 * sc)])
    c.paint(arm, hexc('#24181f'))
    lantern(c, lx + 6 * sc, ly - ph + 2 * sc, 2.0 * sc, '#ffe19a')
    lamps.append((lx + 6 * sc, ly - ph))
    pool = c.ellipse(lx + 4 * sc, ly, 16 * sc, 3 * sc) & deck
    c.paint(pool, hexc('#ffc77a'), 0.25)

# ---------- 8. провода через небо ----------
wires = [((BX - 4, 60), ((AX0 + AX1) / 2 + 6, ATOP + 8), 9), ((AX0 - 1, ATOP + 30), lamps[0], 6),
         (lamps[0], lamps[1], 8), (lamps[1], lamps[2], 10), ((W, 34), (BX - 8, 56), 3), ((AX0, ATOP + 24), (210, 118), 12), ((210, 118), (120, 132), 7)]
for a, b, sag in wires:
    wl = c.curve(a, b, sag, 80)
    c.paint(wl, hexc('#24181f'))
# флажки на проводе
for i, t in enumerate(np.linspace(0.08, 0.92, 9)):
    a, b, sag = wires[5]
    x = a[0] + (b[0] - a[0]) * t; y = a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t)
    fl = c.poly([(x - 1.5, y), (x + 1.5, y), (x, y + 4)])
    c.paint(fl, hexc(['#c9503e', '#e2b552', '#3f7a6a'][i % 3]))
    c.paint(edge(fl, -1, 0), hexc('#ffd28a'), 0.8)
# птицы на проводе
for t in (0.3, 0.38, 0.62):
    a, b, sag = wires[6]
    x = a[0] + (b[0] - a[0]) * t; y = a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t)
    c.paint(c.ellipse(x, y - 2, 1.6, 2) | c.rect(x - 0.5, y - 5, x + 1, y - 3), hexc('#1e1520'))

# ---------- 9. катера у причала ----------
sk = skiff(c, 126, 214, 62, '#3b2428', '#f09a52', sail='#d8c3a0', furled=True, seed=5, mast=0.95)
sk2 = skiff(c, 210, 196, 36, '#3b2428', '#f09a52', sail='#cfa676', furled=True, seed=6)
for (a, b) in [((186, 207), (214, 236)), ((236, 190), (262, 206))]:
    c.paint(c.curve(a, b, 3, 30), hexc('#c8a070'))
# груз на палубе большого катера
c.paint(c.rect(146, 198, 156, 205), hexc('#6a3e2c'))
c.paint(edge(c.rect(146, 198, 156, 205), 0, -1), hexc('#f0a060'))
c.paint(c.ellipse(166, 203, 4, 2.5), hexc('#4a3a3a'))

# ---------- 10. ящики, бочки, тележка ----------


def crate(x, y, w, h, col='#6a4232', seed=0):
    m = c.rect(x, y - h, x + w, y)
    top = c.poly([(x, y - h), (x + w, y - h), (x + w + h * 0.35, y - h - h * 0.3), (x + h * 0.35, y - h - h * 0.3)])
    side = c.poly([(x + w, y), (x + w, y - h), (x + w + h * 0.35, y - h - h * 0.3), (x + w + h * 0.35, y - h * 0.3)])
    c.paint(m, hexc(col))
    c.paint(top, hexc(col) * 1.45)
    c.paint(side, hexc(col) * 0.6)
    c.paint(c.line([(x, y - 1), (x + w, y - h)]) & m, hexc(col) * 0.7)
    c.paint(edge(m, 0, -1) | edge(m, -1, 0), hexc('#f0a060'), 0.6)
    return m | top | side


def barrel(x, y, r, h):
    m = c.rect(x - r, y - h, x + r, y) | c.ellipse(x, y, r, r * 0.35) | c.ellipse(x, y - h, r, r * 0.35)
    shade = np.clip((c.xx - x) / r, -1, 1)
    c.paint(m, mix(hexc('#7a4a36'), hexc('#2e1d1e'), ((shade + 1) / 2)[..., None]))
    for hy in (y - h * 0.2, y - h * 0.8):
        c.paint(c.rect(x - r, hy, x + r, hy + 1) & m, hexc('#3a3434'))
    c.paint(c.ellipse(x, y - h, r - 1, r * 0.3), hexc('#a8683e'))
    c.paint(edge(m, -1, 0), hexc('#f3a35e'))


crate(408, DECK + 22, 18, 13, seed=1)
crate(414, DECK + 9, 12, 9, '#7a4a30', seed=2)
barrel(440, DECK + 26, 5, 12)
barrel(452, DECK + 30, 5, 12)
crate(352, DECK + 6, 6, 5, seed=3)
barrel(364, DECK + 6, 2, 5)
# бухта каната
coil = c.ellipse(388, DECK + 38, 9, 3.5) & ~c.ellipse(388, DECK + 37.5, 4, 1.5)
c.paint(coil, hexc('#b88a5a'))
for k in range(3):
    c.paint(c.ellipse(388, DECK + 38, 9 - k * 2, 3.5 - k * 0.7) & ~c.ellipse(388, DECK + 38, 8 - k * 2, 2.8 - k * 0.7) & coil, hexc('#7a5636'))
# швартовые тумбы
for (bx_, by_, s) in [(196, 254, 4), (246, 226, 3), (282, 207, 1.6)]:
    bm = c.rect(bx_ - s, by_ - s * 2.2, bx_ + s, by_) | c.ellipse(bx_, by_ - s * 2.2, s * 1.3, s * 0.6)
    c.paint(bm, hexc('#2a2024'))
    c.paint(edge(bm, -1, 0) | edge(bm, 0, -1), hexc('#f2a25e'))

# ---------- 11. люди ----------
# Картограф: зелёный кафтан с тюльпанами, красный шлем, смотрит на арку
person(c, 300, 252, 44, '#3f5a3c', '#1d2520', '#ffbf72', skin='#c88a62', hat='helmet', facing=1, seed=3, kaftan_trim='#c9a052', back=True)
# тубус с картой за спиной
tb = c.line([(290, 226), (308, 214)], 2)
c.paint(tb, hexc('#8a5234')); c.paint(edge(tb, 0, -1), hexc('#ffbf72'))
# носильщик с тележкой у арки
person(c, 288, DECK + 5, 15, '#5a3a3a', '#2a1a1e', '#ffbf72', skin='#a8704e', hat='skullcap', facing=1, seed=4, pose='walk')
cart = c.rect(292, DECK - 2, 300, DECK + 2)
c.paint(cart, hexc('#5a3a2a')); c.paint(c.ellipse(297, DECK + 3, 1.5, 1.5), hexc('#1a1414'))
c.paint(c.rect(293, DECK - 5, 299, DECK - 2), hexc('#8a5a3a'))
# сторож на ящике у конторы
person(c, 424, DECK + 8, 18, '#6a3e32', '#2a1c1c', '#ffb86c', skin='#b07a56', hat='scarf', facing=-1, seed=5)
c.paint(c.rect(420, DECK + 1, 422, DECK + 2), hexc('#ffd27a'))  # огонёк трубки

# ---------- 12. передний план ----------
# кран-балка слева сверху
beam = c.poly([(0, 30), (120, 12), (120, 18), (0, 40)])
post = c.rect(6, 30, 18, H)
c.paint(beam | post, hexc('#140f14'))
c.paint(edge(post, 1, 0, 1), hexc('#8a4a36'))
c.paint(edge(beam, 0, 1), hexc('#6a3a32'))
for k in range(8, 118, 10):
    c.paint(c.line([(k, 30 - k * 0.15), (k + 8, 39 - (k + 8) * 0.18)]), hexc('#2a1e22'))
rope = c.line([(96, 17), (98, 118)])
c.paint(rope, hexc('#1a1316'))
c.paint(c.ellipse(98, 104, 3, 3) & ~c.ellipse(98, 104, 1.5, 1.5), hexc('#1a1316'))
hook = c.line([(98, 118), (98, 124), (101, 126), (103, 123)])
c.paint(hook, hexc('#1a1316'))
c.paint(c.line([(99, 118), (99, 123)]), hexc('#c8703e'))
# груз на крюке – сетка с бочонками
net = c.poly([(86, 124), (112, 124), (108, 146), (90, 146)])
c.paint(net, hexc('#1e1619'))
for k in range(86, 113, 3):
    c.paint(c.line([(k, 124), (k + 6, 146)]) & net, hexc('#3a2a26'))
c.paint(edge(net, 1, 0), hexc('#d47e48'))
# передний край набережной снизу слева
fg = c.poly([(0, 236), (60, 240), (120, 256), (150, H), (0, H)])
c.paint(fg, hexc('#151015'))
c.paint(edge(fg, 0, -1), hexc('#9a5a40'))
for k in range(0, 140, 9):
    c.paint(c.rect(k, 245 + k * 0.12, k + 1, H) & fg, hexc('#251a1f'))
big = c.rect(40, 218, 54, 244) | c.ellipse(47, 218, 9, 3.5)
c.paint(big, hexc('#1e161a'))
c.paint(edge(big, 1, 0), hexc('#d98a52'))
c.paint(c.curve((54, 226), (128, 210), 6, 40, 1), hexc('#2b201f'))
# трава в щелях
for k in range(30):
    gx = R.integers(0, 140); gy = 240 + gx * 0.12 + R.integers(0, 4)
    c.paint(c.line([(gx, gy), (gx + R.integers(-2, 3), gy - R.integers(2, 6))]), hexc('#3a3a26'))

np.save('/tmp/s1.npy', c.c)
q, pal = quantize(c.c, ncol=60, dither=6, extra=['#3f5a3c', '#2c3f2c', '#5c7a4a', '#c9a052', '#7a2a2a', '#a8443a', '#3f6b74', '#7fb0aa', '#c9503e', '#3f7a6a', '#c88a62'])
big_ = Image.fromarray(upscale(q))
big_ = scanlines(big_, 0.05)
frame(big_, 'Седьмой причал')
hud_extra(big_)
big_.save('/home/claude/concept/out/01-sedmoy-prichal.png')
Image.fromarray(q.astype(np.uint8)).save('/home/claude/concept/out/01-native.png')
print('ok', len(pal))
