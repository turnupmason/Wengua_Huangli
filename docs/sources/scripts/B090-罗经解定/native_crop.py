"""B090《罗经解定》按扫描原像素裁图（复刻用，S4/S6 读圆盘图细字）。

用法：python3 -X utf8 -P -E native_crop.py <罗经解定.pdf> <输出目录> <PDF页> <x0> <y0> <x1> <y1> [放大=4] [旋转度=0] [名]
- 每页是一张 1624×2297 的 CCITT 黑白扫描图（约 300dpi），crop.py 的矢量放大会把黑白锯齿一起放大；
  本脚本取原像素、裁比例矩形、用 LANCZOS 放大并略加平滑，再按需逆时针旋转（读圆盘外圈的径向小字）。
- 核对 sha256 与 240 页；输出 PNG 到草稿目录，不进 Git。
"""
import hashlib, io, sys, pathlib
import pymupdf as fitz
from PIL import Image, ImageFilter

SHA = "f66e81ed206a221052e684597e71260f8b102196a6b02b392ba50bf985b72f80"
src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
pno = int(sys.argv[3])
x0, y0, x1, y1 = map(float, sys.argv[4:8])
k = float(sys.argv[8]) if len(sys.argv) > 8 else 4.0
rot = float(sys.argv[9]) if len(sys.argv) > 9 else 0.0
name = sys.argv[10] if len(sys.argv) > 10 else f"n{pno:03d}_{x0:.2f}_{y0:.2f}"
assert hashlib.sha256(src.read_bytes()).hexdigest() == SHA, "sha256 不符"
doc = fitz.open(src)
assert doc.page_count == 240
xref = doc[pno - 1].get_images(full=True)[0][0]
im = Image.open(io.BytesIO(fitz.Pixmap(doc, xref).tobytes("png"))).convert("L")
W, H = im.size
im = im.crop((int(W * x0), int(H * y0), int(W * x1), int(H * y1)))
im = im.filter(ImageFilter.GaussianBlur(0.6)).resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
if rot:
    im = im.rotate(rot, expand=True, fillcolor=255)
out.mkdir(parents=True, exist_ok=True)
im.save(out / f"{name}.png")
print(out / f"{name}.png", im.size)
