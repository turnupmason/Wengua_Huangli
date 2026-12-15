r"""B083 裁图放大：从 render.py 输出的整页 PNG 裁一块并放大，供小字、存疑处重看（S6 疑误核定用）。
用法：python3 -X utf8 -P -E crop.py <整页 PNG> <输出 PNG> <x0> <y0> <x1> <y1> [放大倍数，默认 2]
坐标为 0–1 的比例（左上 0,0；右下 1,1），例：crop.py p126.png c.png 0 0.5 1 1 2 取下半页放大 2 倍。
图放草稿区，不进 Git。AI 录入整理；创始人 2026-12-06 授权默认审定。"""
import sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
x0, y0, x1, y1 = map(float, sys.argv[3:7]); k = float(sys.argv[7]) if len(sys.argv) > 7 else 2
im = Image.open(src); w, h = im.size
c = im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))
c.resize((int(c.width * k), int(c.height * k)), Image.LANCZOS).save(dst)
