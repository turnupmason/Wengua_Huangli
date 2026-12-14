"""把相邻两页裁去白边后并排（右为前页，合线装阅读顺序），出 2up-NNN.png 便于逐页读图。
用法：python -X utf8 -P -E twoup.py <pdf> <outdir>
"""
import sys, pathlib, pymupdf
pdf, out = sys.argv[1], pathlib.Path(sys.argv[2])
d = pymupdf.open(pdf)
W = 800  # 每页输出宽
def pix(i):
    p = d[i]; r = p.rect
    clip = pymupdf.Rect(0, r.height * 0.085, r.width, r.height * 0.925)  # 全宽：版心侧的首行贴边，不能裁
    z = W / clip.width
    return p.get_pixmap(matrix=pymupdf.Matrix(z, z), clip=clip)
for i in range(0, d.page_count - 1, 2):  # 末页 127 为数字化信息页，单独看
    a = pix(i); b = pix(i + 1) if i + 1 < d.page_count - 1 else None
    w = a.width + (b.width if b else 0)
    canvas = pymupdf.Pixmap(pymupdf.csRGB, pymupdf.IRect(0, 0, w, a.height), False)
    canvas.clear_with(255)
    a2 = pymupdf.Pixmap(pymupdf.csRGB, a); a2.set_origin(w - a.width, 0); canvas.copy(a2, a2.irect)
    if b:
        b2 = pymupdf.Pixmap(pymupdf.csRGB, b); b2.set_origin(0, 0); canvas.copy(b2, b2.irect)
    canvas.save(out / f"2up-{i+1:03d}.png")
