"""Общие элементы казанской сцены: силуэты города, люди, катера, фонари."""
import numpy as np
from px import *


def skyline(cv, x0, x1, base, seed, hmin, hmax, landmarks=()):
    """Возвращает маску силуэта города: дома, купола, минареты. landmarks: [(type,x,scale)]"""
    r = rng(seed)
    m = np.zeros((cv.h, cv.w), bool)
    win = []
    x = x0
    while x < x1:
        bw = int(r.integers(6, 18)); bh = int(r.integers(hmin, hmax))
        m |= cv.rect(x, base - bh, x + bw, base + 1)
        roof = r.random()
        if roof < 0.3:  # скат
            m |= cv.poly([(x - 1, base - bh), (x + bw / 2, base - bh - r.integers(2, 6)), (x + bw + 1, base - bh)])
        elif roof < 0.45:  # малый купол
            rr = bw / 2 - 1
            m |= cv.ellipse(x + bw / 2, base - bh, rr, rr * 0.9) & (cv.yy <= base - bh)
        for wy in range(base - bh + 2, base - 1, 3):
            for wx in range(x + 1, x + bw - 1, 2 + int(r.integers(0, 2))):
                if r.random() < 0.16:
                    win.append((wx, wy))
        x += bw - int(r.integers(0, 3))
    for kind, lx, sc in landmarks:
        if kind == 'mosque':  # купол + 4 минарета (свой рисунок, не копия)
            bw = 26 * sc
            m |= cv.rect(lx - bw / 2, base - 16 * sc, lx + bw / 2, base + 1)
            m |= cv.ellipse(lx, base - 16 * sc, 9 * sc, 11 * sc) & (cv.yy <= base - 16 * sc)
            m |= cv.line([(lx, base - 27 * sc), (lx, base - 31 * sc)])
            for dx in (-20, -13, 13, 20):
                mx = lx + dx * sc; ht = (46 if abs(dx) == 20 else 40) * sc
                m |= cv.rect(mx - 1.5 * sc, base - ht, mx + 1.5 * sc, base + 1)
                m |= cv.poly([(mx - 1.6 * sc, base - ht), (mx, base - ht - 7 * sc), (mx + 1.6 * sc, base - ht)])
                m |= cv.rect(mx - 2.4 * sc, base - ht * 0.62, mx + 2.4 * sc, base - ht * 0.62 + 1)
        if kind == 'tower':  # ярусная наклонная башня
            lean = 0.06
            for i, (tw, th) in enumerate([(12, 10), (9, 9), (7, 8), (5, 8), (3, 7)]):
                yb = base - sum(t[1] for t in [(12, 10), (9, 9), (7, 8), (5, 8), (3, 7)][:i]) * sc
                cx = lx + (base - yb) * lean
                m |= cv.poly([(cx - tw / 2 * sc, yb), (cx + tw / 2 * sc, yb), (cx + tw / 2 * sc - lean * th * sc, yb - th * sc), (cx - tw / 2 * sc - lean * th * sc, yb - th * sc)])
            cx = lx + 42 * sc * lean
            m |= cv.poly([(cx - 1.5 * sc, base - 42 * sc), (cx + 1 * sc, base - 50 * sc), (cx + 1.5 * sc, base - 42 * sc)])
        if kind == 'wall':
            m |= cv.rect(lx, base - 7 * sc, lx + 60 * sc, base + 1)
            for k in range(0, int(60 * sc), max(2, int(3 * sc))):
                m |= cv.rect(lx + k, base - 9 * sc, lx + k + max(1, sc), base - 7 * sc)
            for k in (0, 30, 58):
                tx = lx + k * sc
                m |= cv.rect(tx - 3 * sc, base - 16 * sc, tx + 3 * sc, base + 1)
                m |= cv.poly([(tx - 4 * sc, base - 16 * sc), (tx, base - 23 * sc), (tx + 4 * sc, base - 16 * sc)])
        if kind == 'spire':
            m |= cv.rect(lx - 2 * sc, base - 30 * sc, lx + 2 * sc, base + 1)
            m |= cv.poly([(lx - 3 * sc, base - 30 * sc), (lx, base - 44 * sc), (lx + 3 * sc, base - 30 * sc)])
    return m, win


def person(cv, x, feet, h, coat, dark, rim, skin='#c8875e', hat=None, facing=1, seed=0, pose='stand', kaftan_trim=None, back=False):
    """Фигура по пропорциям: голова 1/7. x – центр, feet – линия пола, facing – куда смотрит (1 вправо)."""
    u = h / 7.0
    c = cv
    head_cy = feet - h + u * 0.55
    sh = feet - h + u * 1.25
    hip = feet - h + u * 3.6
    hem = feet - u * 1.5
    f = facing
    body = c.poly([(x - u * 0.95, sh), (x + u * 0.95, sh), (x + u * 1.05, hip), (x + u * 1.55, hem), (x - u * 1.45, hem), (x - u * 1.0, hip)])
    legs = c.rect(x - u * 0.8, hem - 1, x - u * 0.1, feet) | c.rect(x + u * 0.15, hem - 1, x + u * 0.85, feet)
    if pose == 'walk':
        legs = c.poly([(x - u * 0.8, hem - 1), (x - u * 0.1, hem - 1), (x - u * 0.9, feet), (x - u * 1.6, feet)]) | c.poly([(x + u * 0.1, hem - 1), (x + u * 0.8, hem - 1), (x + u * 1.7, feet), (x + u * 1.0, feet)])
    boots = legs & (c.yy > feet - u * 0.9)
    neck = c.rect(x - u * 0.25, head_cy, x + u * 0.25, sh + 1)
    head = c.ellipse(x + f * u * 0.08, head_cy, u * 0.52, u * 0.62)
    arm_b = c.poly([(x - f * u * 0.95, sh + 1), (x - f * u * 0.55, sh + 1), (x - f * u * 0.75, hip + u * 0.3), (x - f * u * 1.2, hip + u * 0.3)])
    arm_f = c.poly([(x + f * u * 0.95, sh + 1), (x + f * u * 0.5, sh + 1), (x + f * u * 0.8, hip + u * 0.4), (x + f * u * 1.25, hip + u * 0.35)])
    c.paint(legs, hexc(dark) * 0.8)
    c.paint(boots, hexc('#2a1d1a'))
    c.paint(arm_b, hexc(coat) * 0.7)
    c.paint(body, hexc(coat))
    c.paint(neck, hexc(skin) * 0.75)
    c.paint(head, hexc(skin))
    c.paint(arm_f, hexc(coat) * 0.92)
    hand = c.ellipse(x + f * u * 1.0, hip + u * 0.45, u * 0.28, u * 0.28)
    c.paint(hand, hexc(skin) * 0.9)
    full = body | legs | head | arm_b | arm_f | neck | hand
    if hat == 'helmet':
        hm = c.ellipse(x + f * u * 0.02, head_cy - u * 0.12, u * 0.62, u * 0.62) & (c.yy < head_cy + (u * 0.5 if back else u * 0.18))
        c.paint(hm, hexc('#7a2a2a'))
        c.paint(edge(hm, 0, -1) & hm, hexc('#a8443a'))
        full |= hm
    elif hat == 'skullcap':
        hm = c.ellipse(x, head_cy - u * 0.3, u * 0.5, u * 0.35) & (c.yy < head_cy - u * 0.2)
        c.paint(hm, hexc('#2f4a3a'))
        full |= hm
    elif hat == 'scarf':
        hm = (c.ellipse(x, head_cy - u * 0.05, u * 0.66, u * 0.72) & ~c.ellipse(x + f * u * 0.25, head_cy + u * 0.12, u * 0.38, u * 0.45)) | c.poly([(x - u * 0.66, head_cy), (x + u * 0.5, head_cy), (x + u * 0.9, sh + u * 0.6), (x - u * 0.9, sh + u * 0.6)])
        c.paint(hm, hexc('#c9b48a'))
        full |= hm
    if kaftan_trim:
        trim = body & (c.yy > hem - u * 0.45)
        c.paint(trim, hexc(kaftan_trim))
        r = rng(seed)
        for k in range(int(x - u * 1.4), int(x + u * 1.5), 3):
            tm = c.rect(k, hem - u * 0.9, k + 1, hem - u * 0.45) & body
            c.paint(tm, hexc(kaftan_trim))
        belt = body & (abs(c.yy - hip) < 0.6)
        c.paint(belt, hexc('#b8894a'))
    # тень на стороне от света и контровая кромка
    c.paint(edge(full, -1, 0) & ~boots, hexc(dark), 0.55)
    c.paint(edge(full, 1, 0) & ~boots, hexc(rim))
    c.paint(edge(full, 0, -1) & (head | (full & (c.yy < sh + 2))), hexc(rim), 0.8)
    return full


def skiff(cv, x, wl, L, col, rim, sail=None, furled=False, seed=0, mast=1.0):
    """Катер-ладья: корпус с высоким носом, мачта, парус."""
    c = cv
    top = wl - L * 0.13
    hull = c.poly([(x - L * 0.02, top - L * 0.03), (x + L * 0.04, wl - L * 0.02), (x + L * 0.14, wl + L * 0.06), (x + L * 0.8, wl + L * 0.06), (x + L * 0.93, wl - L * 0.04), (x + L * 1.0, top - L * 0.06), (x + L * 1.05, top - L * 0.14), (x + L * 1.0, top - L * 0.1), (x + L * 0.92, top)])
    refl = c.poly([(x + L * 0.1, wl + L * 0.06), (x + L * 0.82, wl + L * 0.06), (x + L * 0.78, wl + L * 0.16), (x + L * 0.16, wl + L * 0.16)])
    if L > 20:
        c.paint(refl, hexc('#1e1826'), 0.55)
    g = np.clip((c.yy - top) / (wl + L * 0.06 - top), 0, 1)
    c.paint(hull, mix(hexc(col) * 1.25, hexc(col) * 0.55, g[..., None]))
    for k in range(1, 4):  # доски обшивки
        yy = top + k * L * 0.045
        pl = c.line([(x + L * 0.02, yy - 1), (x + L * 0.5, yy + 0.5), (x + L * 0.97, yy - 2)]) & hull
        c.paint(pl, hexc(col) * 0.6)
    if L > 30:  # рундук-каюта и вёсла
        cab = c.rect(x + L * 0.6, top - L * 0.1, x + L * 0.8, top + 1)
        c.paint(cab, hexc(col) * 0.9)
        c.paint(c.rect(x + L * 0.64, top - L * 0.07, x + L * 0.68, top - L * 0.03), hexc('#ffcf7a'))
        c.paint(edge(cab, 0, -1) | edge(cab, 1, 0), hexc(rim))
        c.paint(c.line([(x + L * 0.25, top + 1), (x + L * 0.15, wl + L * 0.12)]), hexc(col) * 0.8)
        for k in range(int(x + L * 0.1), int(x + L * 0.9), 4):
            c.paint(c.rect(k, top + L * 0.03, k + 1, top + L * 0.03 + 1), hexc('#d9a35a'))
    c.paint(edge(hull, 0, -1), hexc(rim))
    c.paint(edge(hull, 1, 0), hexc(rim), 0.7)
    c.paint(c.rect(x + L * 0.12, wl + L * 0.06, x + L * 0.82, wl + L * 0.06 + 1), hexc('#f2b26a'), 0.5)
    mx = x + L * 0.45; mt = wl - L * 0.12 - L * 0.75 * mast
    ms = c.line([(mx, wl - L * 0.1), (mx, mt)], 1)
    c.paint(ms, hexc(col) * 0.8)
    if sail and not furled:
        sl = c.poly([(mx + 1, mt + 2), (mx + L * 0.42, wl - L * 0.25), (mx + 1, wl - L * 0.2)])
        c.paint(sl, hexc(sail))
        c.paint(edge(sl, 1, 0), hexc(rim))
        c.paint(c.line([(mx + 1, mt + 2 + (wl - mt) * 0.35), (mx + L * 0.28, wl - L * 0.35)]) & sl, hexc(sail) * 0.85)
    if furled:
        bm = c.line([(mx - L * 0.35, wl - L * 0.3), (mx + L * 0.3, wl - L * 0.33)], 2)
        c.paint(bm, hexc(sail or '#d7c7a2') * 0.8)
        c.paint(edge(bm, 0, -1), hexc(rim))
    pen = c.poly([(mx, mt), (mx + L * 0.12, mt + 1.5), (mx, mt + 3)])
    c.paint(pen, hexc('#b8463a'))
    return hull | ms


def lantern(cv, x, y, s, glow, halo=True, light=None):
    c = cv
    if halo:
        d = np.hypot(c.xx - x, c.yy - y)
        g = np.clip(1 - d / (s * 7), 0, 1) ** 2 * 0.55
        c.c += (hexc(glow) - c.c * 0.3) * g[..., None] * 0.6
    body = c.poly([(x - s, y - s * 0.8), (x + s, y - s * 0.8), (x + s * 0.7, y + s), (x - s * 0.7, y + s)])
    c.paint(body, hexc(glow))
    cap = c.poly([(x - s * 1.2, y - s * 0.8), (x + s * 1.2, y - s * 0.8), (x, y - s * 1.9)])
    c.paint(cap, hexc('#2a1c18'))
    c.paint(c.rect(x - 0.5, y - s * 0.8, x + 0.5, y + s), hexc('#2a1c18'), 0.6)
    c.paint(c.rect(x - s * 0.8, y + s, x + s * 0.8, y + s + 1), hexc('#2a1c18'))


def figure(cv, x, feet, h, coat, coat_d, skin, light_dir=-1, facing=1, hat=None, trim=None, beard=None, seed=0, rimc='#ffc078', arm_pose='down'):
    """Крупная фигура (60–100 px): дельты, локти, складки, свет с одной стороны."""
    c = cv
    u = h / 7.2
    f = facing
    top = feet - h
    hc = (x + f * u * 0.1, top + u * 0.62)
    sh_y = top + u * 1.45
    waist = top + u * 3.3
    hem = feet - u * 1.35
    coat = hexc(coat); coat_d = hexc(coat_d); skin = hexc(skin)
    parts = {}
    # ноги и сапоги
    lg = c.line([(x - u * 0.4, hem - 2), (x - u * 0.45, feet - 1)], int(u * 0.62)) | c.line([(x + u * 0.38, hem - 2), (x + u * 0.48, feet - 1)], int(u * 0.62))
    c.paint(lg, hexc('#2a2224'))
    bt = lg & (c.yy > feet - u * 0.9)
    bt |= c.ellipse(x - u * 0.45 + f * u * 0.15, feet - 1, u * 0.42, u * 0.22) | c.ellipse(x + u * 0.48 + f * u * 0.15, feet - 1, u * 0.42, u * 0.22)
    c.paint(bt, hexc('#3a2418'))
    # дальняя рука
    far = (x - f * u * 0.95, sh_y + u * 0.3)
    el_far = (far[0] - f * u * 0.05, waist - u * 0.2)
    hd_far = (far[0] + f * u * 0.15, waist + u * 0.7)
    af = c.line([far, el_far, hd_far], int(u * 0.55))
    c.paint(af, coat_d)
    c.paint(c.ellipse(*hd_far, u * 0.24, u * 0.28), skin * 0.7)
    # корпус-кафтан
    body = c.poly([(x - u * 0.95, sh_y + u * 0.15), (x - u * 0.6, sh_y - u * 0.15), (x + u * 0.6, sh_y - u * 0.15), (x + u * 0.95, sh_y + u * 0.15),
                   (x + u * 0.82, waist), (x + u * 1.35, hem), (x + u * 0.2, hem + u * 0.12), (x - u * 1.3, hem), (x - u * 0.82, waist)])
    body |= c.ellipse(x - u * 0.8, sh_y + u * 0.3, u * 0.38, u * 0.4) | c.ellipse(x + u * 0.8, sh_y + u * 0.3, u * 0.38, u * 0.4)
    side = np.clip((c.xx - x) / (u * 1.3) * (-light_dir), -1, 1)
    c.paint(body, mix(coat * 1.1, coat_d, ((side + 1) / 2)[..., None]))
    r = rng(seed)
    for k in range(5):  # складки
        fx = x + (k - 2) * u * 0.42 + r.normal(0, u * 0.08)
        c.paint(c.line([(fx, waist + u * 0.4), (fx + (k - 2) * u * 0.18, hem - 1)]) & body, coat_d, 0.75)
    c.paint(c.line([(x + f * u * 0.15, sh_y), (x + f * u * 0.05, hem)]) & body, coat_d * 0.8)  # запах
    belt = body & (np.abs(c.yy - waist) < u * 0.16)
    c.paint(belt, hexc('#3a2418'))
    if trim:
        c.paint(body & (c.yy > hem - u * 0.35), hexc(trim))
        for k in np.arange(x - u * 1.25, x + u * 1.3, u * 0.42):  # тюльпаны по подолу
            t = c.poly([(k, hem - u * 0.4), (k + u * 0.14, hem - u * 0.75), (k + u * 0.28, hem - u * 0.4)]) & body
            c.paint(t, hexc(trim))
        c.paint(belt & (np.abs(c.xx - x - f * u * 0.1) < u * 0.18), hexc(trim))
    # шея, голова
    c.paint(c.rect(hc[0] - u * 0.18, hc[1] + u * 0.4, hc[0] + u * 0.2, sh_y), skin * 0.72)
    head = c.ellipse(*hc, u * 0.44, u * 0.58)
    c.paint(head, mix(skin * 1.05, skin * 0.62, np.clip(((c.xx - hc[0]) / (u * 0.9)) * (-light_dir) + 0.5, 0, 1)[..., None]))
    nose = c.rect(hc[0] + f * u * 0.4, hc[1], hc[0] + f * u * 0.4 + f * 1.01, hc[1] + u * 0.18) if f > 0 else c.rect(hc[0] - u * 0.4 - 1, hc[1], hc[0] - u * 0.4, hc[1] + u * 0.18)
    c.paint(nose, skin)
    ex = hc[0] + f * u * 0.2
    c.paint(c.rect(ex - 1, hc[1] - u * 0.08, ex + 1, hc[1] - u * 0.08 + 1), hexc('#2a1814'))
    c.paint(c.rect(hc[0] - f * u * 0.25 - 1, hc[1] - u * 0.02, hc[0] - f * u * 0.25 + 1, hc[1] + u * 0.25), skin * 0.85)  # ухо
    full = body | head | lg | af
    if beard:
        bd = c.poly([(hc[0] - u * 0.38, hc[1] + u * 0.1), (hc[0] + u * 0.42, hc[1] + u * 0.1), (hc[0] + f * u * 0.32, hc[1] + u * 1.05), (hc[0] + f * u * 0.05, hc[1] + u * 1.35), (hc[0] - f * u * 0.25, hc[1] + u * 0.9)])
        bcol = hexc(beard)
        c.paint(bd, mix(bcol, bcol * 0.6, np.clip(((c.xx - hc[0]) / (u * 0.8)) * (-light_dir) + 0.5, 0, 1)[..., None]))
        for k in range(6):
            bx = hc[0] + (k - 2.5) * u * 0.13
            c.paint(c.line([(bx, hc[1] + u * 0.35), (bx + f * u * 0.08, hc[1] + u * 1.1)]) & bd, bcol * 0.7, 0.7)
        c.paint(c.rect(hc[0] - u * 0.05, hc[1] + u * 0.25, hc[0] + f * u * 0.3, hc[1] + u * 0.32), hexc('#6a4a3a'))
        full |= bd
    if hat == 'skullcap':
        cap = c.ellipse(hc[0], hc[1] - u * 0.3, u * 0.5, u * 0.36) & (c.yy < hc[1] - u * 0.18)
        c.paint(cap, hexc('#1f4a3c'))
        c.paint(cap & (np.abs(c.yy - (hc[1] - u * 0.26)) < 0.8), hexc('#d9a84a'))
        for k in np.arange(hc[0] - u * 0.4, hc[0] + u * 0.4, 3):
            c.paint(c.rect(k, hc[1] - u * 0.5, k + 1, hc[1] - u * 0.45) & cap, hexc('#c94a3a'))
        full |= cap
    if hat == 'helmet':
        hm = c.ellipse(hc[0] - f * u * 0.04, hc[1] - u * 0.14, u * 0.52, u * 0.56) & ~(c.ellipse(hc[0] + f * u * 0.3, hc[1] + u * 0.12, u * 0.36, u * 0.42))
        hm |= c.rect(hc[0] - f * u * 0.48 - (f < 0) * u * 0.25, hc[1] - u * 0.1, hc[0] - f * u * 0.2, hc[1] + u * 0.42)
        c.paint(hm, mix(hexc('#a8443a'), hexc('#5a1e1e'), np.clip(((c.xx - hc[0]) / (u * 0.9)) * (-light_dir) + 0.5, 0, 1)[..., None]))
        gg = c.ellipse(hc[0] + f * u * 0.12, hc[1] - u * 0.42, u * 0.22, u * 0.14) | c.ellipse(hc[0] - f * u * 0.22, hc[1] - u * 0.44, u * 0.2, u * 0.13)
        c.paint(gg, hexc('#c9a050'))
        c.paint(c.ellipse(hc[0] + f * u * 0.12, hc[1] - u * 0.42, u * 0.12, u * 0.07), hexc('#9ad0d0'))
        c.paint(c.line([(hc[0] - f * u * 0.3, hc[1] + u * 0.4), (hc[0] + f * u * 0.15, hc[1] + u * 0.55)]), hexc('#5a1e1e'))
        full |= hm
    # ближняя рука
    near = (x + f * u * 0.9, sh_y + u * 0.3)
    if arm_pose == 'forward':
        el = (near[0] + f * u * 0.2, waist - u * 0.1)
        hd = (el[0] + f * u * 0.85, waist - u * 0.35)
    else:
        el = (near[0] + f * u * 0.1, waist - u * 0.15)
        hd = (el[0] + f * u * 0.05, waist + u * 0.8)
    an = c.line([near, el, hd], int(u * 0.58))
    c.paint(an, mix(coat, coat_d, 0.25))
    c.paint(c.line([el, hd], 1) & an, coat_d, 0.6)
    cuff = c.ellipse(*hd, u * 0.3, u * 0.3) & an
    c.paint(cuff, hexc(trim) if trim else coat_d)
    hand = c.ellipse(hd[0] + f * u * 0.18, hd[1] + u * 0.05, u * 0.24, u * 0.27)
    c.paint(hand, skin * 0.95)
    full |= an | hand
    # кромка света и тень
    c.paint(edge(full, light_dir, 0) & ~bt, hexc(rimc))
    c.paint(edge(full, light_dir, 0) & ~bt & (c.yy < sh_y + u * 0.3), hexc(rimc))
    c.paint(edge(full, 0, -1) & ~bt, hexc(rimc), 0.6)
    c.paint(edge(full, -light_dir, 0, 1), hexc('#1a1214'), 0.7)
    return full, hd
