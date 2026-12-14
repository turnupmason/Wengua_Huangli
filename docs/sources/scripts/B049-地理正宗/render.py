"""B049《地理正宗》上冊：渲染 PDF 页为 PNG（不进 Git）。
用法：python -X utf8 -P -E render.py <pdf> <outdir> [zoom=2.0] [pages=1-153] [crop=full|top|bottom|right|left]
同时打印 sha256、字节数、页数（S1 登记核对）。"""
import sys, os, hashlib, fitz
pdf, out = sys.argv[1], sys.argv[2]
zoom = float(sys.argv[3]) if len(sys.argv) > 3 else 2.0
rng = sys.argv[4] if len(sys.argv) > 4 else None
crop = sys.argv[5] if len(sys.argv) > 5 else 'full'
os.makedirs(out, exist_ok=True)
data = open(pdf, 'rb').read()
doc = fitz.open(pdf)
print('bytes', len(data), 'sha256', hashlib.sha256(data).hexdigest(), 'pages', doc.page_count,
      'text_layer_chars', sum(len(p.get_text()) for p in doc))
a, b = (1, doc.page_count) if not rng else map(int, rng.split('-'))
for i in range(a, b + 1):
    p = doc[i - 1]; r = p.rect
    clips = {'full': r, 'top': fitz.Rect(r.x0, r.y0, r.x1, r.y0 + r.height / 2),
             'bottom': fitz.Rect(r.x0, r.y0 + r.height / 2, r.x1, r.y1),
             'right': fitz.Rect(r.x0 + r.width / 2, r.y0, r.x1, r.y1),
             'left': fitz.Rect(r.x0, r.y0, r.x0 + r.width / 2, r.y1)}
    p.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=clips[crop]).save(os.path.join(out, f'p{i:03d}-{crop}.png'))
