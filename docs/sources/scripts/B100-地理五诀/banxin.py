"""裁每页版心一側的窄條（奇數頁＝前半葉取左緣，偶數頁＝後半葉取右緣），並排成聯張，供逐頁核葉碼。
用法：python -X utf8 -P -E banxin.py <pdf> <outdir>
輸出 banxin-NNN-MMM.png，每張 16 條，條上方印 PDF 頁號。"""
import sys, pathlib, pymupdf
pdf, out = sys.argv[1], pathlib.Path(sys.argv[2])
d = pymupdf.open(pdf)
N = d.page_count - 1  # 末頁為數字化信息頁
strips = []
for i in range(N):
    p = d[i]; r = p.rect
    x0, x1 = ((0, r.width * 0.12) if i % 2 == 0 else (r.width * 0.86, r.width))
    pix = p.get_pixmap(matrix=pymupdf.Matrix(1.6, 1.6), clip=pymupdf.Rect(x0, r.height * 0.08, x1, r.height * 0.93))
    strips.append((i + 1, pix))
for k in range(0, N, 16):
    grp = strips[k:k + 16]
    w = sum(s.width + 12 for _, s in grp); h = max(s.height for _, s in grp) + 40
    doc = pymupdf.open(); pg = doc.new_page(width=w, height=h); x = 0
    for n, s in reversed(grp):  # 右起為前頁
        pg.insert_image(pymupdf.Rect(x, 40, x + s.width, 40 + s.height), pixmap=s)
        pg.insert_text((x + 2, 30), str(n), fontsize=22)
        x += s.width + 12
    pg.get_pixmap().save(out / f"banxin-{grp[0][0]:03d}-{grp[-1][0]:03d}.png")
