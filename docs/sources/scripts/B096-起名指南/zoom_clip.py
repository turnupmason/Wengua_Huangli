"""B096 按区域再放大：坐标按 S/qm/B096/pNNN.png（宽 800）像素给，取原扫描分辨率放大 3 倍。
用法：python -X utf8 -E -P zoom_clip.py <PDF> <输出目录> <页> <x0> <y0> <x1> <y1> [标签]
"""
import sys, io, pymupdf
from PIL import Image, ImageOps

pdf, out, pno = sys.argv[1], sys.argv[2], int(sys.argv[3])
x0, y0, x1, y1 = map(int, sys.argv[4:8])
tag = sys.argv[8] if len(sys.argv) > 8 else f"{x0}_{y0}"
d = pymupdf.open(pdf)
im = Image.open(io.BytesIO(d.extract_image(d[pno - 1].get_images()[0][0])["image"])).convert("L")
if sum(im.resize((64, 64)).get_flattened_data() if hasattr(im, "get_flattened_data") else im.resize((64, 64)).getdata()) < 64 * 64 * 128:
    im = ImageOps.invert(im)
k = im.width / 800
c = im.crop((int(x0 * k), int(y0 * k), int(x1 * k), int(y1 * k)))
c.resize((c.width * 3, c.height * 3), Image.LANCZOS).save(f"{out}/B096_p{pno}_z_{tag}.png")
