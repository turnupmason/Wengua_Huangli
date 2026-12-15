"""渲染《地理五诀》扫描 PDF 为 PNG（整页缩小版 + 上下半页放大版），供逐页读图。
用法：python -X utf8 -P -E render.py <pdf> <outdir>
输出：pNNN.png（整页，宽约 900）、pNNN-a.png / pNNN-b.png（上半 / 下半，宽约 1400）。
"""
import sys, pathlib, pymupdf
pdf, out = sys.argv[1], pathlib.Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
d = pymupdf.open(pdf)
for i, p in enumerate(d, 1):
    r = p.rect
    p.get_pixmap(matrix=pymupdf.Matrix(900 / r.width, 900 / r.width)).save(out / f"p{i:03d}.png")
    z = 1400 / r.width
    for tag, clip in (("a", pymupdf.Rect(0, 0, r.width, r.height * 0.52)),
                      ("b", pymupdf.Rect(0, r.height * 0.48, r.width, r.height))):
        p.get_pixmap(matrix=pymupdf.Matrix(z, z), clip=clip).save(out / f"p{i:03d}-{tag}.png")
print(d.page_count, "pages rendered to", out)
