# B068《造命千金歌》互核用：把他书收此歌的扫描页渲染成半页 PNG，供看图录异文。
# 用法：python -X utf8 -P -E render.py <输出目录>
#   （pymupdf 装在用户目录，不能用 -I；书文件在创始人本机 Desktop\Huangli\Recorded\，不进 Git；输出图不进 Git）
# 渲染范围：
#   B078《崇正辟谬永吉通书》卷一 PDF 第 5–7 页（每页一对开，L＝左半、R＝右半；书页 9＝5L，10＝6R，11＝6L，12＝7R）
#   B014《精订选择求真》卷一 PDF 第 17–23 页（书页 032＝17R，033＝17L，034＝18R，035＝18L……044＝23R）
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import glob, sys
import pymupdf as fitz

REC = r'C:\Users\wtmas\Desktop\Huangli\Recorded'
JOBS = [('b078', '*永吉通书*.pdf', range(4, 7), 110), ('b014', '*选择求真*.pdf', range(16, 23), 100)]


def main(out):
    for tag, pat, pages, dpi in JOBS:
        d = fitz.open(glob.glob(f'{REC}\\{pat}')[0])
        for i in pages:
            p = d[i]
            w, h = p.rect.width, p.rect.height
            for side, clip in (('R', fitz.Rect(w / 2, 0, w, h)), ('L', fitz.Rect(0, 0, w / 2, h))):
                p.get_pixmap(dpi=dpi, clip=clip).save(f'{out}/{tag}-p{i + 1}{side}.png')
    print('ok')


if __name__ == '__main__':
    main(sys.argv[1])
