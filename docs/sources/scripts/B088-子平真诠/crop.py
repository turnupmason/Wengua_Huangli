# B088 刻本命例附图（p150–p179）放大裁图：每页按上下两段（各含一组命例）裁出正文框，放大 3.2 倍，供逐格录小字注。
# 用法：python3 -X utf8 -P -E crop.py <PDF路径> <起页> <止页> <输出目录> [倍数=3.2]
# 坐标为 PDF 点（页宽约 440，高约 765），正文框约 y 100–650；上段 y 100–380，下段 y 370–650。输出不进 Git。
import sys, os, fitz
pdf, a, b, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
sc = float(sys.argv[5]) if len(sys.argv) > 5 else 3.2
os.makedirs(out, exist_ok=True)
d = fitz.open(pdf)
for p in range(a, b + 1):
    pg = d[p - 1]; w = pg.rect.width
    for k, (y0, y1) in (('u', (100, 385)), ('l', (365, 650))):
        pg.get_pixmap(matrix=fitz.Matrix(sc, sc), clip=fitz.Rect(15, y0, w - 15, y1), colorspace=fitz.csGRAY).save(f'{out}/p{p:03d}{k}.png')
print('cropped', a, b)
