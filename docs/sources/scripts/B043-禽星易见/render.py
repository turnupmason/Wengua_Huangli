# 渲染影印本整页成 PNG：python3 -X utf8 -P -E render.py <倍数> <起页> <止页>，输出到 $B043_OUT/png/pNNN.png
import sys, pymupdf
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))  # -P 不加脚本目录
from _paths import PDF, OUT
d = pymupdf.open(PDF); z = float(sys.argv[1]); a = int(sys.argv[2]); b = int(sys.argv[3])
(OUT / 'png').mkdir(parents=True, exist_ok=True)
for i in range(a - 1, b):
    pix = d[i].get_pixmap(matrix=pymupdf.Matrix(z, z)); pix.save(OUT / 'png' / f'p{i + 1:03d}.png')
    print(i + 1, pix.width, pix.height)
