"""在 apps/huangli 下用 fonttools[woff] 重建首页常用字。源为仓库锁定的 Fontsource 字体。
保留原轮廓、字宽、基线和字重，没收进来的字符仍走原字体。
"""
from pathlib import Path
import re
import json
import shutil
from serif_subset import make_serif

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
for weight, want, name in ((400, text, 'ui-400'), (600, text, 'ui-600'), (900, {ord(ch) for ch in ' 0123456789宜忌'}, 'date-digits')):
    font = make_serif(source, weight, want)
    if weight != 400:  # 桌面小组件用同一套字，iOS 只认 ttf
        font.flavor = None
        font.save(f'ios/App/HuangliWidget/serif-{weight}.ttf')
        font.flavor = 'woff2'
    dest = out / f'{name}.woff2'
    font.save(dest)
    print(name, len(want), dest.stat().st_size)

# 特粗那份只有 2 KB，内联进首屏样式：大日期、宜忌两个印一出来就是对的，不换字形、不挤动右边的星期和干支。
# 即使内联字体也可能晚一帧才生效。导出原始 em 字宽，让手机日期栏预留准确的宽度。
cmap = font.getBestCmap()
advances = [font['hmtx'][cmap[ord(ch)]][0] / font['head'].unitsPerEm for ch in '0123456789']
(out / 'date-widths.json').write_text(json.dumps(advances) + '\n', encoding='utf8')

# 罗盘盘面上四个卦位的字，别处用不到：单放一份，随罗盘下载（src/ui/Compass.css）
make_serif(source, 600, set(map(ord, '乾坤艮巽'))).save(out / 'compass-600.woff2')
