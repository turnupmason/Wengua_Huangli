"""在 apps/huangli 下用 fonttools[woff] 重建首页常用字。源为仓库锁定的 Fontsource 字体。
保留原轮廓、字宽、基线和字重，没收进来的字符仍走原字体。
"""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import re
import json
import shutil
from fontTools.ttLib import TTFont
from serif_subset import add_vertical, make_serif

source = Path('node_modules/@fontsource/noto-serif-sc')
out = Path('src/fonts')
out.mkdir(exist_ok=True)
shutil.copyfile(source / 'LICENSE', out / 'OFL.txt')
# 今日卡、宜忌、日期、节气和常看按钮。避开拉丁字母，其他页面继续用原字体的字距调整。
# 哪些字：e2e/serif-chars.cjs 把首页两年每天、选日子每件事、各页走一遍收来的（scripts/ui-font-chars.json），加上固定的事名、推算名和日期用字。
# 正文 400 和标题 600 收一样的字：iPhone 的 WebKit 遇到这一档缺的字，会从同一家族别的粗细里借，一句里忽粗忽细（2026-12-24，「吃饭」的「吃」、「看病」的「病」）。
# 特粗只给大日期和「宜」「忌」两个印。
common = '\u3000\u200b0123456789 •、。，：；？！（）「」‹›–…·年月日周星期一二三四五六七八九十冬闰正腊初廿卅今天明昨后甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥鼠牛虎兔龙蛇马羊猴鸡狗猪'
labels = ''.join(re.findall(r"\{ id: '[a-z0-9]+', label: '([^']+)'", Path('src/domain/almanacShared.ts').read_text('utf8')))
tools = ''.join(re.findall(r"label: '([^']+)'", Path('src/ui/dianji/DianjiView.tsx').read_text('utf8')))
walked = json.loads(Path('scripts/ui-font-chars.json').read_text('utf8'))
# 首页头一句从这几份来：话天天换、按生肖按时段变，走两年也会漏（2026-12-24「这天冲你……平常过日子没影响」的「影响」变成黑体），里面写到的字整份收。tests/ui-fonts.test.ts 守着
lead = ''.join(re.findall('[\u4e00-\u9fff]', ''.join(re.sub(r'/\*.*?\*/|(?m:(?:^|\s)//[^\n]*)', '', Path(f'src/domain/{f}.ts').read_text('utf8'), flags=re.S) for f in ('todayLead', 'homeSay', 'talk', 'dayTip', 'digest', 'recap', 'whyDay', 'season'))))
text = {ord(ch) for ch in common + labels + tools + walked + lead if not ch.isascii() or ch.isdigit() or ch == ' '}
# 桌面小组件另收一份大的（iOS 只认 ttf，不占网页下载）：网页缺一个字有整套分片兜底，小组件缺一个字整句变黑体（2026-12-24「验水电」「胎神在炉子」「要寄的材料」）。
# 短题还会出自这几份；选了繁体的也要，照 jianti.ts 的字表、词表收。
han = lambda *files: {ch for f in files for ch in re.sub(r'/\*.*?\*/|(?m:(?:^|\s)//[^\n]*)', '', Path(f'src/{f}.ts').read_text('utf8'), flags=re.S) if '\u4e00' <= ch <= '\u9fff'}
widget = {chr(c) for c in text} | han('domain/forMe', 'domain/taishen', 'domain/remind', 'domain/familyDays', 'domain/drive', 'domain/errand', 'domain/liuyao', 'domain/goodHours', 'services/homePlan', 'services/reno', 'services/family') | {'旦'}
jian, fan = re.findall(r"(?:JIAN|FAN) = '([^']+)'", Path('src/domain/fantiData.ts').read_text('utf8'))
table = Path('src/domain/jianti.ts').read_text('utf8')
shape, own = (dict(re.findall(r"(\S): '(\S)'", re.search(rf"const {name}\b[^{{]*\{{(.*?)\}}", table, re.S).group(1))) for name in ('SHAPE', 'CHAR'))
word = re.search(r'const WORDS = `(.*?)`', table, re.S).group(1).split() + re.search(r'const SHOW_WORDS = `(.*?)`', Path('src/domain/fanti.ts').read_text('utf8'), re.S).group(1).split()
trad = {a: shape.get(b, b) for a, b in zip(jian, fan)} | own
to_fan = lambda s: {trad.get(c, c) for c in s} | {c for a, b in zip(word[::2], word[1::2]) if set(a) <= s for c in b} - {'裌'}  # 「夹复」只在古书正文里有，标题用不到，字源里也没有这个字
rare = lambda weight: [Path(f'scripts/fan-rare-{weight}.woff2')]
widget |= to_fan(widget)
make_serif(source, 600, {ord(c) for c in widget}, None, rare(600)).save('ios/App/HuangliWidget/serif-600.ttf')
for weight, want, name in ((400, text, 'ui-400'), (600, text, 'ui-600'), (900, {ord(ch) for ch in ' 0123456789宜忌'}, 'date-digits')):
    font = make_serif(source, weight, want)
    if weight == 900:
        font.flavor = None
        font.save('ios/App/HuangliWidget/serif-900.ttf')
        font.flavor = 'woff2'
    dest = out / f'{name}.woff2'
    font.save(dest)
    print(name, len(want), dest.stat().st_size)

# 特粗那份只有 2 KB，内联进首屏样式：大日期、宜忌两个印一出来就是对的，不换字形、不挤动右边的星期和干支。
# 即使内联字体也可能晚一帧才生效。导出原始 em 字宽，让手机日期栏预留准确的宽度。
cmap = font.getBestCmap()
advances = [font['hmtx'][cmap[ord(ch)]][0] / font['head'].unitsPerEm for ch in '0123456789']
(out / 'date-widths.json').write_text(json.dumps(advances) + '\n', encoding='utf8')

# 繁体页面用的一份（src/serif-fan.css，选了繁体才下载）：iPhone、安卓都没有自带繁体宋体，标题会整行变黑体。
# 官网介绍页、按事看吉日的繁体页用同一份：文件名带内容哈希放在 public/assets，三处一起改名，看过一处别处就不用再下。
# 那两处的字，照各自简体字体里收了哪些字转繁；价钱、网址里的标点一起收，免得「$5.99」一半一个样。
# 句读挪到格子正中：台湾、香港的排法，样式里 :lang(zh-Hant) 的标点间距也是照居中定的。
site = {chr(c) for f in (*Path('public/assets').glob('topic-*.woff2'), *Path('../../site/huangli').glob('heading-*.woff2'), *Path('../../site/huangli').glob('body-*.woff2')) for c in TTFont(f).getBestCmap()}
site = {c for c in site if not (c.isascii() and c.isalpha())}
for weight in (400, 600):
    want = {ord(c) for c in to_fan({chr(c) for c in text} | site) | set(json.loads(Path('scripts/fan-rare-chars.json').read_text('utf8'))['ui'])}
    font = make_serif(source, weight, want, more=rare(weight))
    glyf = font['glyf']
    for ch in '，。、；：？！':
        name = font.getBestCmap()[ord(ch)]
        g = glyf[name]
        g.recalcBounds(glyf)
        g.coordinates.translate((500 - (g.xMin + g.xMax) // 2, 380 - (g.yMin + g.yMax) // 2 if ch in '，。、' else 0))
        g.recalcBounds(glyf)
        font['hmtx'][name] = (font['hmtx'][name][0], g.xMin)  # 左边距不跟着改，画出来还在原处
    add_vertical(font)
    buf = BytesIO()
    font.save(buf)
    dest = Path(f'public/assets/fan-{weight}-{sha256(buf.getvalue()).hexdigest()[:8]}.woff2')
    for old in Path('public/assets').glob(f'fan-{weight}-*.woff2'):
        old.unlink()
    dest.write_bytes(buf.getvalue())
    for page in ('src/serif-fan.css', 'server/zeri.ts', '../../site/huangli/index.html'):
        t = Path(page).read_text('utf8')
        t, n = re.subn(rf'fan-{weight}-[0-9a-f]{{8}}\.woff2', dest.name, t)
        assert n == 1 or not page.startswith('src') and weight == 400, page  # 专页、介绍页正文是黑体，只用标题那份
        Path(page).write_text(t, 'utf8', newline='\n')
    print(dest.name, len(want), dest.stat().st_size)

# 罗盘盘面上四个卦位的字，别处用不到：单放一份，随罗盘下载（src/ui/Compass.css）
make_serif(source, 600, set(map(ord, '乾坤艮巽'))).save(out / 'compass-600.woff2')
