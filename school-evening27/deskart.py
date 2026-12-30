"""Opaque print artwork for the party props. Run from scene/ before export."""
from functools import lru_cache
from math import pi, sin, cos
from pathlib import Path
from random import Random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

rng = Random(27012)
noise = np.random.default_rng(271)
cream, coral, dark, gold, teal = '#fff5da', '#cf3f37', '#183d54', '#ffbd42', '#217c74'

@lru_cache(None)
def font(size, style):
    fn = '/usr/share/fonts/opentype/noto/NotoSansCJK-' + ('Bold' if style else 'Regular') + '.ttc'
    if style == 2 and Path('brush.ttf').is_file():
        fn = 'brush.ttf'
    return ImageFont.truetype(fn, size)


def start(w, h, bg):
    global img, d
    img = Image.new('RGB', (w, h), bg)
    d = ImageDraw.Draw(img)


def save(name):
    buf = np.asarray(img, dtype=np.float32)
    buf += noise.normal(0, 2.4, (img.height, img.width, 1))
    Image.fromarray(np.clip(buf, 0, 255).astype('uint8')).save('desk_' + name + '.jpg', quality=94, subsampling=0)


def text(x, y, s, size, col, style=1):
    d.text((x, y), s, fill=col, font=font(size, style), anchor='mm')


def dot(x, y, r, col):
    d.ellipse((x-r, y-r, x+r, y+r), fill=col)


def star(x, y, r, col):
    d.polygon([(x+sin(a*pi/4)*(r if a%2==0 else r*.26), y+cos(a*pi/4)*(r if a%2==0 else r*.26)) for a in range(8)], fill=col)


def slice_of_fruit(x, y, r, color):
    dot(x, y, r, color)
    dot(x, y, r*.91, cream)
    t = r*.82
    for a in range(8):
        d.pieslice((x-t, y-t, x+t, y+t), 45*a+3, 45*a+42, fill=color)
    dot(x, y, r*.1, cream)
    d.polygon([(x, y-r*.92), (x+r*.28, y-r*1.34), (x+r*.83, y-r*1.41), (x+r*.57, y-r*1.05)], fill='#417946')


# Center of wrap at u=.5, nutrition table and fine print sit on opposing flanks.
for name, title, subtitle, bg, fg, fruit in [
    ('cup', '橘子', '鲜 果 茶  ·  冰 饮', cream, coral, '#ff9320'),
    ('tea', '青柠', '清 香  ·  茉 莉 茶', '#e8efcb', teal, '#9abf35'),
    ('soda', '蜜桃', '果 味  ·  气 泡 水', '#e86159', cream, '#ffb19c'),
    ('lime', '柚子', '苏 打  ·  气 泡 水', '#268d8a', cream, gold),
]:
    start(1024, 512, bg)
    for i in range(68):
        x, y = rng.randrange(1024), rng.randrange(512)
        if not (350 < x < 674 and 40 < y < 426):
            r = rng.randrange(3, 15)
            d.ellipse((x-r, y-r, x+r, y+r), outline=fruit, width=2)
    for j, color in enumerate((fruit, fg)):
        d.polygon([(0, 512)] + [(x, 443+36*j+18*sin(x*pi/128+j)) for x in range(0, 1025, 4)] + [(1024, 512)], fill=color)
    text(512, 49, '•   F R U I T   •', 20, fg)
    text(512, 126, title, 100, fg, 2)
    text(512, 197, subtitle, 22, fg)
    slice_of_fruit(512, 333, 81, fruit)
    for x, y in [(391, 269), (620, 323), (643, 91), (372, 151)]:
        star(x, y, 14, fg)
    d.rectangle((82, 106, 293, 323), fill=cream, outline=dark, width=2)
    for j, s in enumerate(['营养成分表', '项目          每100毫升', '能量                126 kJ', '蛋白质                 0 g', '脂肪                    0 g', '碳水化合物         7.4 g', '钠                    18 mg']):
        text(187, 123+j*30, s, 16, dark, int(j==0))
        d.line((84, 138+j*30, 291, 138+j*30), fill=dark, width=1)
    text(186, 362, '净含量 330 mL', 20, fg)
    for j, line in enumerate(['开封后请尽快饮用', '请置于阴凉干燥处', '冰镇之后口感更佳', '请勿加热或冷冻']):
        text(829, 140+j*27, line, 16, fg, 0)
    d.rectangle((738, 253, 918, 347), fill=cream)
    for x in range(750, 908, 4):
        d.line((x, 263, x, 322), fill=dark, width=rng.randint(1, 4))
    text(828, 333, '6 102727 260122', 13, dark)
    save(name)

for name, bg, title, flavor in [('crisps', '#d84830', '薄脆薯片', '番 茄 味'), ('cookie', '#296977', '黄油曲奇', '原 香 味')]:
    start(480, 672, bg)
    for j in range(32):
        a = j*pi/16
        d.polygon([(240, 418), (240+730*sin(a), 418+730*cos(a)), (240+730*sin(a+.071), 418+730*cos(a+.071))], fill='#ea5c30' if name=='crisps' else '#367a83')
    for y in (0, 634):
        d.rectangle((0, y, 480, y+38), fill=gold)
        for x in range(0, 480, 7):
            d.line((x, y, x, y+38), fill='#e69533', width=3)
    text(240, 87, '•  B A K E D   S N A C K  •', 19, cream)
    text(243, 173, title, 87, '#713928', 2)
    text(240, 166, title, 87, cream, 2)
    d.rounded_rectangle((147, 228, 333, 284), radius=26, fill=gold)
    text(240, 254, flavor, 27, '#682e23')
    for x, y in [(178, 402), (302, 411), (236, 482)]:
        d.ellipse((x-84, y-53, x+84, y+61), fill='#af5d26')
        d.ellipse((x-85, y-59, x+85, y+54), fill='#f9bd59', outline='#ffdf8f', width=6)
        for _ in range(36):
            q, r = rng.random()*2*pi, rng.random()
            dot(x+72*r*sin(q), y+45*r*cos(q), rng.randint(1, 4), '#8d4b2a' if name=='cookie' else '#d8993e')
    text(240, 582, '净含量：65 克    ·    酥脆轻享', 21, cream)
    save(name)

start(512, 624, '#bd3832')
for i in range(50):
    star(rng.randrange(512), rng.randrange(624), rng.randrange(4, 17), gold)
for j in (21, 30):
    d.rectangle((j, j, 511-j, 623-j), outline=gold, width=2)
dot(256, 300, 174, '#a9282a')
d.ellipse((82, 126, 430, 474), outline=gold, width=3)
text(256, 195, '新 年 快 乐', 33, gold)
text(256, 305, '如意', 133, cream, 2)
text(256, 406, '岁 岁 常 欢 愉', 23, gold)
text(256, 532, 'H A P P Y   N E W   Y E A R', 18, cream)
save('bag')

start(512, 700, '#f2ebd4')
d.rectangle((0, 0, 22, 699), fill=dark)
text(250, 68, '高 中 课 堂  ·  学 习 笔 记', 22, dark)
text(251, 204, '语文', 132, dark, 2)
text(255, 317, '阅 读 与 写 作', 26, coral)
dot(374, 413, 46, '#d36c48')
for j, c in enumerate(['#a8c1b0', '#66999a', '#286678', dark]):
    d.polygon([(23, 700)] + [(x, 477+47*j+45*sin(x/86+j)+17*sin(x/34+j)) for x in range(23, 521, 5)] + [(520, 700)], fill=c)
text(263, 661, '班级 __________    姓名 __________', 18, cream)
save('book')

start(320, 300, '#ffdf86')
for y in range(54, 298, 43):
    d.line((13, y, 307, y), fill='#d7b989', width=1)
text(151, 64, '晚会备忘', 47, dark, 2)
text(151, 129, '①  贴窗花', 34, dark, 2)
text(151, 181, '②  分糖果', 34, dark, 2)
text(153, 237, '③  大合唱', 34, coral, 2)
star(272, 208, 20, coral)
save('note')
