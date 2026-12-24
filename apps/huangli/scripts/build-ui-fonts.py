"""在 apps/huangli 下用 fonttools[woff] 重建首页常用字。源为仓库锁定的 Fontsource 字体。
仅首页常用汉字、全角符号和数字。保留原轮廓、字宽、基线和字重，其他字符仍走原字体。
"""
from pathlib import Path
import re
import json
import shutil
from fontTools.ttLib import TTFont
from serif_subset import make_serif

source = Path('node_modules/@fontsource/noto-serif-sc')
out = Path('src/fonts')
out.mkdir(exist_ok=True)
shutil.copyfile(source / 'LICENSE', out / 'OFL.txt')
# 今日卡、宜忌、日期、节气和常看按钮。避开拉丁字母，其他页面继续用原字体的字距调整。
common = '0123456789•、。年月日周星期一二三四五六七八九十冬闰正腊初廿卅大小今天明昨前后本下个甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥鼠牛虎兔龙蛇马羊猴鸡狗猪东南西北春夏秋冬立至分雨水惊蛰清明谷小满芒种暑处白露寒霜降雪节气黄历问卦宜忌吉凶平次上冲煞时间建除满平定执破危成收开闭道月圆望财神喜神签约出远门理发搬家常看编辑全部好选日子推算单课典籍我登录字号标准特超'
labels = ''.join(re.findall(r"\{ id: '[a-z0-9]+', label: '([^']+)'", Path('src/domain/almanacShared.ts').read_text('utf8')))
sample = {'400': '\u3000丁上丑丙业乘买事井交产亲任修借做像入出别剃办动医午卯厨发土塑墙壬大头婚子学孵宅安定宜客宴家寅小就工己师席年床应庚开张愿戊房手拍拜捕排搬收易月有未栽梁款水求沐沟没洗洞浴灶照特理甲申画癸的破祀祈神祭福种穿筑签约纳结置考耳职船艺葬行衣裁订认诊试财账赴起辛还远造酉钓钱门雕鱼鸡鸭', '600': ' 0123456789•、。「」一丁三不与丑丙业个么也事二五些亥亲什但位修入六凶出利别剃办医午卦卯历厨发另号吉哪四壬大天头好子字宅安宜客宴家寅小少己巳席常年开张忌急愿戌房拜挑搬改方日时明星昨是月有期未没法洗澡照特理生甲申病的看真破祀祈神祭福等算纳结罡老考胎虽行要认试说诸辰还这远逢道都酉门问音黄（），；？', '900': '1234569、。一中亲元出吃团圆天好宜家差常年忌戚拜改旅春最月照祖祭秋节行赏走远门饼（）：；'}
# 第九轮 U6（ios17p-3）：推算各项的名字（列表与工具页标题都是 600）也收进来，不再一半常用字、一半回落到别的字体，同一行粗细不一
tools = ''.join(re.findall(r"label: '([^']+)'", Path('src/ui/dianji/DianjiView.tsx').read_text('utf8')))
# 第九轮 iOS 终版（真 Safari 截图）：首屏、详情页顶几句加粗的固定说法，缺字回落到别的字体时同一句粗细不一；把这几句的字补进 600
bold = '对「」来说：要先在上面选新郎、新娘的生肖，才按两人看这天；下面先是不论办什么事的通用说法（不影响）这类大事最好另挑日子不知从哪读起？按要办的事先读这几篇自己家用还是替客户出单'
# 2026-12-23：每页大标题统一成 600（「我的」「提醒」「过年安排」……），一行里不能一半回落
titles = '我的提醒与小组件过年安排这一下周怎么安排人情账过得顺不顺存一份资料'
for weight in (400, 600, 900):
    want = {ord(ch) for ch in common + sample[str(weight)] + (labels if weight != 900 else '') + (tools + bold + titles if weight == 600 else '') if ch != ' '}
    font = make_serif(source, weight, want)
    dest = out / f'ui-{weight}.woff2'
    font.save(dest)
    print(weight, len(want), dest.stat().st_size)

# 首屏大日期仅使用十个数字，内联这一小段可避免切换字形时挤动右边的星期和干支。
from fontTools import subset
digits = TTFont(out / 'ui-900.woff2', recalcTimestamp=False)
builder = subset.Subsetter()
builder.populate(text='0123456789')
builder.subset(digits)
digits.save(out / 'date-digits.woff2')

# 即使内联字体也可能晚一帧才生效。导出原始 em 字宽，让手机日期栏预留准确的宽度。
cmap = digits.getBestCmap()
advances = [digits['hmtx'][cmap[ord(ch)]][0] / digits['head'].unitsPerEm for ch in '0123456789']
(out / 'date-widths.json').write_text(json.dumps(advances) + '\n', encoding='utf8')
