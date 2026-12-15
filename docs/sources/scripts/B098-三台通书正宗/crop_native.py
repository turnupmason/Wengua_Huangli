# 按扫描原图分辨率裁图（PDF 内嵌 JPX 原图约 3985×3337 像素，渲染超过 zoom≈4.17 不再增加信息）：取内嵌原图像素直接裁，可再放大（只为看清，不增信息）。
# 用法: python -X utf8 -P -E crop_native.py <pdf> <页> <x0> <y0> <x1> <y1> <输出.png> [放大倍数=2] [对比度 0/1=1]
# x0..y1 是页面比例 0–1。AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
import sys, io, fitz
from PIL import Image, ImageOps
pdf, pg = sys.argv[1], int(sys.argv[2]); x0, y0, x1, y1 = map(float, sys.argv[3:7]); out = sys.argv[7]
up = float(sys.argv[8]) if len(sys.argv) > 8 else 2.0; ac = (sys.argv[9] if len(sys.argv) > 9 else '1') == '1'
doc = fitz.open(pdf); page = doc[pg - 1]
xref = max(page.get_images(full=True), key=lambda t: t[2] * t[3])[0]  # 最大的那张即整页扫描
pm = fitz.Pixmap(doc, xref)  # PIL 无 jpeg2k 解码器，用 MuPDF 解原图
im = Image.open(io.BytesIO(pm.tobytes('png'))).convert('L')
W, H = im.size
c = im.crop((int(W * x0), int(H * y0), int(W * x1), int(H * y1)))
if up != 1: c = c.resize((int(c.width * up), int(c.height * up)), Image.LANCZOS)
if ac: c = ImageOps.autocontrast(c, cutoff=1)
c.save(out); print(out, 'native', W, H, 'crop', c.size)
