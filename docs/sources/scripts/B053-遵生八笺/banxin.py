# B053 版心抽核：指定若干 PDF 页，各裁左右两边（版心多半被扫描裁去，只剩一线），放大拼成横条，读品名与叶码
# 用法：python -X utf8 -P -E banxin.py <pdf> <输出png> <裁宽比例> <倍数> <页号1> [页号2 ...]
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import sys, pymupdf
pdf, out, frac, z = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
pages = [int(x) for x in sys.argv[5:]]
d = pymupdf.open(pdf)
clips = []
for p in pages:
    r = d[p - 1].rect
    w = r.width * frac
    for side, rect in (("L", pymupdf.Rect(0, 0, w, r.height)), ("R", pymupdf.Rect(r.width - w, 0, r.width, r.height))):
        clips.append((p, side, d[p - 1].get_pixmap(matrix=pymupdf.Matrix(z, z), clip=rect)))
cw = max(c[2].width for c in clips); ch = max(c[2].height for c in clips)
doc = pymupdf.open(); pg = doc.new_page(width=cw * len(clips), height=ch + 24)
for k, (p, side, px) in enumerate(clips):
    pg.insert_image(pymupdf.Rect(k * cw, 24, (k + 1) * cw, 24 + ch), pixmap=px)
    pg.insert_text((k * cw + 2, 16), f"{p}{side}", fontsize=11, color=(1, 0, 0))
pg.get_pixmap().save(out)
print("ok", out)
