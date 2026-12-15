# B066 渲染：python -X utf8 -P -E render.py <pdf> <outdir> <first> <last> [zoom] [half]
# half: R=右半页 L=左半页 A=整页（默认）。页码为 PDF 1 起。图只放草稿区，不进 Git。
import sys, fitz
pdf, out, a, b = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
zoom = float(sys.argv[5]) if len(sys.argv) > 5 else 2.0
half = sys.argv[6] if len(sys.argv) > 6 else "A"
d = fitz.open(pdf)
for p in range(a, b + 1):
    pg = d[p - 1]; r = pg.rect
    if half == "R": clip = fitz.Rect(r.x0 + r.width / 2, r.y0, r.x1, r.y1)
    elif half == "L": clip = fitz.Rect(r.x0, r.y0, r.x0 + r.width / 2, r.y1)
    else: clip = r
    pg.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=clip).save(f"{out}/p{p:03d}{'' if half == 'A' else half}.png")
