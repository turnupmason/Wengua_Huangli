"""B090《罗经解定》圆盘图逐扇区转正裁图（复刻用，S4 读 p079、p101、p200 等圆图细字）。

用法：python3 -X utf8 -P -E disk_sectors.py <罗经解定.pdf> <输出目录> <PDF页> <cx> <cy> <r> <扇区数> [起角=0] [放大=4] [内半径比=0]
- cx、cy 为圆心占页宽、页高的比例，r 为外半径占页宽的比例；起角为第 1 扇区中线自正上方顺时针的度数。
- 书中圆图的字头朝圆心：把每个扇区转到正下方即成正字。逐扇区输出 <页>_s<序>.png（序从正上方顺时针数）。
- 取扫描原像素（1624×2297 CCITT），LANCZOS 放大；核对 sha256 与 240 页。输出放草稿目录，不进 Git。
"""
import hashlib, io, math, sys, pathlib
import pymupdf as fitz
from PIL import Image, ImageFilter

SHA = "f66e81ed206a221052e684597e71260f8b102196a6b02b392ba50bf985b72f80"
a = sys.argv
src, out, pno = pathlib.Path(a[1]), pathlib.Path(a[2]), int(a[3])
cx, cy, r, n = float(a[4]), float(a[5]), float(a[6]), int(a[7])
start = float(a[8]) if len(a) > 8 else 0.0
k = float(a[9]) if len(a) > 9 else 4.0
rin = float(a[10]) if len(a) > 10 else 0.0
assert hashlib.sha256(src.read_bytes()).hexdigest() == SHA, "sha256 不符"
doc = fitz.open(src)
assert doc.page_count == 240
xref = doc[pno - 1].get_images(full=True)[0][0]
im = Image.open(io.BytesIO(fitz.Pixmap(doc, xref).tobytes("png"))).convert("L")
W, H = im.size
X, Y, R = cx * W, cy * H, r * W
disk = im.crop((int(X - R), int(Y - R), int(X + R), int(Y + R))).filter(ImageFilter.GaussianBlur(0.6))
disk = disk.resize((int(disk.width * k), int(disk.height * k)), Image.LANCZOS)
D = disk.width
half = math.sin(math.pi / n) * D / 2 * 1.25  # 扇区外弧半宽，略放宽以免切字
out.mkdir(parents=True, exist_ok=True)
for i in range(n):
    ang = start + i * 360.0 / n            # 自正上方顺时针
    rot = disk.rotate(180 - ang, fillcolor=255)  # PIL 逆时针为正：把该扇区转到正下方
    top = int(D / 2 + rin * D / 2)
    rot.crop((int(D / 2 - half), top, int(D / 2 + half), D)).save(out / f"p{pno:03d}_s{i + 1:02d}.png")
print("wrote", n, "sectors to", out)
