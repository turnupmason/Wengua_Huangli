# B088 刻本任意区域放大（PDF 点坐标），看双行小注用。
# 用法：python3 -X utf8 -P -E zoom.py <PDF路径> <页> <x0> <y0> <x1> <y1> <倍数> <输出png>
import sys, fitz
pdf = sys.argv[1]; p, x0, y0, x1, y1 = map(int, sys.argv[2:7]); sc = float(sys.argv[7])
fitz.open(pdf)[p - 1].get_pixmap(matrix=fitz.Matrix(sc, sc), clip=fitz.Rect(x0, y0, x1, y1), colorspace=fitz.csGRAY).save(sys.argv[8])
