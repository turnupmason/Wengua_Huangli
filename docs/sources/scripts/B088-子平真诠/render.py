# B088 九州影印刻本（增补四库未收方术汇刊 第1辑 子平真诠）逐页渲染，供逐页录文核对。
# 用法：python3 -X utf8 -P -E render.py <PDF路径> <起页> <止页> <输出目录> [倍数=2] [half]
#   half：每页再切上下两半各一张（小字放大用）。输出不进 Git。
import sys, os, fitz
pdf, a, b, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
sc = float(sys.argv[5]) if len(sys.argv) > 5 else 2.0
half = len(sys.argv) > 6 and sys.argv[6] == 'half'
os.makedirs(out, exist_ok=True)
d = fitz.open(pdf)
for p in range(a, b + 1):
    pg = d[p - 1]; r = pg.rect; m = fitz.Matrix(sc, sc)
    if half:
        for k, clip in (('a', fitz.Rect(0, 0, r.width, r.height / 2 + 10)), ('b', fitz.Rect(0, r.height / 2 - 10, r.width, r.height))):
            pg.get_pixmap(matrix=m, clip=clip, colorspace=fitz.csGRAY).save(f'{out}/p{p:03d}{k}.png')
    else:
        pg.get_pixmap(matrix=m, colorspace=fitz.csGRAY).save(f'{out}/p{p:03d}.png')
print('rendered', a, b)
