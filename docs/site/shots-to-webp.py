"""把 site-shots.cjs 拍出来的 PNG 转成介绍页用的 webp，放进 site/huangli/img/。
用法（在仓库根目录）：python docs/site/shots-to-webp.py <site-shots 的输出目录>
分享图（card-*）App 里出的是 1080 宽，页面上最宽只显示 290：缩到 720 宽再存。转完把页面里 <img> 的 width、height 对一遍（tests/site-facts.test.ts 会核）。
"""
import os
import sys
from PIL import Image

src = sys.argv[1]
out = os.path.join(os.path.dirname(__file__), '..', '..', 'site', 'huangli', 'img')
for f in sorted(os.listdir(src)):
    if not f.endswith('.png') or f.startswith('_'):
        continue
    im = Image.open(os.path.join(src, f)).convert('RGB')
    if f.startswith('card-') and im.width > 720:
        im = im.resize((720, round(im.height * 720 / im.width)), Image.LANCZOS)
    to = os.path.join(out, f[:-4] + '.webp')
    im.save(to, 'WEBP', quality=80, method=6)
    print(f[:-4] + '.webp', im.size, os.path.getsize(to))
