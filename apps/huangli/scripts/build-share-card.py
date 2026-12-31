"""分享链接的卡片配图用字（第十一轮 r38-7）：在 apps/huangli 下跑 python scripts/build-share-card.py，写 server/shareCardGlyphs.json。
字取自仓库锁定的 Fontsource Noto Serif SC（OFL），画成 4 位灰度点阵；拼图在 server/shareCard.ts。需要 fonttools[woff]、pillow。"""
import base64
import json
import re
import tempfile
import zlib
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from serif_subset import make_serif

EVENTS = Path('src/domain/almanacShared.ts').read_text('utf8')
NAMES = ''.join(re.findall(r"\{ id: '\w+', label: '([^']+)' \}", EVENTS) + re.findall(r"'([^']+)'", re.search(r'SHOW_LABEL[^=]*= \{(.*?)\};', EVENTS, re.S)[1]) + ['领证', '提车'])  # 按事页的图写事名
BIG, SUB, TIER, WORD = '0123456789月日', ''.join(sorted(set('0123456789年周一二三四五六日' + re.sub(r'[（）\s]', '', NAMES)))), '上吉次平凶大', ['问卦•黄历', '看这一天的黄历']
want = {ord(c) for c in ''.join([BIG, SUB, TIER, *WORD])}
tmp = Path(tempfile.mkdtemp()) / 'serif.ttf'
font = make_serif(Path('node_modules/@fontsource/noto-serif-sc'), 600, want)
font.flavor = None
font.save(tmp)

data, index = bytearray(), {}


def keep(key, im, x0, y0, adv):
    px = [round(p / 17) for p in im.tobytes()]
    index[key] = [len(data), im.width, im.height, x0, y0, adv]
    data.extend(px[i] << 4 | px[i + 1] for i in range(0, len(px), 2))


def add(key, text, size):
    f = ImageFont.truetype(str(tmp), size)
    if '•' in text:  # 品牌名中间的点单独画成圆点，两边不留空，同 shareImage.ts drawBrand
        a, b = text.split('•')
        la, gap, up = f.getlength(a), size * 0.36, -f.getbbox(a, anchor='ls')[1]
        w, h = (round(la + gap + f.getlength(b)) + 1) // 2 * 2, up + round(size * 0.2)
        im = Image.new('L', (w, h))
        d = ImageDraw.Draw(im)
        d.text((0, up), a, font=f, fill=255, anchor='ls')
        d.text((la + gap, up), b, font=f, fill=255, anchor='ls')
        cx, cy, r = la + gap / 2, up - size * 0.36, size * 0.13
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=255)
        return keep(key, im, 0, -up, w)
    x0, y0, x1, y1 = f.getbbox(text, anchor='ls')  # 相对基线
    w, h = x1 - x0 + (x1 - x0) % 2, y1 - y0
    im = Image.new('L', (w, h))
    ImageDraw.Draw(im).text((-x0, -y0), text, font=f, fill=255, anchor='ls')
    keep(key, im, x0, y0, round(f.getlength(text)))


for c in BIG:
    add('b' + c, c, 150)
for c in SUB:
    add('s' + c, c, 56)
for c in TIER:
    add('t' + c, c, 84)
index['s '] = [0, 0, 0, 0, 0, 22]
add('brand', WORD[0], 54)
add('look', WORD[1], 50)
out = Path('server/shareCardGlyphs.json')
out.write_text(json.dumps({'index': index, 'data': base64.b64encode(zlib.compress(bytes(data), 9)).decode()}, ensure_ascii=False), 'utf8')
print(len(index), len(data), out.stat().st_size)
