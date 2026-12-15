# 渲染《三台便览通书正宗》第1册扫描 PDF 为 PNG（草稿目录，不进 Git）。
# 用法: python -X utf8 -P -E render.py <pdf> <outdir> [zoom=2]
import sys, os, fitz
pdf, out = sys.argv[1], sys.argv[2]
zoom = float(sys.argv[3]) if len(sys.argv) > 3 else 2.0
os.makedirs(out, exist_ok=True)
doc = fitz.open(pdf)
print('pages', doc.page_count)
for i, p in enumerate(doc, 1):
    fn = os.path.join(out, f'p{i:03d}.png')
    if not os.path.exists(fn):
        p.get_pixmap(matrix=fitz.Matrix(zoom, zoom)).save(fn)
    if i == 1:
        print('size pt', p.rect, 'text len', len(p.get_text()))
print('meta', doc.metadata)
