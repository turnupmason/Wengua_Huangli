"""B049：按比例裁一块页面放大看（核字用）。
用法：python -X utf8 -P -E crop.py <pdf> <page> <x0> <y0> <x1> <y1> <zoom> <out.png>
x0..y1 为 0–1 的比例（左上为 0,0）。"""
import sys, fitz
pdf, pg = sys.argv[1], int(sys.argv[2])
x0, y0, x1, y1 = map(float, sys.argv[3:7]); z = float(sys.argv[7]); out = sys.argv[8]
p = fitz.open(pdf)[pg - 1]; r = p.rect
clip = fitz.Rect(r.x0 + r.width * x0, r.y0 + r.height * y0, r.x0 + r.width * x1, r.y0 + r.height * y1)
p.get_pixmap(matrix=fitz.Matrix(z, z), clip=clip).save(out)
# 可选第 9 个参数：旋转角度（90/180/270），看倒排、横排小字用
if len(sys.argv) > 9:
    import os
    m = fitz.Matrix(z, z).prerotate(int(sys.argv[9]))
    p.get_pixmap(matrix=m, clip=clip).save(out)
