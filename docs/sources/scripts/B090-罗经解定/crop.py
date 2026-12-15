"""B090《罗经解定》疑误核定用裁图（复刻用，S6）。

用法：python -X utf8 -P -E crop.py <罗经解定.pdf> <输出目录> <PDF页> <x0> <y0> <x1> <y1> [倍数=8] [名]
- x0..y1 为页面比例（0–1，左上为原点），只渲染该矩形；
- 核对 sha256 与 240 页；输出灰度 PNG <名 or pNNN_x0_y0>.png 到输出目录（草稿区，不进 Git）。
"""
import hashlib, sys, pathlib
import pymupdf as fitz

SHA = "f66e81ed206a221052e684597e71260f8b102196a6b02b392ba50bf985b72f80"

src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
pno = int(sys.argv[3])
x0, y0, x1, y1 = map(float, sys.argv[4:8])
zoom = float(sys.argv[8]) if len(sys.argv) > 8 else 8.0
name = sys.argv[9] if len(sys.argv) > 9 else f"p{pno:03d}_{x0:.2f}_{y0:.2f}"
assert hashlib.sha256(src.read_bytes()).hexdigest() == SHA, "sha256 不符"
doc = fitz.open(src)
assert doc.page_count == 240
r = doc[pno - 1].rect
clip = fitz.Rect(r.x0 + r.width * x0, r.y0 + r.height * y0, r.x0 + r.width * x1, r.y0 + r.height * y1)
out.mkdir(parents=True, exist_ok=True)
doc[pno - 1].get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=clip, colorspace=fitz.csGRAY).save(out / f"{name}.png")
print(out / f"{name}.png")
