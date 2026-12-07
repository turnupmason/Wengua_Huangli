# usage: python -W ignore zoom.py <pdf_page_1based> <x0> <y0> <x1> <y1> [scale]
# x/y are fractions 0..1 of the page; writes zoom/pNNN_x0_y0.png at scale (default 5)
import fitz, sys
d = fitz.open('C:/Users/wtmas/Desktop/Huangli/Recorded/协纪辨方书.pdf')
n = int(sys.argv[1]); x0, y0, x1, y1 = map(float, sys.argv[2:6]); s = float(sys.argv[6]) if len(sys.argv) > 6 else 5
pg = d[n-1]; r = pg.rect
clip = fitz.Rect(r.x0 + x0*r.width, r.y0 + y0*r.height, r.x0 + x1*r.width, r.y0 + y1*r.height)
f = f'C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad/zoom/p{n:03d}_{x0:.2f}_{y0:.2f}.png'
pg.get_pixmap(matrix=fitz.Matrix(s, s), clip=clip).save(f); print(f)
