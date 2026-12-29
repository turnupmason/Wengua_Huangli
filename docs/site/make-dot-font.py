"""产品名中间的「•」（U+2022）单独一个小字体：宋体、黑体、公司站、App 里一样大（第十一轮 r31-6）。
直径 0.26 字、字宽 0.5 字，和 App 顶栏画的那个点一样（app.css .nm-dot::before）。
在仓库根目录运行：python docs/site/make-dot-font.py <公司站 fonts 目录>/wengua-serif-heading.woff2
产物 site/huangli/dot-<哈希>.woff2，路径写进 site/huangli/index.html 和 apps/huangli/server/zeri.ts。Noto Serif SC，OFL，改名 WenguaDot。
"""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import re
import sys
from fontTools import subset
from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont

SIZE, WIDTH = 260, 500
f = TTFont(sys.argv[1], recalcTimestamp=False)
opts = subset.Options(); opts.flavor = 'woff2'; opts.name_IDs = ['*']; opts.layout_features = []; opts.notdef_outline = True
s = subset.Subsetter(opts); s.populate(unicodes=[0x2022]); s.subset(f)
g = f.getBestCmap()[0x2022]
gl = f['glyf'][g]
x0, y0, x1, y1 = gl.xMin, gl.yMin, gl.xMax, gl.yMax
k, cx, cy = SIZE / (x1 - x0), (x0 + x1) / 2, (y0 + y1) / 2
gl.coordinates.translate((-cx, -cy)); gl.coordinates.scale((k, k)); gl.coordinates.translate((WIDTH / 2, cy)); gl.coordinates.toInt(); gl.recalcBounds(f['glyf'])
f['hmtx'][g] = (WIDTH, gl.xMin)
for rec in f['name'].names:
    if rec.nameID in (1, 3, 4, 6, 16):
        rec.string = 'WenguaDot'
buf = BytesIO(); f.save(buf); data = buf.getvalue()
name = 'dot-' + sha256(data).hexdigest()[:10] + '.woff2'
out = Path('site/huangli')
for old in out.glob('dot-*.woff2'): old.unlink()
(out / name).write_bytes(data)
for page in (out / 'index.html', Path('apps/huangli/server/zeri.ts')):
    raw = page.read_bytes().decode('utf8')
    page.write_bytes(re.sub(r'/huangli/app/intro/dot-[a-f0-9]+\.woff2', '/huangli/app/intro/' + name, raw).encode('utf8'))
b = BoundsPen(f.getGlyphSet()); f.getGlyphSet()[g].draw(b); print(name, len(data), b.bounds)
