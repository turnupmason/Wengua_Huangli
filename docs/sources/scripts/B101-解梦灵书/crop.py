"""
《解梦灵书》裁图放大：读某页某半叶的一段横带（上栏图题、中栏日表、下栏梦象），看小字用。
  python -X utf8 -P -E docs/sources/scripts/B101-解梦灵书/crop.py <pdf> <输出目录> <页起> <页止> <R|L|RL> <y0> <y1> [倍数=3]
  y0、y1 为页高比例（0–1）；半叶横向范围与 render.py 相同。输出 pNN{R|L}_{y0}-{y1}.png。
例：中栏日表约在 0.33–0.50：crop.py 书.pdf out 2 37 RL 0.33 0.50
图只放草稿区，不进 Git。
"""
import sys
from pathlib import Path
import fitz  # pymupdf

pdf, out, a, b, sides, y0, y1 = sys.argv[1], Path(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5], float(sys.argv[6]), float(sys.argv[7])
z = float(sys.argv[8]) if len(sys.argv) > 8 else 3
out.mkdir(parents=True, exist_ok=True)
doc = fitz.open(pdf)
LEAF = {'R': (0.49, 0.875), 'L': (0.135, 0.51)}
for i in range(a, b + 1):
    p = doc[i - 1]
    W, H = p.rect.width, p.rect.height
    for s in sides:
        x0, x1 = LEAF[s]
        p.get_pixmap(matrix=fitz.Matrix(z, z), clip=fitz.Rect(W * x0, H * y0, W * x1, H * y1)).save(out / f'p{i:02d}{s}_{y0}-{y1}.png')
