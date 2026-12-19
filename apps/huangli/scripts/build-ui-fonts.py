"""在 apps/huangli 下用 fonttools[woff] 重建首页常用字。源为仓库锁定的 Fontsource 字体。
仅首页常用汉字、全角符号和数字。保留原轮廓、字宽、基线和字重，其他字符仍走原字体。
"""
from pathlib import Path
import re
import json
import shutil
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

source = Path('node_modules/@fontsource/noto-serif-sc')
out = Path('src/fonts')
out.mkdir(exist_ok=True)
shutil.copyfile(source / 'LICENSE', out / 'OFL.txt')
# 今日卡、宜忌、日期、节气和常看按钮。避开拉丁字母，其他页面继续用原字体的字距调整。
common = '0123456789•、。年月日周星期一二三四五六七八九十冬闰正腊初廿卅大小今天明昨前后本下个甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥鼠牛虎兔龙蛇马羊猴鸡狗猪东南西北春夏秋冬立至分雨水惊蛰清明谷小满芒种暑处白露寒霜降雪节气黄历问卦宜忌吉凶平次上冲煞时间建除满平定执破危成收开闭道月圆望财神喜神签约出远门理发搬家常看编辑全部好选日子推算单课典籍我登录字号标准特超'
labels = ''.join(re.findall(r"\{ id: '[a-z0-9]+', label: '([^']+)'", Path('src/domain/almanacShared.ts').read_text('utf8')))
sample = {'400': '\u3000丁上丑丙业乘买事井交产亲任修借做像入出别剃办动医午卯厨发土塑墙壬大头婚子学孵宅安定宜客宴家寅小就工己师席年床应庚开张愿戊房手拍拜捕排搬收易月有未栽梁款水求沐沟没洗洞浴灶照特理甲申画癸的破祀祈神祭福种穿筑签约纳结置考耳职船艺葬行衣裁订认诊试财账赴起辛还远造酉钓钱门雕鱼鸡鸭', '600': ' 0123456789•、。「」一丁三不与丑丙业个么也事二五些亥亲什但位修入六凶出利别剃办医午卦卯历厨发另号吉哪四壬大天头好子字宅安宜客宴家寅小少己巳席常年开张忌急愿戌房拜挑搬改方日时明星昨是月有期未没法洗澡照特理生甲申病的看真破祀祈神祭福等算纳结罡老考胎虽行要认试说诸辰还这远逢道都酉门问音黄（），；？', '900': '1234569、。一中亲元出吃团圆天好宜家差常年忌戚拜改旅春最月照祖祭秋节行赏走远门饼（）：；'}
for weight in (400, 600, 900):
    want = {ord(ch) for ch in common + sample[str(weight)] + (labels if weight != 900 else '') if ch != ' '}
    glyphs = {'.notdef': TTGlyphPen(None).glyph()}
    metrics = {'.notdef': (1000, 0)}
    cmap = {}
    paths = sorted((source / 'files').glob(f'*-{weight}-normal.woff2'))
    for path in paths:
        font = TTFont(path)
        table = font.getBestCmap()
        selected = sorted((want - cmap.keys()) & table.keys())
        if not selected:
            continue
        glyphset = font.getGlyphSet()
        for code in selected:
            original = table[code]
            pen = DecomposingRecordingPen(glyphset)
            glyphset[original].draw(pen)
            dest = TTGlyphPen(None)
            pen.replay(dest)
            name = f'uni{code:04X}'
            glyphs[name] = dest.glyph()
            metrics[name] = font['hmtx'][original]
            cmap[code] = name
        template = font
    assert not (want - cmap.keys()), want - cmap.keys()
    fb = FontBuilder(template['head'].unitsPerEm, isTTF=True)
    fb.setupGlyphOrder(list(glyphs))
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(metrics)
    h = template['hhea']
    fb.setupHorizontalHeader(ascent=h.ascent, descent=h.descent, lineGap=h.lineGap)
    style = {400:'Regular', 600:'SemiBold', 900:'Black'}[weight]
    fb.setupNameTable({'familyName':'Wengua UI Serif', 'styleName':style, 'fullName':'Wengua UI Serif ' + style,
                       'psName':'WenguaUISerif-' + style, 'copyright':template['name'].getDebugName(0) or 'Google Inc.',
                       'licenseDescription':'SIL Open Font License, Version 1.1', 'licenseInfoURL':'https://openfontlicense.org/'})
    fb.setupOS2(usWeightClass=weight, **{k:getattr(template['OS/2'],k) for k in
                ('sTypoAscender','sTypoDescender','sTypoLineGap','usWinAscent','usWinDescent','sxHeight','sCapHeight')})
    fb.setupPost()
    fb.font['head'].created = fb.font['head'].modified = 3800000000
    fb.font.recalcTimestamp = False
    fb.font.flavor = 'woff2'
    dest = out / f'ui-{weight}.woff2'
    fb.save(dest)
    print(weight, len(cmap), dest.stat().st_size)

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
