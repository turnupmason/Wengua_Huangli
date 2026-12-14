# 道藏本对勘 PDF 渲染：python -X utf8 -P -E render_pdf.py <pdf> <outdir> <页码(1起，可写 3-7,12)> [zoom=2] [clip=上|下|左|右|全]
# 扫描页无文字层，渲染成 PNG 后看图核对；clip 取半页便于放大看小字。
import sys, os, pymupdf
pdf, out, spec = sys.argv[1], sys.argv[2], sys.argv[3]
zoom = float(sys.argv[4]) if len(sys.argv) > 4 else 2
clip = sys.argv[5] if len(sys.argv) > 5 else '全'
os.makedirs(out, exist_ok=True)
doc = pymupdf.open(pdf)
pages = []
for part in spec.split(','):
    a, _, b = part.partition('-')
    pages += range(int(a), int(b or a) + 1)
for n in pages:
    pg = doc[n - 1]; r = pg.rect
    box = {'全': r, '上': pymupdf.Rect(0, 0, r.x1, r.y1 / 2), '下': pymupdf.Rect(0, r.y1 / 2, r.x1, r.y1),
           '右': pymupdf.Rect(r.x1 / 2, 0, r.x1, r.y1), '左': pymupdf.Rect(0, 0, r.x1 / 2, r.y1)}[clip]
    pg.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), clip=box).save(os.path.join(out, f'p{n:03d}{"" if clip == "全" else clip}.png'))
print(len(pages), 'pages')
