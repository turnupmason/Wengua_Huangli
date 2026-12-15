"""裁半页（上栏 t／下栏 b）或任意比例框，供放大看图。
用法：python -X utf8 -P -E half.py <页图目录> <页号> <t|b|x0,y0,x1,y1> <输出png> [放大倍数=1]"""
import sys
from PIL import Image
d, p, box, out = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4]
k = float(sys.argv[5]) if len(sys.argv) > 5 else 1
im = Image.open(f"{d}/p{p:03d}.png")
W, H = im.size
b = {'t': (0.03, 0.06, 0.97, 0.52), 'b': (0.03, 0.50, 0.97, 0.96)}.get(box) or tuple(float(v) for v in box.split(','))
im = im.crop((int(b[0]*W), int(b[1]*H), int(b[2]*W), int(b[3]*H)))
if k != 1:
    im = im.resize((int(im.width*k), int(im.height*k)))
im.save(out)
print(im.size)
