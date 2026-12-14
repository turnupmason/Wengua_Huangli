# B072 版心条拼图：把每页左叶左缘、右叶右缘的版心裁下并排，供逐页核叶次（S1）
# 用法：python -X utf8 -P -E banxin.py <PDF> <输出目录> <缩放> <页起> <页止> （只取版心窄条与高 12%–80%）
import sys, os
sys.path.append(os.path.expanduser("~/AppData/Roaming/Python/Python312/site-packages"))
import pymupdf
from PIL import Image

pdf, out, s, a, b = sys.argv[1], sys.argv[2], float(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
lx = (0.022, 0.055); rx = (0.945, 0.978)  # 版心大致位置（页宽分数），个别页偏移时看整页图
d = pymupdf.open(pdf)
strips = []
for n in range(a, b + 1):
    p = d[n - 1]; W, H = p.rect.width, p.rect.height
    for tag, (x0, x1) in (("R", rx), ("L", lx)):
        pm = p.get_pixmap(matrix=pymupdf.Matrix(s, s), clip=pymupdf.Rect(x0 * W, 0.12 * H, x1 * W, 0.80 * H))
        strips.append(Image.frombytes("RGB", (pm.width, pm.height), pm.samples))
w = sum(i.width for i in strips) + 6 * len(strips); h = max(i.height for i in strips)
m = Image.new("RGB", (w, h), "white"); x = 0
for i in strips:
    m.paste(i, (x, 0)); x += i.width + 6
m.save(os.path.join(out, f"banxin_{a:02d}-{b:02d}.png"))
print("strips", len(strips), "order: 每页先 R 后 L")
