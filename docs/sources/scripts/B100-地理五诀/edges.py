"""裁每頁左右兩緣（各 7% 寬，y 由參數定，預設 8%–93%）並排成聯張，逐頁讀版心（書名、卷次、葉碼）。
本書每 PDF 頁為半葉，版心落在左緣或右緣，兩緣都裁，避免奇偶判錯（banxin.py 在 p001 起奇偶相反）。
用法：python -X utf8 -P -E edges.py <pdf> <outdir> [起頁 止頁 [y0 y1 倍數]]
讀葉碼用：起頁 止頁 0.6 0.85 2.2（只裁葉碼段放大）。
輸出 edges-NNN-MMM.png，每張 14 頁；每頁兩條（左緣｜右緣），條頂印 PDF 頁號。"""
import sys, pathlib, pymupdf
pdf, out = sys.argv[1], pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
d = pymupdf.open(pdf)
a = int(sys.argv[3]) if len(sys.argv) > 3 else 1
b = int(sys.argv[4]) if len(sys.argv) > 4 else d.page_count - 1  # 末頁為數字化信息頁
y0, y1, z = (float(sys.argv[5]), float(sys.argv[6]), float(sys.argv[7])) if len(sys.argv) > 7 else (0.08, 0.93, 1.3)
def crop(p, x0, x1):
    r = p.rect
    return p.get_pixmap(matrix=pymupdf.Matrix(z, z), clip=pymupdf.Rect(r.width * x0, r.height * y0, r.width * x1, r.height * y1))
for k in range(a, b + 1, 14):
    grp = [(n, crop(d[n - 1], 0, 0.07), crop(d[n - 1], 0.93, 1)) for n in range(k, min(k + 14, b + 1))]
    cw = grp[0][1].width + grp[0][2].width + 30; h = grp[0][1].height + 40
    doc = pymupdf.open(); pg = doc.new_page(width=cw * len(grp), height=h)
    for j, (n, L, R) in enumerate(reversed(grp)):  # 右起為前頁
        x = j * cw
        pg.insert_text((x + 2, 28), str(n), fontsize=22)
        pg.insert_image(pymupdf.Rect(x, 40, x + L.width, 40 + L.height), pixmap=L)
        pg.insert_image(pymupdf.Rect(x + L.width + 6, 40, x + L.width + 6 + R.width, 40 + R.height), pixmap=R)
    pg.get_pixmap().save(out / f"edges{int(y0*100):02d}-{grp[0][0]:03d}-{grp[-1][0]:03d}.png")
