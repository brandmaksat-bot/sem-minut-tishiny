"""Портрет Часовщика: карта высот бюста + освещение + квантование. 76x96 пикселей."""
import numpy as np
from PIL import Image
from px import hexc, mix, noise, quantize, upscale, edge, shift

PW, PH = 76, 96


def ell(xx, yy, cx, cy, rx, ry, h=1.0):
    d = 1 - ((xx - cx) / rx) ** 2 - ((yy - cy) / ry) ** 2
    return np.where(d > 0, np.sqrt(np.clip(d, 0, 1)) * h, -1)


def lift(e, off):
    return np.where(e > -0.5, e + off, -1.0)


def render(seed=3):
    yy, xx = np.mgrid[0:PH, 0:PW].astype(float)
    z = np.full((PH, PW), -1.0)
    alb = np.zeros((PH, PW, 3))
    rough = np.zeros((PH, PW))  # 1 – ткань/волос, глуше блик

    def put(zz, col, mask=None, mode='max', r=0.0):
        nonlocal z
        m = zz > -0.5 if mask is None else (zz > -0.5) & mask
        if mode == 'max':
            m &= zz >= z
        z = np.where(m, zz, z)
        alb[m] = np.broadcast_to(np.asarray(col, float), alb.shape)[m]
        rough[m] = r
        return m

    skin = hexc('#c08060'); beard = hexc('#cfc8bc'); coat = hexc('#7a2c24'); cap = hexc('#1f4a3c')
    HX, HY = 39, 40
    # плечи и кафтан
    from PIL import ImageDraw
    im = Image.new('L', (PW, PH)); dr = ImageDraw.Draw(im)
    dr.polygon([(25, 70), (52, 70), (64, 78), (74, 88), (76, 96), (0, 96), (3, 87), (13, 78)], fill=255)
    cm = np.asarray(im) > 0
    cz = np.where(cm, 4 - np.clip(yy - 70, 0, None) * 0.05 + np.sqrt(np.clip(1 - ((xx - 38) / 40) ** 2, 0, 1)) * 7, -1.0)
    for sgn in (-1, 1):
        lap = np.abs((xx - 38) - sgn * (2.5 + (yy - 72) * 0.35)) < 1.2
        cz = np.where(cm & lap, cz + 1.5, cz)
    put(cz, coat, r=1)
    vm = cm & (np.abs(xx - 38) < (yy - 70) * 0.3 + 1) & (yy < 90)
    alb[vm] = hexc('#8a6a5a')
    # шея
    put(lift(ell(xx, yy, 39, 64, 8, 10, 8), -1), skin * 0.9)
    # голова
    head = ell(xx, yy, HX, HY, 15, 21, 16)
    put(head, skin)
    # уши
    put(lift(ell(xx, yy, 23.5, 42, 3, 5.5, 8), 2), skin * 0.92)
    put(lift(ell(xx, yy, 54.5, 42, 3, 5.5, 8), 2), skin * 0.92)
    # надбровья, скулы, нос
    z = np.where(head > -0.5, z + np.clip(ell(xx, yy, HX, 33, 13, 3.2, 3), 0, None), z)
    for cx in (31, 47):
        z = np.where(head > -0.5, z + np.clip(ell(xx, yy, cx, 45, 5, 4, 2), 0, None), z)
    z = np.where(head > -0.5, z + np.clip(ell(xx, yy, HX + 1, 43, 2.8, 7, 5), 0, None), z)
    # глазницы – углубить
    for cx in (32.5, 46):
        sock = ell(xx, yy, cx, 37.5, 4.5, 2.8, 2.2)
        z = np.where(sock > 0, z - sock, z)
    # борода и усы
    bmask = (yy > 46) | ((yy > 40) & ((xx < 27) | (xx > 51)))
    taper = np.clip(1 - np.abs(xx - HX) / (17 - np.clip(yy - 60, 0, None) * 0.75), 0, 1)
    strands = np.sin(xx * 1.7 + noise(PH, PW, 4, seed) * 6 + yy * 0.08) * 0.9
    bz = np.where(taper > 0, lift(ell(xx, yy, HX, 57, 17, 21, 19), strands), -1.0)
    put(bz, beard, mask=bmask & (yy < 78), r=1)
    must = lift(ell(xx, yy, HX - 5, 49, 7, 2.5, 4), 15)
    must2 = lift(ell(xx, yy, HX + 6, 49, 7, 2.5, 4), 15)
    put(np.maximum(must, must2), beard * 0.95, r=1)
    # тюбетейка
    capz = lift(ell(xx, yy, HX, 26, 16.2, 11, 7), 12)
    put(capz, cap, mask=(yy < 27.5), r=1)
    # брови
    for cx, sgn in ((32, -1), (46, 1)):
        bm = (np.abs(yy - (33 + (xx - cx) * 0.12 * sgn)) < 1.0) & (np.abs(xx - cx) < 5)
        alb[bm] = beard * 0.85; rough[bm] = 1

    # нормали
    zz = np.where(z < -0.5, -30, z)
    gx = np.gradient(zz, axis=1); gy = np.gradient(zz, axis=0)
    n = np.dstack([-gx, -gy, np.ones_like(zz) * 1.4])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    key = np.array([-0.62, -0.32, 0.72]); key /= np.linalg.norm(key)
    rim = np.array([0.85, -0.2, 0.25]); rim /= np.linalg.norm(rim)
    dk = np.clip((n * key).sum(2), 0, 1)
    dr = np.clip((n * rim).sum(2), 0, 1) ** 3
    shade = 0.22 + 1.05 * dk
    col = alb * shade[..., None] * np.array([1.12, 0.92, 0.72])  # тёплый закатный ключ
    col += (dr[..., None] * np.array([90, 150, 170]) * (1 - 0.4 * rough[..., None]))  # холодный контровой
    spec = np.clip((n * (key + np.array([0, 0, 1])) / np.linalg.norm(key + np.array([0, 0, 1]))).sum(2), 0, 1) ** 24
    col += spec[..., None] * 70 * (1 - rough[..., None])
    # ambient occlusion по глубине
    ao = np.clip((z + 2) / 10, 0.4, 1)
    col *= ao[..., None]

    # ---- рисованные поверх детали ----
    def px(x, y, c, a=1.0):
        if 0 <= y < PH and 0 <= x < PW:
            col[y, x] = col[y, x] * (1 - a) + hexc(c) * a
    # глаза: прищур мастера
    for ex in (32, 46):
        for dx in (-2, -1, 0, 1, 2):
            px(ex + dx, 38, '#2a1814')
        px(ex - 1, 37, '#3a2a24', 0.6)
        px(ex, 38, '#6a8a8a'); px(ex + 1, 38, '#a8c0c0')
        px(ex - 3, 39, '#5a3020', 0.5); px(ex + 3, 39, '#5a3020', 0.5)
        for dx in (-2, 0, 2):  # морщины у глаз
            px(ex + dx + (4 if ex > 40 else -4), 39 + abs(dx) // 2, '#6a3a28', 0.45)
    # лупа-монокль на правом глазу (слева на картинке – на свету)
    mon = ((xx - 32) ** 2 + (yy - 38) ** 2)
    ring = (mon <= 5.2 ** 2) & (mon >= 4.0 ** 2)
    col[ring] = mix(col[ring], hexc('#d9a84a'), 0.85)
    glass = mon < 4.0 ** 2
    col[glass] = mix(col[glass], hexc('#9ad0d0'), 0.35)
    px(30, 36, '#ffffff'); px(31, 36, '#e8fff8', 0.7)
    for k in range(10):  # цепочка
        px(27 - k // 3, 42 + k * 2, '#d9a84a')
    # рот под усами
    for dx in range(-3, 4):
        px(HX + dx, 53, '#4a2a22', 0.8)
    # пряди бороды
    r = np.random.default_rng(seed)
    for k in range(70):
        x = int(r.integers(23, 56)); y = int(r.integers(50, 76))
        if bmask[y, x] and z[y, x] > 0:
            ln = int(r.integers(2, 5))
            for j in range(ln):
                px(x + (j if x > HX else -j) // 3, y + j, '#8a8278' if r.random() < 0.6 else '#f0ece4', 0.55)
    # вышивка на тюбетейке
    for x in range(26, 53, 3):
        px(x, 22, '#d9a84a'); px(x + 1, 21, '#e8c060', 0.8)
    for x in range(28, 51, 6):
        px(x, 17, '#c94a3a'); px(x + 1, 17, '#c94a3a')
    # узор на вороте

    # пуговицы-застёжки
    for sgn in (-1, 1):
        for y in range(73, 96):
            px(int(38 + sgn * (3 + (y - 72) * 0.35)), y, '#d9a84a', 0.8)
    # фон: тёмная бирюза с тёплым пятном окна
    bg = (z < -0.5)
    bgcol = mix(hexc('#14262a'), hexc('#3a2a24'), np.clip((PW - xx) / PW * 0.7 + yy / PH * 0.2, 0, 1)[..., None])
    bgcol += (noise(PH, PW, 6, 9)[..., None] - 0.5) * 18
    col[bg] = bgcol[bg]
    # контур силуэта – тёмный, как у кисти
    sil = ~bg
    out = sil & ~shift(sil, 1, 0) | sil & ~shift(sil, -1, 0) | sil & ~shift(sil, 0, 1)
    col[out & (xx > 40)] *= 0.55
    return np.clip(col, 0, 255)


if __name__ == '__main__':
    p = render()
    q, pal = quantize(p, ncol=34, dither=4)
    Image.fromarray(upscale(q, 5)).save('/tmp/portrait.png')
