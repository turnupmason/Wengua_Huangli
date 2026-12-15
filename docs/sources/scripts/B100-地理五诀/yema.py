"""裁每頁兩側邊緣的「卷次」段與「葉碼」段放大，排成聯張，逐頁核版心（卷、葉）。
用法：python -X utf8 -P -E yema.py <pdf> <outdir>
每頁一欄：上為左緣（y 0.28–0.42 卷次＋0.72–0.92 葉碼），下為右緣同段；欄頂印 PDF 頁號。"""
import sys, pathlib, pymupdf
pdf, out = sys.argv[1], pathlib.Path(sys.argv[2])
d = pymupdf.open(pdf)
N = d.page_count - 1
def crop(p, x0, x1, y0, y1, z=2.2):
    r = p.rect
    return p.get_pixmap(matrix=pymupdf.Matrix(z, z), clip=pymupdf.Rect(r.width * x0, r.height * y0, r.width * x1, r.height * y1))
cols = []
for i in range(N):
    p = d[i]
    parts = [crop(p, 0, 0.11, 0.28, 0.42), crop(p, 0, 0.11, 0.72, 0.92),
             crop(p, 0.87, 1, 0.28, 0.42), crop(p, 0.87, 1, 0.72, 0.92)]
    cols.append((i + 1, parts))
for k in range(0, N, 20):
    grp = cols[k:k + 20]
    cw = max(max(s.width for s in ps) for _, ps in grp) + 10
    ch = sum(s.height + 8 for s in grp[0][1]) + 40
    doc = pymupdf.open(); pg = doc.new_page(width=cw * len(grp), height=ch)
    for j, (n, ps) in enumerate(reversed(grp)):
        x = j * cw; y = 40
        pg.insert_text((x + 2, 28), str(n), fontsize=20)
        for s in ps:
            pg.insert_image(pymupdf.Rect(x, y, x + s.width, y + s.height), pixmap=s); y += s.height + 8
    pg.get_pixmap().save(out / f"yema-{grp[0][0]:03d}-{grp[-1][0]:03d}.png")
