"""典籍里手机没有字形的字（扩展 B 区以后，iPhone 上显示成方框）：Noto Serif SC 可变字体（SIL OFL 1.1，Windows 11 自带）里有的直接取，没有的用它现成的部件拼。
字表就是下面这张；书稿里新出了这一类字，tests/round10b-D.test.ts 会报，照样添一行再跑。用法：python scripts/build-zaozi.py [NotoSerifSC-VF.ttf]
一个字由几块拼成，一块 =（取自哪个字，取哪几笔，放到哪里）。位置都按一个字格算：左上角 (0,0)，右下角 (1,1)；取哪几笔看那一笔的中心落没落在框里；放到哪里不写就是原位。
"""
import sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools import subset

ALL = lambda x, y, w, h: True
box = lambda a, b, c, d: (lambda x, y, w, h: a <= x <= c and b <= y <= d)
left = lambda x: box(-1, -1, x, 2)
right = lambda x: box(x, -1, 2, 2)
top = lambda y: box(-1, -1, 2, y)
low = lambda y: box(-1, y, 2, 2)
FULL = (.06, .05, .95, .96)
YOU = (.44, .05, .97, .96)  # 右半
ZUO = (.03, .05, .47, .96)  # 左半
MAKE = {
    '𠃓': [('场', right(.4), FULL)], '𠘧': [('几', ALL, None)], '𠬤': [('译', right(.38), FULL)], '𢀖': [('经', right(.42), FULL)],
    '𠫤': [('肴', top(.42), (.04, .03, .97, .62)), ('私', right(.5), (.3, .5, .86, .96))],
    '𠸯': [('喂', left(.35), None), ('堰', right(.36), None)],
    '𡨋': [('宣', top(.3), None), ('具', ALL, (.05, .24, .95, .97))],
    '𢀛': [('工', ALL, (.05, .08, .95, .46)), ('舌', low(.6), (.2, .54, .8, .96))],
    '𢈏': [('广', ALL, None), ('聿', ALL, (.22, .2, .97, .76)), ('八', ALL, (.2, .72, .95, .97))],
    '𢊁': [('廌', ALL, None)],
    '𣪚': [('散', left(.55), None), ('段', right(.52), None)],
    '𣴑': [('流', lambda x, y, w, h: not (x > .5 and y < .2 and w < .2), None)],
    '𣿉': [('流', left(.3), None), ('詣', ALL, (.3, .05, .97, .96))],
    '𤅀': [('流', left(.3), None), ('羸', ALL, (.28, .04, .98, .96))],
    '𤙲': [('掣', top(.58), None), ('牛', ALL, (.05, .5, .95, .97))],
    '𤚩': [('特', left(.42), None), ('榛', right(.4), None)],
    '𤟤': [('狼', left(.35), None), ('揮', right(.36), None)],
    '𤯝': [('生', ALL, (.05, .03, .95, .5)), ('青', low(.5), None)],
    '𤸷': [('疒', ALL, None), ('帬', ALL, (.32, .22, .96, .96))],
    '𤺋': [('疒', ALL, None), ('軫', ALL, (.3, .22, .98, .96))],
    '𥇒': [('睫', left(.36), None), ('接', right(.37), None)],
    '𥕦': [('破', left(.4), None), ('袞', ALL, YOU)],
    '𥳽': [('策', top(.32), None), ('欺', ALL, (.05, .3, .96, .97))],
    '𦙍': [('胤', left(.78), FULL)],
    '𦛗': [('腹', left(.38), None), ('侶', right(.36), None)],
    '𦥯': [('學', top(.5), None)],
    '𦵏': [('葬', top(.66), None), ('大', ALL, (.05, .6, .95, .97))],
    '𦸜': [('葬', top(.24), None), ('中', ALL, (.17, .2, .83, .52)), ('一', ALL, (.06, .47, .94, .56)), ('回', ALL, (.15, .57, .85, .97))],
    '𧡨': [('題', lambda x, y, w, h: x < .5 or w > .4 or y > .8, None), ('見', ALL, (.5, .06, .96, .78))],
    '𨂜': [('路', left(.42), None), ('唬', right(.36), (.42, .04, .97, .96))],
    '𨊧': [('軒', left(.46), None), ('江', right(.36), (.5, .14, .97, .86))],
    '𨓈': [('道', None, None), ('昏', ALL, (.34, .04, .95, .8))],
    '𨡭': [('鍪', top(.5), None), ('醬', low(.55), None)],
    '𩩲': [('體', left(.45), None), ('揭', right(.36), (.47, .05, .96, .96))],
    '𩩻': [('體', left(.45), None), ('楯', right(.36), (.47, .05, .96, .96))],
    '𪌯': [('麥', ALL, ZUO), ('消', right(.32), (.49, .05, .96, .96))],
    '𪍿': [('麥', ALL, ZUO), ('礦', right(.4), (.46, .05, .97, .96))],
    '𪒟': [('黑', ALL, ZUO), ('增', right(.36), (.5, .05, .96, .96))],
    '𪸓': [('无', ALL, (.06, .06, .95, .74)), ('炁', low(.76), None)],
    '𫇦': [('荣', top(.42), None)],
    '𫐉': [('轻', left(.42), None), ('铃', right(.42), None)],
    '𫞐': [('權', left(.36), None), ('葬', top(.24), (.38, .06, .97, .26)), ('隹', ALL, (.38, .26, .97, .96))],
    '𭀰': [('免', ALL, (.08, .03, .94, .52)), ('免', ALL, (.05, .46, .95, .97))],
    '𭥦': [('昴', top(.4), None), ('卯', ALL, (.08, .42, .92, .97))],
    '𭦌': [('鲁', lambda x, y, w, h: not (w > .8 and h < .15), None)],
    # 字体里本来就有的
    **{c: [(c, ALL, None)] for c in '𣸣𤇾𧿹𫓧𬭚𬴊𭕄'},
}

if __name__ == '__main__':
    font = instantiateVariableFont(TTFont(sys.argv[1] if len(sys.argv) > 1 else 'C:/Windows/Fonts/NotoSerifSC-VF.ttf'), {'wght': 400})
    cmap, gs = font.getBestCmap(), font.getGlyphSet()
    H = lambda y: (880 - y) / 1000

    def strokes(ch):
        pen = DecomposingRecordingPen(gs)
        gs[cmap[ord(ch)]].draw(pen)
        out, cur = [], []
        for op, args in pen.value:
            cur.append((op, args))
            if op in ('closePath', 'endPath'):
                pts = [p for _, a in cur for p in a if p]
                xs, ys = [p[0] / 1000 for p in pts], [H(p[1]) for p in pts]
                out.append((cur, (min(xs), min(ys), max(xs), max(ys))))
                cur = []
        return out

    made = {}
    for ch, parts in MAKE.items():
        pen = TTGlyphPen(None)
        for src, pick, dest in parts:
            ss = strokes(src)
            if src == '道':  # 只要走之：去掉「首」，它整个在右上
                pick = lambda x, y, w, h: x < .3 or y > .82
            got = [s for s in ss if pick((s[1][0] + s[1][2]) / 2, (s[1][1] + s[1][3]) / 2, s[1][2] - s[1][0], s[1][3] - s[1][1])]
            assert got and (pick is ALL or len(got) < len(ss)), (ch, src, len(got), len(ss))
            bx = [f(s[1][i] for s in got) for i, f in enumerate((min, min, max, max))]
            d = dest or bx
            sx, sy = (d[2] - d[0]) / (bx[2] - bx[0]), (d[3] - d[1]) / (bx[3] - bx[1])
            T = lambda p: (round(1000 * (d[0] + (p[0] / 1000 - bx[0]) * sx)), round(880 - 1000 * (d[1] + (H(p[1]) - bx[1]) * sy)))
            for s, _ in got:
                for op, args in s:
                    getattr(pen, op)(*[a and T(a) for a in args])
        made[ch] = pen.glyph()
    slots = [n for n in font.getGlyphOrder()[1:] if n not in {cmap[ord(c)] for c in '一'}][:len(made)]  # 借现成的字形位子放拼好的字
    for name, (ch, g) in zip(slots, made.items()):
        font['glyf'][name] = g
        g.recalcBounds(font['glyf'])
        font['hmtx'][name] = (1000, 0)
        for t in font['cmap'].tables:
            if t.isUnicode() and t.format == 12:
                t.cmap[ord(ch)] = name
    keep = subset.Options()
    keep.layout_features, keep.hinting, keep.name_IDs = [], False, [0, 5, 13, 14]
    cut = subset.Subsetter(keep)
    cut.populate(text=''.join(made))
    cut.subset(font)
    font['head'].created = font['head'].modified = 3800000000
    font.recalcTimestamp = False
    font.flavor = 'woff2'
    font.save('src/fonts/zaozi.woff2')
    print(len(made), '字', Path('src/fonts/zaozi.woff2').stat().st_size, '字节')
    print(', '.join(f'U+{c:x}' for c in sorted(map(ord, made))))
