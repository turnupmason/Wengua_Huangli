# B053《遵生八笺》两册扫描 PDF 渲染为 PNG（只作过目用，图不进 Git）
# 用法：python -X utf8 -P -E render.py <pdf> <输出目录> <前缀> [页号起 页号止] [倍数]
# 页号为 PDF 页（1 起）。缩略总览另用 contact.py。
import sys, os, pymupdf
pdf, out, pre = sys.argv[1], sys.argv[2], sys.argv[3]
d = pymupdf.open(pdf)
a = int(sys.argv[4]) if len(sys.argv) > 4 else 1
b = int(sys.argv[5]) if len(sys.argv) > 5 else d.page_count
z = float(sys.argv[6]) if len(sys.argv) > 6 else 1.6
os.makedirs(out, exist_ok=True)
for i in range(a, b + 1):
    d[i - 1].get_pixmap(matrix=pymupdf.Matrix(z, z)).save(os.path.join(out, f"{pre}-{i:03d}.png"))
print("rendered", a, b, "zoom", z)
