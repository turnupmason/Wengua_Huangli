"""在 apps/huangli 运行 python scripts/build-topic-font.py <verify-topics.ts 的页面输出目录>。
从项目锁定的 Noto Serif SC（OFL，见 src/fonts/OFL.txt）中提取专题标题字。需 fonttools[woff]。
"""
import re
import sys
from io import BytesIO
from pathlib import Path
from hashlib import sha256
from html import unescape
from serif_subset import make_serif

pages = [p for p in Path(sys.argv[1]).glob('*.html') if not p.stem.endswith('-tw')]
assert len(pages) >= 118
chars = '0123456789年月日（周一二三四五六日）没有这件事'
for page in pages:
    for match in re.finditer(r'<(h1|h2|h3|a class="brand"|b class="(?:nm|d)")(?=[ >])[^>]*>(.*?)</(?:h1|h2|h3|a|b)>', page.read_text('utf8'), re.S):
        chars += unescape(re.sub('<[^>]+>', '', match[2]))
# 旧官网标题字体缺少部分低频字。用和应用相同的完整源，所有标题字都须有字形。
want = {ord(c) for c in chars if not c.isspace() and c != '•'}
assert len(want) > 250
font = make_serif(Path('node_modules/@fontsource/noto-serif-sc'), 600, want)
assert set(font.getBestCmap()) == want
buf = BytesIO()
font.save(buf)
data = buf.getvalue()
name = 'topic-' + sha256(data).hexdigest()[:8] + '.woff2'
out = Path('public/assets')
out.mkdir(exist_ok=True)
(out / name).write_bytes(data)
source = Path('server/zeri.ts')
css = source.read_text('utf8')
css, count = re.subn(r"/huangli/app/assets/topic-[a-zA-Z0-9_-]{8}\.woff2", '/huangli/app/assets/' + name, css)
assert count == 1
source.write_text(css, 'utf8')
print(name, len(data), len(want), 'characters')
