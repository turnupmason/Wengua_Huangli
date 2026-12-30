"""在 apps/huangli 运行 python scripts/build-topic-font.py <verify-topics.ts 的页面输出目录>。
从项目锁定的 Noto Serif SC（OFL，见 src/fonts/OFL.txt）中提取专题标题字。需 fonttools[woff]。
做完再跑 python scripts/build-ui-fonts.py：繁体那份的字照这里收的字转。
"""
import re
import sys
from html.parser import HTMLParser
from io import BytesIO
from pathlib import Path
from hashlib import sha256
from serif_subset import add_vertical, make_serif

pages = [p for p in Path(sys.argv[1]).glob('*.html') if not p.stem.endswith('-tw')]
assert len(pages) >= 118
chars = '0123456789年月日（周一二三四五六日）宜忌没有这件事'


class Song(HTMLParser):
    """取出用宋体标题字的那些字：h1–h3 和 zeri.ts 里写了 var(--song) 的几个类；里面的小字、等级章是黑体，不取。"""
    ON, OFF = {'brand', 'd', 'shu', 'yd', 'at', 'nm', 'fb'}, {'seal', 'only', 'none'}
    VOID = {'meta', 'link', 'img', 'input', 'br', 'path'}

    def __init__(self):
        super().__init__()
        self.stack = [('', False)]
        self.text = ''

    def handle_starttag(self, tag, attrs):
        cls = set((dict(attrs).get('class') or '').split())
        on = self.stack[-1][1]
        if tag in ('h1', 'h2', 'h3') and 'lab' not in cls or cls & self.ON:
            on = True
        if tag == 'small' or cls & self.OFF:
            on = False
        if tag not in self.VOID:
            self.stack.append((tag, on))

    def handle_endtag(self, tag):
        if tag in self.VOID:  # <path/> 也会报一次结束：原来一路弹空，标志后面的「问卦•黄历」就没收进来
            return
        while len(self.stack) > 1 and self.stack.pop()[0] != tag:
            pass

    def handle_data(self, data):
        if self.stack[-1][1]:
            self.text += data


for page in pages:
    song = Song()
    song.feed(page.read_text('utf8'))
    chars += song.text
# 旧官网标题字体缺少部分低频字。用和应用相同的完整源，所有标题字都须有字形。
want = {ord(c) for c in chars if not c.isspace() and c != '•'}
assert len(want) > 250
font = add_vertical(make_serif(Path('node_modules/@fontsource/noto-serif-sc'), 600, want))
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
