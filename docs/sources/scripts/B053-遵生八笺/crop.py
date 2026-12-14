# B053 裁图放大：裁出某页某区域（按页面比例 x0 y0 x1 y1，0–1）放大渲染，看小字、版心叶码
# 用法：python -X utf8 -P -E crop.py <pdf> <PDF页号> <x0> <y0> <x1> <y1> <倍数> <输出png>
import sys, pymupdf
pdf, pno = sys.argv[1], int(sys.argv[2])
x0, y0, x1, y1, z = map(float, sys.argv[3:8])
d = pymupdf.open(pdf); r = d[pno - 1].rect
clip = pymupdf.Rect(r.width * x0, r.height * y0, r.width * x1, r.height * y1)
d[pno - 1].get_pixmap(matrix=pymupdf.Matrix(z, z), clip=clip).save(sys.argv[8])
print("ok", sys.argv[8])
