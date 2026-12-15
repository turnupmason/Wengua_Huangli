# B053 过目用缩略拼图：每张拼 n 个 PDF 页，自右向左排（合古籍翻页次序），图上标 PDF 页号
# 用法：python -X utf8 -P -E contact.py <pdf> <输出目录> <前缀> [每张页数=6] [倍数=0.9]
import sys, os, pymupdf
pdf, out, pre = sys.argv[1], sys.argv[2], sys.argv[3]
n = int(sys.argv[4]) if len(sys.argv) > 4 else 6
z = float(sys.argv[5]) if len(sys.argv) > 5 else 0.9
d = pymupdf.open(pdf)
os.makedirs(out, exist_ok=True)
for s in range(0, d.page_count, n):
    pages = list(range(s, min(s + n, d.page_count)))
    pix = [d[i].get_pixmap(matrix=pymupdf.Matrix(z, z)) for i in pages]
    w = max(p.width for p in pix); h = max(p.height for p in pix)
    doc = pymupdf.open(); pg = doc.new_page(width=w * n, height=h + 20)
    for k, (i, p) in enumerate(zip(pages, pix)):
        x = (n - 1 - k) * w
        pg.insert_image(pymupdf.Rect(x, 20, x + w, 20 + h), pixmap=p)
        pg.insert_text((x + 5, 15), f"p{i+1}", fontsize=14, color=(1, 0, 0))
    pg.get_pixmap().save(os.path.join(out, f"{pre}-c{s+1:03d}-{pages[-1]+1:03d}.png"))
print("done")
