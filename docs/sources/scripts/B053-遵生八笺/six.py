# B053 细读拼图：指定若干 PDF 页（自右向左排），裁去天头地脚后按倍数渲染，逐字录入用
# 用法：python -X utf8 -P -E six.py <pdf> <输出png> <倍数> <页号1> [页号2 ...]
import sys, pymupdf
pdf, out, z = sys.argv[1], sys.argv[2], float(sys.argv[3])
pages = [int(x) for x in sys.argv[4:]]
d = pymupdf.open(pdf)
pix = []
for p in pages:
    r = d[p - 1].rect
    pix.append(d[p - 1].get_pixmap(matrix=pymupdf.Matrix(z, z), clip=pymupdf.Rect(0, r.height * 0.13, r.width, r.height * 0.97)))
w = sum(p.width for p in pix); h = max(p.height for p in pix)
doc = pymupdf.open(); pg = doc.new_page(width=w, height=h + 18)
x = w
for p, pno in zip(pix, pages):
    x -= p.width
    pg.insert_image(pymupdf.Rect(x, 18, x + p.width, 18 + p.height), pixmap=p)
    pg.insert_text((x + 4, 14), f"p{pno}", fontsize=12, color=(1, 0, 0))
pg.get_pixmap().save(out)
print("ok", out)
