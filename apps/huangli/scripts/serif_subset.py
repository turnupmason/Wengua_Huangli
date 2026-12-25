"""将锁定版本的 Noto Serif SC 分片合成为所用字集，供应用和公开专题共用。"""
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

def make_serif(source, weight, want, flavor='woff2', more=()):
    """more：锁定的分片里没有的字，从这几份补（scripts/build-fan-rare.py）。"""
    glyphs = {'.notdef': TTGlyphPen(None).glyph()}
    metrics = {'.notdef': (1000, 0)}
    cmap = {}
    paths = sorted((source / 'files').glob(f'*-{weight}-normal.woff2'))
    for path in (*paths, *more):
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
    # 源字体没有零宽空格，分片的 unicode-range 却写着有：不自带一个空的，每页白下一片
    if 0x200B in want:
        glyphs['uni200B'], metrics['uni200B'], cmap[0x200B] = TTGlyphPen(None).glyph(), (0, 0), 'uni200B'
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
    fb.font.flavor = flavor
    return fb.font


def add_vertical(font):
    """书封、日柱这些竖排的字要用：不写竖排的格高，安卓和电脑的 Chrome 按行高（约 1.45 字）排，书名会冲出书封。"""
    glyf = font['glyf']
    tall = {}
    for name in font.getGlyphOrder():
        glyf[name].recalcBounds(glyf)
        tall[name] = (1000, 880 - getattr(glyf[name], 'yMax', 880))
    fb = FontBuilder(font=font)
    fb.setupVerticalMetrics(tall)
    fb.setupVerticalHeader(ascent=500, descent=-500, lineGap=0)
    return font
