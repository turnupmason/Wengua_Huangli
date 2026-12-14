"""渲染 B085《选择》某页（互核 B079 用）。python -X utf8 -P -E b085page.py <pdf页> [倍数] [裁 x0,y0,x1,y1 比例]"""
import sys, os, fitz
d = fitz.open(os.path.expanduser(r'~/Desktop/Mac数据/Huangli/Recorded/选择.pdf'))
p = int(sys.argv[1]); z = float(sys.argv[2]) if len(sys.argv) > 2 else 2.0
pg = d[p - 1]; w, h = pg.rect.width, pg.rect.height
clip = fitz.Rect(*[float(v) * (w if i % 2 == 0 else h) for i, v in enumerate(sys.argv[3].split(','))]) if len(sys.argv) > 3 else pg.rect
out = os.path.join(os.environ.get('B079_IMG', '.'), f'b085p{p}' + ('' if len(sys.argv) <= 3 else '_' + sys.argv[3].replace(',', '_')) + '.png')
pg.get_pixmap(matrix=fitz.Matrix(z, z), clip=clip).save(out); print(out)
