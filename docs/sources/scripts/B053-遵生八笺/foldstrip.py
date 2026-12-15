# B053 版心条：把每个 PDF 页靠折缝一侧（左右两边各裁 frac 宽）拼成横条，读版心的卷名与叶码，用来核 PDF 页↔卷叶
# 用法：python -X utf8 -P -E foldstrip.py <pdf> <输出目录> <前缀> [每张页数=12] [裁宽比例=0.09] [倍数=2.0]
import sys, os, pymupdf
pdf, out, pre = sys.argv[1], sys.argv[2], sys.argv[3]
n = int(sys.argv[4]) if len(sys.argv) > 4 else 12
frac = float(sys.argv[5]) if len(sys.argv) > 5 else 0.09
z = float(sys.argv[6]) if len(sys.argv) > 6 else 2.0
d = pymupdf.open(pdf)
os.makedirs(out, exist_ok=True)
for s in range(0, d.page_count, n):
    pages = list(range(s, min(s + n, d.page_count)))
    clips = []
    for i in pages:
        r = d[i].rect
        w = r.width * frac
        for side, rect in (("L", pymupdf.Rect(0, 0, w, r.height)), ("R", pymupdf.Rect(r.width - w, 0, r.width, r.height))):
            clips.append((i, side, d[i].get_pixmap(matrix=pymupdf.Matrix(z, z), clip=rect)))
    cw = max(c[2].width for c in clips); ch = max(c[2].height for c in clips)
    doc = pymupdf.open(); pg = doc.new_page(width=cw * len(clips), height=ch + 24)
    for k, (i, side, p) in enumerate(clips):
        x = k * cw
        pg.insert_image(pymupdf.Rect(x, 24, x + cw, 24 + ch), pixmap=p)
        pg.insert_text((x + 2, 16), f"{i+1}{side}", fontsize=11, color=(1, 0, 0))
    pg.get_pixmap().save(os.path.join(out, f"{pre}-f{s+1:03d}-{pages[-1]+1:03d}.png"))
print("done")
