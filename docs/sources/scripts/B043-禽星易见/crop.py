# 用法: python3 -X utf8 -P -E crop.py <pdf页> <倍数> <左0-1> <上0-1> <右0-1> <下0-1>
# 例: crop.py 24 3 0 0 1 0.5  -> 第24页上半页放大3倍，存 $B043_OUT/crop/p024_x3_0_0_1_0.5.png
import sys, pymupdf
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))  # -P 不加脚本目录
from _paths import PDF, OUT
d = pymupdf.open(PDF); n = int(sys.argv[1]); z = float(sys.argv[2]); l, t, r, b = map(float, sys.argv[3:7])
pg = d[n - 1]; R = pg.rect
clip = pymupdf.Rect(R.x0 + l * R.width, R.y0 + t * R.height, R.x0 + r * R.width, R.y0 + b * R.height)
(OUT / 'crop').mkdir(parents=True, exist_ok=True)
out = OUT / 'crop' / f'p{n:03d}_x{z:g}_{l:g}_{t:g}_{r:g}_{b:g}.png'
pg.get_pixmap(matrix=pymupdf.Matrix(z, z), clip=clip).save(out); print(out)
