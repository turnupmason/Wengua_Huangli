"""繁体缺字：scripts/fan-rare-chars.json 里的字，取自 Noto Serif SC 可变字体（2.02，SIL OFL 1.1，Windows 11 自带；同一套设计，字更全）。
字表没变就不用重跑，成品已入库。用法：python scripts/build-fan-rare.py [NotoSerifSC-VF.ttf]
"""
import json
import sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

vf = sys.argv[1] if len(sys.argv) > 1 else 'C:/Windows/Fonts/NotoSerifSC-VF.ttf'
want = json.loads(Path('scripts/fan-rare-chars.json').read_text('utf8'))
for name, chars, weight in (('scripts/fan-rare-400', want['ui'], 400), ('scripts/fan-rare-600', want['ui'], 600), ('src/fonts/fan-book', want['book'], 400)):
    font = TTFont(vf)
    keep = subset.Options()
    keep.layout_features, keep.hinting, keep.name_IDs = [], False, [0, 5, 13, 14]
    cut = subset.Subsetter(keep)
    cut.populate(text=chars)
    cut.subset(font)
    instantiateVariableFont(font, {'wght': weight}, inplace=True)
    assert not set(map(ord, chars)) - set(font.getBestCmap())
    font['head'].created = font['head'].modified = 3800000000
    font.recalcTimestamp = False
    font.flavor = 'woff2'
    dest = Path(f'{name}.woff2')
    font.save(dest)
    print(name, len(chars), dest.stat().st_size)

# 只有用到这些字才下载那一份
codes = sorted(map(ord, want['book']))
spans = []
for c in codes:
    if spans and c == spans[-1][1] + 1:
        spans[-1][1] = c
    else:
        spans.append([c, c])
ranges = ', '.join(f'U+{a:x}' + (f'-{b:x}' if b > a else '') for a, b in spans)
fan = [next(Path('public/assets').glob(f'fan-{w}-*.woff2')).name for w in (400, 600)]  # 改名由 build-ui-fonts.py 管
Path('src/serif-fan.css').write_text(f'''/* 繁体用的宋体，选了繁体才下载（App.tsx）。由 scripts/build-fan-rare.py 写出，别手改。 */
@font-face {{ font-family: 'WG Fan'; font-weight: 400; font-display: swap; src: url('/assets/{fan[0]}') format('woff2'); }}
@font-face {{ font-family: 'WG Fan'; font-weight: 600; font-display: swap; src: url('/assets/{fan[1]}') format('woff2'); }}
/* 典籍正文里的僻字 */
@font-face {{ font-family: 'WG Fan Book'; font-weight: 400 600; font-display: swap; src: url('./fonts/fan-book.woff2') format('woff2'); unicode-range: {ranges}; }}
''', 'utf8', newline='\n')
