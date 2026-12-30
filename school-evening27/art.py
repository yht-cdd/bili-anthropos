"""Diffuse artwork for the classroom and corridor. Run in scene/: python3 art.py."""
from functools import lru_cache
from math import sin, cos, pi, hypot
from random import Random

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

BRUSH = 'brush.ttf'
SANS = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
BOLD = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
BOARD = (4096, 1000)
PRINT = (1520, 2160)  # 0.76 x 1.08 m
TAU = 2*pi
R = Random()
N = np.random.default_rng(2027)
U = R.uniform


def seed(i):
    global N
    R.seed(20261231 + i)
    N = np.random.default_rng(20261231 + i)


def rgb(a):
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def field(w, h, sx, sy=None):
    """Signed, approximately unit variance noise; sx/sy are in texels."""
    nx, ny = max(2, round(w/sx)), max(2, round(h/(sy or sx)))
    grid = N.standard_normal((ny, nx), dtype=np.float32)
    return np.asarray(Image.fromarray(grid).resize((w, h), Image.Resampling.BICUBIC))


def mix(a, b, f):
    return tuple(round(i*(1-f) + j*f) for i, j in zip(a, b))


def ellipse(d, x, y, rx, ry, color):
    d.ellipse((x-rx, y-ry, x+rx, y+ry), fill=color)


def curve(start, *cubics, steps=28):
    pts = [start]
    for a, b, c, d, e, f in cubics:
        x, y = pts[-1]
        for i in range(1, steps + 1):
            t = i / steps
            s = 1-t
            pts.append((s**3*x + 3*s*s*t*a + 3*s*t*t*c + t**3*e,
                        s**3*y + 3*s*s*t*b + 3*s*t*t*d + t**3*f))
    return pts


def arc(x, y, a, b, start=0, stop=TAU, steps=64):
    return [(x + a*cos(t), y + b*sin(t)) for t in
            (start + (stop-start)*i/steps for i in range(steps+1))]


def local(points, x, y, k=1, angle=0):
    c, s = k*cos(angle), k*sin(angle)
    return [(x + c*u - s*v, y + s*u + c*v) for u, v in points]


def strip(d, pts, widths, color):
    """A brush laid along a trajectory with independent pressure at each sample."""
    a, b = [], []
    for i, ((x, y), width) in enumerate(zip(pts, widths)):
        u, v = pts[max(0, i-1)]
        m, n = pts[min(len(pts)-1, i+1)]
        dx, dy = m-u, n-v
        scale = width * .5 / max(.001, hypot(dx, dy))
        a.append((x - dy*scale, y + dx*scale))
        b.append((x + dy*scale, y - dx*scale))
    d.polygon(a + b[::-1], fill=color)


@lru_cache(maxsize=48)
def font(name, size):
    if name in (SANS, BOLD):
        # Noto CJK bundles JP, KR and SC in that order.
        try:
            return ImageFont.truetype(name, size, index=2)
        except OSError:
            pass
    return ImageFont.truetype(name, size)


def glyph(text, face, size):
    f = font(face, size)
    l, t, r, b = f.getbbox(text)
    mask = Image.new('L', (r-l+16, b-t+16))
    ImageDraw.Draw(mask).text((8-l, 8-t), text, font=f, fill=255)
    return mask.crop(mask.getbbox())


def letter(ch, w, h, degrees=0):
    m = glyph(ch, BRUSH, 820).resize((w, h), Image.Resampling.LANCZOS)
    return m.rotate(degrees, Image.Resampling.BICUBIC, expand=True) if degrees else m


def stamp(im, m, x, y, color):
    left, top = round(x - m.width/2), round(y - m.height/2)
    im.paste(color, (left, top, left + m.width, top + m.height), m)


def text(im, string, x, y, size, color, face=SANS, left=False, maxw=None):
    m = glyph(string, face, size)
    if maxw and m.width > maxw:
        m = m.resize((maxw, round(m.height * maxw/m.width)), Image.Resampling.LANCZOS)
    stamp(im, m, x + m.width/2 if left else x, y, color)


# Slate. Loose powder, wiped chalk, new pigment and surface tooth are separate.
# Nothing in these textures assumes a particular lighting direction.
SLATE = (31, 57, 51)
CREAM = (255, 244, 205)
GOLD = (255, 201, 91)
PINK = (255, 147, 159)
RED = (250, 103, 86)
BLUE = (139, 210, 246)
MINT = (131, 231, 204)
LILAC = (211, 178, 235)


def wiped_board():
    w, h = BOARD
    eraser = Image.new('L', BOARD, 128)
    e = ImageDraw.Draw(eraser)
    # Curved passes, each with a set of embedded streaks and a ridge of dust.
    for i in range(115):
        x, y = U(-100, w+100), U(-80, h+80)
        a = U(-.26, .26) if i % 4 else U(-1.55, 1.55)
        length, breadth = U(245, 1120), U(55, 142)
        sag, sway = U(-108, 108), U(-28, 28)
        pts = local([(length*(t-.5), sag*(4*t*(1-t)) + sway*sin(TAU*t))
                     for t in (j/36 for j in range(37))], x, y, 1, a)
        tone = R.randint(89, 174)
        e.line(pts, tone, round(breadth), joint='curve')
        for j in range(23):
            off = U(-.55, .55)*breadth if j else breadth*.51
            v = R.randint(-20, 22) if j else 36
            dx, dy = -sin(a)*off, cos(a)*off
            e.line([(u+dx, z+dy) for u, z in pts[R.randrange(7):R.randrange(29, 38)]],
                   tone + v, R.randint(1, 6))
    wipe = np.asarray(eraser.filter(ImageFilter.GaussianBlur(6)), dtype=np.float32)-128
    wipe = .073*wipe + .034*(np.asarray(eraser, dtype=np.float32)-128)
    wipe += 3.4*field(w, h, 250, 155) + 1.8*field(w, h, 68, 57)
    wipe += 1.0*field(w, h, 36, 4) + 1.2*field(w, h, 10, 13)
    wipe += .85*field(w, h, 3) + 2.6*N.standard_normal((h, w), dtype=np.float32)
    wipe += np.exp((np.arange(h, dtype=np.float32)[:, None]-h)/32)*4.0
    hue = field(w, h, 420, 220)
    out = np.empty((h, w, 3), dtype=np.uint8)
    for i, base in enumerate(SLATE):
        out[:, :, i] = np.clip(base + wipe*(1.07, 1, .98)[i] + hue*(.25, 1.9, 1)[i], 6, 110)
    im = Image.fromarray(out)
    d = ImageDraw.Draw(im, 'RGBA')
    for i in range(625):
        x, y = U(0, w), U(0, h)
        a, length = U(-pi, pi), min(222, 4 + R.expovariate(.030))
        dx, dy = cos(a)*length, sin(a)*length
        c = R.choice(((199, 214, 202, 17), (4, 18, 12, 44), (168, 183, 173, 12)))
        d.line([(x, y), (x+.55*dx+U(-2, 2), y+.55*dy), (x+dx, y+dy)], c)
    for _ in range(8800):
        x = U(0, w)
        y = U(0, h) if R.random() < .82 else h - R.expovariate(.018)
        d.point((x, y), (228, 225, 201, R.randint(9, 65)))
    return im


def rough_sample(w, h, magnitude):
    yy, xx = np.ogrid[:h, :w]
    def shift():
        return magnitude*(field(w, h, 27) + .54*field(w, h, 6) + .28*field(w, h, 1))
    return (np.clip(yy + np.rint(shift()).astype(np.int32), 0, h-1),
            np.clip(xx + np.rint(shift()).astype(np.int32), 0, w-1))


def chalk_letter(im, ch, x, y, w, h, tilt, upper, lower, side):
    # Pigment rubbed in short slanted swaths inside a freehand outline.
    raw = letter(ch, w, h, tilt)
    w, h = raw.size
    m = Image.fromarray(np.asarray(raw)[rough_sample(w, h, 1.45)])
    under = m.filter(ImageFilter.GaussianBlur(1.35))
    stamp(im, under.point(lambda x: x*.54), x+10, y+13, side)
    stamp(im, under.point(lambda x: x*.64), x+5, y+7, side)
    yy, xx = np.mgrid[:h, :w].astype(np.float32)
    t = np.clip(1.18*yy/h - .08 + .07*field(w, h, 55) + .04*field(w, h, 16), 0, 1)
    oblique = yy + U(.38, .69)*xx + 7*np.sin(xx/89) + 2*field(w, h, 64)
    band = N.normal(0, 1, 4*(w+h)).astype(np.float32)
    strokes = 3.7*band[np.rint(oblique).astype(int)] + 4.8*band[np.floor(oblique/13).astype(int)]
    strokes += 5.2*field(w, h, 11, 8) + 4*field(w, h, 3)
    edge = ImageChops.subtract(m, ImageChops.offset(m, 3, 4)).filter(ImageFilter.GaussianBlur(1))
    strokes += np.asarray(edge, dtype=np.float32)*.13
    paint = np.stack([a + (b-a)*t + strokes for a, b in zip(upper, lower)], axis=2)
    stamp(im, m, x, y, rgb(paint))


def rub_in(drawing, board):
    w, h = BOARD
    # A little loose powder lies outside each line. Warp the pigment by the
    # tooth before deposition; leave bare areas of the slate undisturbed.
    powder = np.asarray(drawing.filter(ImageFilter.GaussianBlur(6.5)))
    soft = np.asarray(drawing.filter(ImageFilter.GaussianBlur(1.1)))
    paint = np.asarray(drawing)
    bg = np.asarray(board)
    out = np.empty_like(bg)
    density = field(w, h, 38)*.037 + field(w, h, 5)*.064 + field(w, h, 2)*.066
    density += .866 + N.standard_normal((h, w), dtype=np.float32)*.152
    density -= np.maximum(0, N.random((h, w), dtype=np.float32)-.931)*7.7
    np.clip(density, .12, .967, out=density)
    delta = .42*field(w, h, 4) + .56*field(w, h, 1)
    delta_y = .42*field(w, h, 4) + .56*field(w, h, 1)
    for j in range(0, h, 125):
        end = min(h, j+125)
        s = slice(j, end)
        yy, xx = np.ogrid[j:end, :w]
        iy = np.clip(yy + np.rint(delta_y[s]).astype(np.int32), 0, h-1)
        ix = np.clip(xx + np.rint(delta[s]).astype(np.int32), 0, w-1)
        marks = paint[iy, ix].astype(np.float32) - np.array(SLATE, dtype=np.float32)
        weight = np.clip(marks.max(axis=2)/120, 0, 1)
        for k, value in enumerate(SLATE):
            base = bg[s, :, k].astype(np.float32)
            c = base + density[s]*(marks[:, :, k] - .53*weight*(base-value))
            c += .082*(soft[s, :, k].astype(np.float32)-value)
            c += .039*(powder[s, :, k].astype(np.float32)-value)
            out[s, :, k] = np.clip(c, 0, 255)
    return Image.fromarray(out)


class Chalk:
    def __init__(self):
        self.im = Image.new('RGB', BOARD, SLATE)
        self.d = ImageDraw.Draw(self.im, 'RGBA')

    def line(self, pts, color, width=5, alpha=245, taper=.26):
        # Small pressure fluctuations and a faint second pass of the stick.
        p = []
        for (x, y), (u, v) in zip(pts, pts[1:]):
            n = max(1, int(hypot(x-u, y-v)/6))
            p.extend((x+(u-x)*j/n, y+(v-y)*j/n) for j in range(n))
        p.append(pts[-1])
        jitter = min(1.35, width*.135)
        p = [(x+U(-jitter, jitter), y+U(-jitter, jitter)) for x, y in p]
        if len(p) < 3 or width < 2.7:
            self.d.line(p, color+(alpha,), max(1, round(width)))
            return
        sizes = [width*U(.83, 1.13)*(1-taper + taper*sin(pi*j/(len(p)-1)))
                 for j in range(len(p))]
        self.d.line(p, color+(alpha//4,), round(width*1.36), joint='curve')
        strip(self.d, p, sizes, color+(alpha,))
        if width > 5:
            dx, dy = U(-.4, .4)*width, U(-.4, .4)*width
            self.d.line([(x+dx, y+dy) for x, y in p], mix(color, CREAM, .45)+(86,), 2)

    def fleck(self, x, y, color, radius, alpha=232):
        ellipse(self.d, x, y, radius, radius*U(.7, 1.22), color+(alpha,))

    def star(self, x, y, r, color, angle=0, five=False):
        n = 5 if five else 4
        p = []
        for i in range(2*n):
            t = angle + pi*i/n - pi/2
            a = r*(U(.88, 1.10) if not i % 2 else (.47 if five else .24))
            p.append((x + a*cos(t)*(.98 if five else .76), y + a*sin(t)))
        self.d.polygon(p, color+(49 if five else 185,))
        self.line(p + p[:1], color, max(2.3, r*.146), 236, .15)

    def year(self):
        two = curve((3, 29), (20, -11, 69, -4, 58, 28), (54, 48, 19, 67, 2, 89),
                    (12, 87, 43, 85, 64, 88))
        zero = curve((40, 3), (8, 6, -8, 90, 21, 91), (56, 94, 80, -4, 38, 4))
        seven = curve((0, 8), (24, 5, 51, 4, 67, 4), (51, 26, 31, 58, 23, 95))
        for p, (x, y, k, angle) in zip([two, zero, two, seven],
                [(1860, 176, 1.1, -.10), (1956, 164, 1.11, -.04),
                 (2056, 163, 1.12, .022), (2157, 165, 1.12, .06)]):
            self.line(local(p, x+3, y+3, k, angle), GOLD, 13, 138)
            self.line(local(p, x, y, k, angle), CREAM, 10.7, 251)
        for sign in (-1, 1):
            x = 2045 + 236*sign
            self.star(x, 222, 16, GOLD, .05*sign)
            for j in (-1, 0, 1):
                self.line([(x + 30*sign, 222+j*10),
                           (x + (88 if j else 122)*sign, 222+j*29)], GOLD, 4.8, 208, .69)

    def firework(self, x, y, r, colors, rays):
        # Separate trails, curved by gravity and broken up towards their tips.
        for layer, (span, count) in enumerate(((1, rays), (.57, int(rays*.63)))):
            phase = U(0, .8)
            for i in range(count):
                a = phase + TAU*(i+U(-.23, .23))/count
                dx = r*span*U(.80, 1.12)*cos(a)
                dy = r*span*U(.78, 1.03)*sin(a)
                bend, fall = U(-.095, .095)*r, U(.1, .24)*r*span
                c = R.choice(colors[:2] if not layer else colors[1:])
                def pos(t):
                    return (x + dx*t + bend*t*(1-t)*3,
                            y + dy*t - fall*t*(1.22-t))
                a0, a1 = U(.12, .29), U(.52, .78)
                width = U(.017, .032)*r
                self.line([pos(a0+(a1-a0)*j/15) for j in range(16)], c, width, 219, .68)
                t = a1 + U(.035, .10)
                self.line([pos(t), pos(t+U(.035, .13))], c, width*1.1, 221)
                for _ in range(R.randint(1, 4)):
                    u, v = pos(U(.91, 1.15))
                    self.fleck(u+U(-4, 4), v+U(-4, 4), c, max(1.3, U(.008, .019)*r))
                if i % 7 == 2:
                    self.star(*pos(1.18), r*U(.035, .063), R.choice(colors), .19)
        for _ in range(rays*2):
            t, a = U(.02, .20)*r, U(0, TAU)
            self.fleck(x+t*cos(a), y+t*sin(a), R.choice(colors), U(1.3, 3.0))
        self.star(x, y, r*.082, CREAM)

    def blossom_branch(self):
        paths = [([(0, 365), (75, 290), (151, 265), (192, 219), (293, 199),
                   (363, 152), (446, 138)], 14),
                 ([(90, 284), (95, 212), (64, 166), (62, 128)], 7),
                 ([(179, 231), (171, 184), (193, 143)], 5),
                 ([(280, 202), (362, 215), (426, 191), (478, 196)], 6),
                 ([(120, 279), (165, 280), (202, 267)], 4),
                 ([(363, 153), (378, 118)], 4)]
        for p, width in paths:
            self.line(p, (194, 136, 102), width, 212, .32)
            self.line([(x, y-3) for x, y in p], (243, 208, 159), width*.24, 203)
        for x, y, r in [(64, 158, 25), (89, 208, 18), (162, 257, 21), (188, 154, 13),
                        (217, 205, 29), (302, 188, 14), (340, 216, 20), (388, 143, 22),
                        (421, 195, 15), (469, 194, 8), (122, 294, 10)]:
            a = U(0, TAU)
            for i in range(5):
                a += TAU/5
                c = R.choice([PINK, RED, (255, 191, 179)])
                u, v = x+.58*r*cos(a), y+.58*r*sin(a)
                ellipse(self.d, u, v, r*.44, r*.46, c+(172,))
                self.line(arc(u, v, .44*r, .46*r, a-2, a+2, 12), c, 3.4)
            for i in range(7):
                self.fleck(x+U(-.28, .28)*r, y+U(-.28, .28)*r, GOLD, 1.9)

    def lantern(self, x, y, k):
        def p(pts):
            return local(pts, x, y, k, -.051)
        def line(pts, c, w, a=245):
            self.line(p(pts), c, w*k, a)
        line([(0, -269), (0, -126)], RED, 5)
        line([(3, -264), (4, -125)], GOLD, 1.8)
        body = arc(0, 0, 146, 114)
        self.d.polygon(p(body), (220, 73, 59, 178))
        for j in range(-53, 54):
            u = j/54
            c = mix((222, 70, 64), (255, 147, 89), (1-u*u)**1.8)
            q = [(u*144*cos(t), 112*sin(t)) for t in (i*.057 for i in range(-20, 21))]
            line(q, c, U(3, 6), R.randint(97, 163))
        line(body, (255, 134, 99), 7)
        for i in (-1, -.62, -.22, .22, .62, 1):
            q = curve((i*64, -99), (i*169, -73, i*170, 75, i*61, 101))
            line(q, (177, 64, 51), 7, 170)
            line([(u-3, v) for u, v in q], (255, 188, 111), 3.4, 226)
        for s in (-1, 1):
            cap = [(-63, s*98), (63, s*98), (53, s*124), (-54, s*124)]
            self.d.polygon(p(cap), (207, 89, 60, 255))
            line(cap+cap[:1], GOLD, 6)
            line([(-53, s*112), (52, s*112)], CREAM, 2.6)
            for i in range(-4, 5):
                line([(i*11, s*101), (i*11, s*108)], CREAM, 2.4)
        line([(0, 125), (0, 159)], GOLD, 5.3)
        line(arc(0, 153, 11, 11), RED, 9)
        line([(-13, 174), (0, 162), (13, 174), (0, 191), (-13, 174)], GOLD, 6)
        for i in range(-10, 11):
            line(curve((i*1.15, 193), (i*2, 214, i*1.8-12, 252,
                                       i*2.65-19, U(285, 304))),
                 R.choice([RED, RED, GOLD, (255, 132, 70)]), 3.5, 207)
        line([(-12, 196), (13, 196)], GOLD, 6)

    def balloons(self):
        bunch = [(3702, 432, .92, -.36, MINT), (3942, 405, .85, .32, GOLD),
                 (3821, 314, 1.05, .08, (255, 132, 139))]
        for x, y, k, t, c in bunch:
            start = local([(0, 154)], x, y, k, t)[0]
            self.line(curve(start, (start[0]+U(-28, 28), start[1]+60,
                                    3828, 648, 3847, 714),
                            (3854, 767, 3950+U(-70, 50), 768, 3880+U(-45, 35), U(840, 891))),
                      mix(c, CREAM, .33), 3.3, 221)
        for x, y, k, t, c in bunch:
            def p(q):
                return local(q, x, y, k, t)
            body = curve((0, 143), (-33, 134, -104, 63, -101, -18),
                         (-96, -155, 97, -150, 102, -20), (107, 56, 45, 125, 0, 143))
            self.d.polygon(p(body), mix(SLATE, c, .48)+(255,))
            for _ in range(94):
                u = U(-.94, .94)
                a = (1-u*u)**.55
                q = curve((u*93, 7-107*a), (u*102-6, -7, u*95-24, 36, u*68-14, 19+92*a))
                self.line(p(q), c, U(3, 9), R.randint(18, 52))
            self.line(p(body), c, 7.1)
            self.line(p([(0, 139), (-12, 156), (10, 157), (0, 139)]), c, 6)
            self.line(p(curve((-72, -21), (-69, -51, -57, -67, -31, -78))), CREAM, 9, 234)
            self.line(p(curve((19, 110), (48, 88, 67, 60, 76, 31))), c, 5, 202)
            self.fleck(*p([(-72, -4)])[0], CREAM, 4.8)
        for s in (-1, 1):
            self.line(curve((3849, 713), (3849+61*s, 637, 3849+91*s, 733, 3849, 713),
                            (3849+35*s, 732, 3849+4*s, 754, 3849+43*s, 775)), PINK, 7.2)
        self.fleck(3849, 713, GOLD, 9)

    def streamer(self, p, c, width, freq):
        a = 0
        for i in range(1, len(p)):
            if i == len(p)-1 or i*freq//len(p) != (i+1)*freq//len(p):
                q = p[a:i+1]
                if len(q) > 1:
                    sizes = [width*(.09+.91*sin(pi*j/(len(q)-1)))*U(.88, 1.12)
                             for j in range(len(q))]
                    strip(self.d, q, sizes, c+(182 if not a else 152,))
                    self.line([(x, y-.4*b) for (x, y), b in zip(q, sizes)],
                              mix(c, CREAM, .36), 3.3, 221)
                c = mix(c, CREAM if (i*freq//len(p)) % 2 == 0 else RED, .26)
                a = i


def blackboard():
    seed(0)
    c = Chalk()
    c.blossom_branch()
    c.lantern(255, 480, 1.0)
    c.firework(726, 367, 201, [GOLD, (255, 157, 114), CREAM, PINK], 28)
    c.firework(527, 566, 103, [MINT, BLUE, CREAM], 17)
    c.firework(3370, 376, 205, [PINK, GOLD, CREAM, LILAC], 27)
    c.firework(3547, 650, 114, [BLUE, MINT, GOLD], 18)
    c.balloons()
    c.streamer(curve((389, 782), (521, 856, 663, 652, 711, 723),
                     (753, 798, 600, 812, 667, 742), (762, 649, 865, 888, 1063, 807)),
               GOLD, 16, 5)
    c.streamer(curve((2984, 846), (3144, 865, 3237, 641, 3291, 719),
                     (3338, 783, 3203, 800, 3253, 731),
                     (3331, 634, 3390, 923, 3687, 776)), PINK, 17, 5)
    stars = [(107, 681, 28, CREAM), (444, 333, 31, GOLD), (736, 630, 24, CREAM),
             (906, 581, 42, GOLD), (1027, 230, 28, MINT), (1166, 853, 22, PINK),
             (1501, 258, 17, CREAM), (1587, 789, 20, GOLD), (2702, 213, 25, CREAM),
             (3098, 245, 19, MINT), (3138, 607, 38, GOLD), (3361, 622, 17, CREAM),
             (3628, 166, 23, BLUE), (3723, 690, 26, GOLD), (4022, 628, 18, PINK)]
    for i, (x, y, radius, color) in enumerate(stars):
        c.star(x, y, radius, color, U(-.35, .35), i % 3 == 0)
        for _ in range(3):
            a, r = U(0, TAU), U(1.4, 2.4)*radius
            c.fleck(x + r*cos(a), y + r*sin(a), color, U(1.5, 3))
    for _ in range(79):
        x = R.choice([U(63, 951), U(3139, 4037)])
        y = U(145, 876)
        if ((x < 406 and y < 769) or (x > 3595 and y < 608) or
                hypot(x-726, y-360) < 195 or hypot(x-3370, y-369) < 197):
            continue
        col = R.choice([GOLD, PINK, BLUE, MINT, CREAM])
        if R.random() < .63:
            c.fleck(x, y, col, U(2, 5))
        else:
            c.line(local([(-2, -10), (2, 0), (1, 10)], x, y, U(.53, 1.13), U(-1, 1)),
                   col, U(4, 8), 225)
    c.year()
    for spec in [
        ('元', 1246, 550, 495, 468, 5, (255, 247, 176), (255, 185, 86), (234, 127, 69)),
        ('旦', 1775, 548, 462, 422, 2, (255, 211, 184), (253, 130, 125), (222, 89, 102)),
        ('快', 2296, 558, 492, 501, -2, (207, 250, 222), (102, 214, 207), (76, 153, 190)),
        ('乐', 2838, 547, 502, 508, -5, (255, 243, 171), (255, 169, 99), (232, 111, 80))]:
        chalk_letter(c.im, *spec)
    return rub_in(c.im, wiped_board())


# Printed sheets. The grain is in the ink and the paper, not baked-in lighting.
def paper(im, fibrous=False):
    w, h = im.size
    grain = field(w, h, 5)*.75 + field(w, h, 1)*1.72 + field(w, h, 91)*.66
    if fibrous:
        grain += field(w, h, 38, 1.3)*.84 + field(w, h, 2, 15)*.68 + field(w, h, 19)*.76
    out = np.asarray(im).copy()
    for k in range(3):
        out[:, :, k] = np.clip(out[:, :, k] + grain, 0, 255)
    im = Image.fromarray(out)
    d = ImageDraw.Draw(im, 'RGBA')
    for _ in range(4500 if fibrous else 900):
        x, y, a = U(0, w), U(0, h), U(0, pi)
        t = min(39, R.expovariate(.104))
        d.line((x, y, x+t*cos(a), y+t*sin(a)), R.choice([(125, 100, 62, 14), (255, 250, 231, 21)]))
    return im


def gold_burst(d, x, y, r, tint):
    for i in range(38):
        a = TAU*i/38
        t = r*U(.73, 1.04)
        dx, dy = t*cos(a), t*sin(a)
        d.line([(x+.15*dx, y+.15*dy), (x+.75*dx, y+.75*dy)], tint+(149,), 3)
        d.line([(x+.82*dx, y+.82*dy), (x+.94*dx, y+.94*dy)], tint+(196,), 5)
        ellipse(d, x+dx, y+dy, 4, 4, tint+(215,))
        if i % 2 == 0:
            u, v = x+1.13*dx, y+1.13*dy
            d.polygon([(u-7, v), (u, v-13), (u+7, v), (u, v+13)], tint+(224,))


def print_lantern(d, x, y, s):
    gold, maroon = (255, 208, 117), (145, 31, 37)
    d.line((x, 0, x, y), gold, 4)
    def p(q):
        return local(q, x, y, s)
    for i in range(-12, 13):
        d.line(p([(0, 110), (.72*i, 190), (1.45*i, 296-abs(i)*.6)]), gold+(189,), 2)
    for i in (146, 184):
        ellipse(d, x, y+s*i, s*11, s*11, maroon)
        d.line(p(arc(0, i, 11, 11)), gold, 3)
    d.polygon(p(arc(0, 0, 156, 115)), (205, 49, 41))
    for i in range(9, 0, -1):
        d.polygon(p(arc(0, 0, i*16, 113)), mix((253, 116, 60), (213, 49, 41), i/10))
    d.line(p(arc(0, 0, 156, 115)), gold, 4)
    for j in range(-3, 4):
        d.line(p(curve((15*j, -101), (51*j, -70, 51*j, 70, 15*j, 101))), gold+(181,), 3)
    for sign in (-1, 1):
        d.polygon(p([(-68, 103*sign), (68, 103*sign), (59, 130*sign), (-59, 130*sign)]), gold)
        d.line(p([(-58, 121*sign), (58, 121*sign)]), maroon, 3)


def gala():
    seed(1)
    w, h = PRINT
    y, x = np.ogrid[:h, :w]
    f = np.clip((y/h)**1.28 + .14*((x-748)/752)**2, 0, 1).astype(np.float32)
    red = (224, 65, 45)
    wine = (154, 30, 43)
    im = rgb(np.stack([a + (b-a)*f for a, b in zip(red, wine)], axis=2))
    d = ImageDraw.Draw(im, 'RGBA')
    cream, gold = (255, 242, 204), (255, 202, 115)
    gold_burst(d, 1328, 220, 250, gold)
    gold_burst(d, 78, 1140, 225, gold)
    print_lantern(d, 158, 294, .94)
    print_lantern(d, 374, 127, .47)
    for _ in range(65):
        x, y = U(20, w-20), U(255, 1700)
        if 280 < x < 1250 or (y < 660 and x < 315):
            continue
        a = U(2, 8)
        d.polygon(local([(-a, 0), (0, -1.8*a), (a, 0), (0, 1.8*a)], x, y, 1, U(-.8, .8)),
                  gold+(R.randint(105, 235),))
    # Layered folded silk occupies only the foot of the poster.
    for start, seg1, seg2, col in [
        ((-5, 1678), (327, 2041, 609, 2071, 922, 1942), (1197, 1829, 1372, 1741, 1525, 1618), (195, 49, 38)),
        ((-5, 1862), (535, 2230, 992, 1750, 1282, 1838), (1399, 1874, 1487, 1920, 1525, 1967), (234, 83, 45)),
        ((-5, 1899), (395, 1720, 725, 2157, 1134, 2010), (1342, 1935, 1417, 1862, 1525, 1811), (211, 50, 34)),
        ((-5, 1962), (527, 1964, 574, 2295, 1103, 2083), (1324, 1997, 1418, 1991, 1525, 2030), (161, 36, 39))]:
        q = curve(start, seg1, seg2, steps=110)
        d.polygon(q+[(w+5, h+5), (-5, h+5)], col)
        for j in range(7):
            d.line([(u, v+j*(5+7*u/w)) for u, v in q], gold+(210 if not j else 71,), 4 if not j else 2)
    text(im, '2027', 761, 218, 155, gold, BOLD)
    for ch, x, y, a, b, deg in [('元', 540, 578, 439, 399, 7), ('旦', 1017, 548, 407, 378, 3),
                               ('晚', 506, 1046, 438, 421, 3), ('会', 1005, 1001, 484, 457, -3)]:
        m = letter(ch, a, b, deg)
        stamp(im, m, x+7, y+10, (154, 36, 32))
        stamp(im, m, x, y, cream)
    for x1, x2 in [(277, 483), (1037, 1243)]:
        d.line((x1, 1394, x2, 1394), gold, 3)
    text(im, '校园文艺汇演', 760, 1393, 71, gold, BOLD)
    text(im, '2026.12.31  18:00', 760, 1555, 93, cream, BOLD)
    text(im, '地点：学校礼堂', 760, 1684, 53, cream)
    return paper(im)


def bird(d, x, y, k, tilt, color):
    for s in (-1, 1):
        q = curve((0, 1), (s*7, -12, s*17, -14, s*31, U(-15, -3)), steps=12)
        strip(d, local(q, x, y, k, tilt), [k*(.4+4.0*(1-i/12)) for i in range(13)], color)


def school(d, w, h):
    # Low illustrated vista: rows of teaching rooms, shaded galleries, trees.
    for slope, col, a in [(1746, (199, 222, 207), .7), (1806, (154, 202, 188), 3.1)]:
        pts = [(i, slope+58*sin(i/290+a) + 19*sin(i/89+a)) for i in range(-5, w+10, 5)]
        d.polygon(pts+[(w, h), (0, h)], col)
    for i in range(92):
        x, y = U(-50, w+50), U(1770, 1870)
        ellipse(d, x, y, U(18, 65), U(31, 91), R.choice([(114, 175, 153), (141, 192, 171), (109, 168, 153)]))
    roof, shade, wall = (46, 104, 103), (111, 155, 152), (255, 244, 211)
    for l, r, y in [(171, 763, 1767), (759, 1349, 1767), (538, 982, 1716)]:
        d.rectangle((l, y, r, 2040), wall)
        d.rectangle((l, y, r, y+19), (215, 201, 157))
        d.polygon([(l-26, y+3), (l+11, y-24), (r-11, y-24), (r+26, y+3)], roof)
        for yy in range(y+36, 1996, 66):
            for xx in range(l+22, r-34, 56):
                d.rectangle((xx, yy, xx+32, yy+38), shade)
                d.line((xx+16, yy, xx+16, yy+38), wall, 3)
                d.line((xx, yy+12, xx+32, yy+12), wall, 3)
            d.rectangle((l-4, yy+44, r+4, yy+50), (211, 179, 122))
    d.rectangle((658, 1672, 862, 2040), (231, 179, 107))
    d.polygon([(620, 1681), (760, 1617), (900, 1681)], roof)
    d.polygon([(652, 1681), (760, 1637), (868, 1681)], (231, 179, 107))
    ellipse(d, 760, 1716, 46, 46, roof)
    ellipse(d, 760, 1716, 39, 39, wall)
    d.line([(740, 1703), (760, 1716), (773, 1694)], roof, 5)
    for x in [670, 706, 797, 833]:
        d.rectangle((x, 1790, x+15, 1998), wall)
    d.rectangle((735, 1790, 785, 1998), roof)
    for i in range(52):
        x = U(-90, w+95)
        y = U(1957, 2010) - (100 if x < 187 or x > 1330 else 0)
        r = U(33, 90)
        col = R.choice([(53, 126, 109), (89, 155, 118), (69, 138, 119), (158, 183, 105)])
        d.rectangle((x-5, y, x+5, 2120), roof)
        for _ in range(5):
            ellipse(d, x+U(-.6, .6)*r, y+U(-.8, .2)*r, .62*r, .83*r, col)
        d.line([(x, y-r*.64), (x, y+r*.7)], roof+(135,), 4)
        d.line([(x, y+r*.2), (x+r*.45, y-r*.38)], roof+(135,), 3)
    for y, c, a in [(2030, (172, 193, 118), 2), (2078, (100, 161, 125), 0), (2145, (52, 123, 107), 4)]:
        pts = [(i, y + 45*sin(i/390+a)) for i in range(-10, w+20, 10)]
        d.polygon(pts+[(w, h+10), (0, h+10)], c)


def notice():
    seed(2)
    w, h = PRINT
    im = Image.new('RGB', PRINT, (249, 246, 230))
    d = ImageDraw.Draw(im, 'RGBA')
    teal, amber = (38, 101, 98), (214, 139, 61)
    d.polygon(curve((0, 384), (394, 170, 730, 525, 1520, 253))+[(w, 0), (0, 0)], (228, 240, 225))
    ellipse(d, 1282, 209, 115, 115, (247, 197, 112))
    for x, y, k in [(1199, 123, .72), (1318, 259, 1.20), (1415, 173, .62), (1259, 284, .55)]:
        bird(d, x, y, k, -.13, teal)
    for i, ch in enumerate('班级公约'):
        stamp(im, letter(ch, 214, 213, [4, 0, 1, -3][i]), 327+i*237, 245+[-5, 4, -6, 3][i], teal)
    d.line((165, 427, 1355, 427), (151, 180, 154), 3)
    d.line((165, 427, 363, 427), amber, 8)
    items = [('勤学善思', '课前备好学具，课堂专心听讲，遇到疑问主动提问。'),
             ('尊重他人', '发言先举手，耐心听完同学的意见。'),
             ('诚实守信', '独立完成作业，答应别人的事认真做到。'),
             ('团结友爱', '主动帮助有困难的同学，遇到分歧好好商量。'),
             ('爱护环境', '认真做好值日，离开座位时摆齐桌椅。'),
             ('安全有序', '上下楼梯靠右走，课间不在走廊追逐打闹。')]
    for i, (title, explanation) in enumerate(items):
        y = 547 + 179*i
        ellipse(d, 220, y+7, 49, 49, amber)
        text(im, '一二三四五六'[i], 220, y+7, 56, (255, 251, 225), BOLD)
        text(im, title, 323, y, 65, teal, BOLD, True)
        text(im, explanation, 324, y+79, 44, (57, 73, 70), SANS, True, 1050)
    school(d, w, h)
    return paper(im)


# Mountain scroll: receding ink washes, broken rock strokes and moss dots.
# Empty paper between successive slopes forms the mist.
def deposit(im, mask, color, y=0):
    w, h = mask.size
    im.paste(color, (0, y, w, y+h), mask)


def mountains(im, anchors, depth, value, tint, rugged=1, detail=True):
    w, h = im.size
    x = np.arange(w, dtype=np.float32)
    line = np.interp(x, *zip(*anchors)).astype(np.float32)
    for scale, strength in [(52, 20), (18, 8), (7, 4.2), (2.3, 1.8)]:
        line += field(w, 1, scale, 1)[0]*strength*rugged
    top = max(0, int(line.min())-65)
    ny = min(h-top, int(line.max()+1.32*depth)-top)
    y = np.arange(top, top+ny, dtype=np.float32)[:, None]
    # Slow sideways drift and narrow dragged filaments in the wet wash.
    drift = field(w, ny, 105, 135)*24 + field(w, ny, 27, 62)*4.0
    ix = np.clip(np.rint(x + drift + (y-top)*.17), 0, w-1).astype(np.int32)
    z = (y-line)/depth
    grain = field(w, ny, 12, 27)*.077 + field(w, ny, 2)*.052
    folds = (field(w, ny, 44, 148)*.20 + field(w, ny, 8, 85)*.106 +
             field(w, ny, 2, 33)*.068)[np.arange(ny)[:, None], ix]
    wet = field(w, ny, 130, 37)
    haze = np.clip(1.08 - z + .13*wet + .105*field(w, ny, 227, 81), 0, 1)
    body = np.clip((y-line + 3 + 2.2*field(w, ny, 6))/7, 0, 1)
    body *= np.clip(.71 + folds + grain + .13*field(w, ny, 78, 76), .06, 1.15)*haze
    # A darker granulated tide line where the brush first touched the paper.
    body += .22*np.exp(-np.abs(y-line)/5)
    m = rgb(value*body)
    deposit(im, m.filter(ImageFilter.GaussianBlur(3.3)), tint, top)
    deposit(im, m.point(lambda x: x*.58), tint, top)
    if not detail:
        return line
    d = ImageDraw.Draw(im, 'RGBA')
    # Broken axe-cut strokes start on projecting rock faces, not in the sky.
    for _ in range(195):
        xx = R.randrange(w)
        yy = line[xx].item() + U(2, .42*depth)
        length = depth*U(.062, .48)
        sign = 1 if line[min(w-1, xx+33)] > line[max(0, xx-33)] else -1
        vx = sign*length*U(.13, .72)
        for _ in range(R.randint(2, 7)):
            ox, oy = U(-15, 15), U(0, length*.25)
            q = []
            for j in range(R.randint(5, 12)):
                t = j/11
                a = xx + ox + vx*(t + .085*sin(9*t)) + U(-2, 2)
                b = yy + oy + length*t + U(-2, 2)
                if 0 <= a < w and b >= line[int(a)]-2:
                    q.append((a, b))
            if len(q) > 2:
                widths = [U(1, 6.8)*(1-.86*j/len(q)) for j in range(len(q))]
                strip(d, q, widths, tint+(round(value*U(.041, .225)),))
    for _ in range(124):
        xx = R.randrange(w)
        yy = line[xx].item() + U(2, 55)
        for _ in range(R.randint(4, 18)):
            a, b = xx+R.gauss(0, 13), yy+R.gauss(0, 6)
            r = U(.8, 4.9)
            ellipse(d, a, b, r, r*U(.49, 1.22), tint+(round(value*U(.21, .72)),))
    return line


def pine(d, x, y, size, lean, ink):
    # Crooked trunk with horizontal boughs. Radiating dry strokes are grouped
    # into flat pads rather than forming a triangular fir silhouette.
    q = [(x, y)]
    for j in range(1, 11):
        t = j/10
        q.append((x + size*(lean*t + .061*sin(t*8) + U(-.018, .018)),
                  y - size*(t + U(-.019, .019))))
    strip(d, q, [max(1, size*.072*(1-.95*j/10)*U(.71, 1.09)) for j in range(11)], ink)
    if size > 125:
        for _ in range(6):
            f = U(-.026, .026)
            d.line([(a+size*f*(1-j/11), b) for j, (a, b) in enumerate(q[:8])],
                   (216, 211, 189, R.randint(48, 130)), R.randint(1, 3))
    for j in range(4, 11):
        u, v = q[j]
        side = -1 if j % 2 else 1
        span = size*U(.28, .47)*(1.33-j*.086)
        if j == 10:
            span *= .35
        endx, endy = u + side*span, v - U(.04, .15)*size
        bough = curve((u, v), (u+side*span*.32, v+size*.06, endx, v, endx, endy), steps=9)
        strip(d, bough, [max(1, size*.024*(1-.91*k/9)) for k in range(10)], ink)
        for k in (4, 7, 9):
            a, b = bough[k]
            m, n = a + U(-.11, .11)*size, b - U(.014, .099)*size
            d.line([(a, b), (m, n)], ink, max(1, int(size*.009)))
            radius = size*U(.067, .135)
            for _ in range(9 if size < 125 else 22):
                dx = U(-1, 1)
                px, py = m+dx*radius, n+(dx*dx*.19 + U(-.21, .16))*radius
                ellipse(d, px, py, radius*U(.09, .32), radius*U(.061, .21),
                        ink+(R.randint(96, 218),))
                if size > 125:
                    for _ in range(10):
                        angle = U(-pi, 0)
                        length = radius*U(.13, .58)
                        d.line([(px, py), (px+length*cos(angle), py+length*sin(angle)*.69)],
                               ink+(R.randint(121, 224),), R.randint(1, 2))


def cottage(d, x, y, s, color):
    def p(q):
        return local(q, x, y, s)
    d.polygon(p([(-65, 0), (-65, -55), (50, -63), (74, -50), (74, 2)]), (237, 234, 217))
    d.polygon(p([(47, 0), (47, -64), (74, -50), (74, 2)]), (174, 181, 165))
    d.line(p([(-65, 0), (-65, -54), (46, -58), (46, 0), (74, 2), (74, -50)]), color, 2)
    roof = curve((-89, -59), (-80, -45, -50, -73, -48, -84), (2, -82, 37, -81, 57, -87),
                 (58, -77, 73, -56, 93, -61), (77, -46, 60, -53, 53, -64),
                 (41, -45, -84, -39, -89, -59), steps=14)
    d.polygon(p(roof), color)
    for i in (-51, -20, 9):
        t = 0 if i == -20 else -21
        d.polygon(p([(i, -41), (i+17, -41), (i+17, t), (i, t)]), color)
    for i in range(6):
        d.line(p([(-44+16*i, -79), (-59+16*i, -55)]), (209, 205, 185, 79), 2)


def ink():
    seed(3)
    w, h = PRINT
    im = Image.new('RGB', PRINT, (240, 235, 217))
    d = ImageDraw.Draw(im, 'RGBA')
    # Dilute cinnabar; the reserved area on the right is for two vertical lines.
    m = Image.new('L', PRINT)
    ellipse(ImageDraw.Draw(m), 682, 440, 101, 101, 169)
    deposit(im, m.filter(ImageFilter.GaussianBlur(2.7)), (208, 89, 62))
    mountains(im, [(0, 713), (190, 590), (357, 722), (562, 609), (664, 652), (795, 573),
                   (942, 838), (1105, 1116), (1290, 1190), (1519, 960)],
              605, 64, (87, 119, 119), .69, False)
    mountains(im, [(0, 896), (198, 687), (296, 710), (457, 890), (632, 759), (809, 951),
                   (902, 847), (1020, 1119), (1350, 1287), (1519, 1158)],
              495, 86, (80, 105, 103), .85, False)
    mountains(im, [(0, 786), (99, 663), (169, 700), (268, 481), (351, 513), (408, 759),
                   (461, 705), (533, 943), (653, 1005), (691, 1173), (808, 1237),
                   (1041, 1354), (1251, 1152), (1317, 1200), (1519, 1030)],
              632, 155, (44, 68, 70), 1.06)
    for i in range(33):
        x = U(379, 410)
        pts = curve((x, U(759, 795)), (x+5, 865, x-32, 916, x-22, 956),
                    (x-18, 1029, x-73, 1115, x-67, U(1145, 1228)))
        d.line(pts, (244, 242, 223, R.randint(24, 96)), R.randint(1, 4))
    for x, y, s in [(26, 789, 50), (102, 666, 42), (284, 524, 47), (318, 532, 62),
                    (447, 769, 36), (462, 742, 47), (496, 838, 65), (567, 996, 42)]:
        pine(d, x, y, s, U(-.5, .5), (67, 84, 77))
    mountains(im, [(0, 1179), (173, 1212), (373, 1410), (657, 1454), (811, 1381),
                   (986, 1280), (1089, 1326), (1314, 1224), (1432, 1059), (1519, 1089)],
              387, 135, (47, 78, 75), .97)
    for i in range(405):
        x, y = U(0, w), U(1570, 2122)
        length = R.expovariate(.019)
        d.line((x, y, x+length, y+U(-2, 2)), (53, 83, 79, R.randint(13, 65)), R.randint(1, 2))
    line = mountains(im, [(0, 1262), (114, 1287), (312, 1473), (471, 1463), (612, 1513),
                          (784, 1631), (1050, 1694), (1194, 1577), (1519, 1521)],
                     151, 182, (37, 65, 62), .54)
    for i in range(64):
        x = R.choice([R.randint(2, 310), R.randint(563, 757), R.randint(1200, 1516)])
        pine(d, x, float(line[x])+U(5, 47), R.uniform(30, 99), U(-.4, .4),
             R.choice([(49, 75, 66), (69, 91, 80), (90, 109, 96)]))
    cottage(d, 513, 1494, .85, (60, 75, 69))
    cottage(d, 368, 1481, 1.04, (43, 62, 59))
    for x in (201, 254, 299, 431, 572):
        pine(d, x, 1524, U(83, 142), U(-.45, .53), (49, 71, 63))
    # Foreground headland, with the river bending back into the blank paper.
    mountains(im, [(0, 2071), (159, 2025), (261, 2098), (415, 2213), (684, 2162),
                   (810, 1988), (977, 1923), (1130, 1806), (1367, 1752), (1519, 1630)],
              652, 227, (29, 53, 51), 1.12)
    for x, y, k, lean in [(1315, 1804, 271, -.14), (1482, 1772, 300, .11),
                          (1204, 1878, 457, -.49), (1005, 1989, 213, -.76),
                          (142, 2104, 200, .54), (4, 2100, 295, .12)]:
        pine(d, x, y, k, lean, (28, 48, 44))
    for x, y, size, tilt in [(448, 353, .74, -.07), (492, 315, .68, .19), (530, 345, .42, .03),
                             (539, 291, .47, -.2), (570, 303, .29, .03), (604, 278, .30, -.31)]:
        bird(d, x, y, size, tilt, (59, 71, 62))
    for string, x, start in [('欲穷千里目', 1280, 213), ('更上一层楼', 1058, 320)]:
        for i, ch in enumerate(string):
            m = glyph(ch, BRUSH, 340)
            scale = min(154/m.width, 152/m.height, .61)
            m = m.resize((round(m.width*scale), round(m.height*scale)), Image.Resampling.LANCZOS)
            m = m.rotate(U(-3, 3), Image.Resampling.BICUBIC, expand=True)
            stamp(im, m, x + U(-6, 6), start+165*i+U(-5, 5), (39, 46, 41))
    return paper(im, True)


if __name__ == '__main__':
    for filename, paint in [('board.jpg', blackboard), ('gala.jpg', gala),
                            ('notice.jpg', notice), ('ink.jpg', ink)]:
        paint().save(filename, 'JPEG', quality=96, subsampling=0)
