"""
《解梦灵书》中栏日表连看：把各半叶中栏横带按读序（每页先右半叶、后左半叶）上下拼成一张，便于逐格对读。
  python -X utf8 -P -E docs/sources/scripts/B101-解梦灵书/montage.py <pdf> <输出.png> <页起> <页止> [y0=0.34] [y1=0.48] [倍数=2.6]
每条横带左边留白写不出字，所以拼图顺序固定：pa R, pa L, pa+1 R, ……；读图时自上而下对应。
图只放草稿区，不进 Git。
"""
import sys
import fitz  # pymupdf

pdf, out, a, b = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
y0, y1, z = (float(x) for x in (sys.argv[5:8] + ['0.34', '0.48', '2.6'][len(sys.argv[5:8]):]))
doc = fitz.open(pdf)
LEAF = {'R': (0.49, 0.875), 'L': (0.135, 0.51)}
strips = []
for i in range(a, b + 1):
    p = doc[i - 1]
    W, H = p.rect.width, p.rect.height
    for s in 'RL':
        x0, x1 = LEAF[s]
        strips.append(p.get_pixmap(matrix=fitz.Matrix(z, z), clip=fitz.Rect(W * x0, H * y0, W * x1, H * y1)))
w = max(s.width for s in strips)
gap = 12
img = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, w, sum(s.height + gap for s in strips)), False)
img.clear_with(255)
y = 0
for s in strips:
    s2 = fitz.Pixmap(fitz.csRGB, s) if s.n != 3 or s.alpha else s
    s2.set_origin(0, y)
    img.copy(s2, s2.irect)
    y += s.height + gap
img.save(out)
print(out, img.width, img.height, len(strips))
