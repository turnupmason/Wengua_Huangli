"""B096《起名指南》附录三 异体字表（PDF p139–p157）放大切图：取原扫描（1474×2240，1 位反相图），
翻回白底黑字，按栏间竖线把每页切成三栏，每栏整高一张（长边约 1560），供逐字看图录入。
用法：python -X utf8 -E -P render_p139_p157_zoom.py <PDF路径> <输出目录> [页 ...]
"""
import sys, io, pymupdf
from PIL import Image, ImageOps

pdf, out = sys.argv[1], sys.argv[2]
pages = [int(a) for a in sys.argv[3:]] or range(139, 158)
d = pymupdf.open(pdf)
for pno in pages:
    im = Image.open(io.BytesIO(d.extract_image(d[pno - 1].get_images()[0][0])["image"])).convert("L")
    if sum(im.resize((64, 64)).getdata()) < 64 * 64 * 128:  # 反相图翻回
        im = ImageOps.invert(im)
    w, h = im.size
    px = im.load()
    y0, y1 = int(h * .06), int(h * .86)
    dark = [sum(px[x, y] < 128 for y in range(y0, y1, 2)) for x in range(w)]
    # 栏间竖线（虚线）位置：按 800 宽整页图目测，奇数页约 372/532，偶数页约 318/478；在 ±25 内取暗像素最多的列
    k = w / 800
    exp = (372, 532) if pno % 2 else (318, 478)
    rules = [max(range(int((e - 25) * k), int((e + 25) * k)), key=lambda x: dark[x]) for e in exp]
    left, right = ((205, 725) if pno % 2 else (150, 675))
    bounds = [int(left * k), rules[0] - 8, rules[1] - 8, int(right * k)]
    for c in range(3):
        crop = im.crop((bounds[c] if c == 0 else bounds[c] + 10, y0, bounds[c + 1] + (16 if c < 2 else 0), y1))
        s = 1560 / crop.height
        crop.resize((int(crop.width * s), 1560), Image.LANCZOS).save(f"{out}/B096_p{pno}_c{c + 1}.png")
    print(pno, bounds)
