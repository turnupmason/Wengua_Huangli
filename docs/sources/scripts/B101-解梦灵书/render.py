"""
《解梦灵书》（B101）逐页渲染：校 sha256、页数 → 每 PDF 页（一页＝一个对开，右半叶先读）出
  pNN.png    整页 1.6 倍（看版面）
  pNNR.png   右半叶 2.4 倍（先读）
  pNNL.png   左半叶 2.4 倍
  pNNRt/Rb/Lt/Lb.png  半叶上下两段 3.6 倍（小字、表格放大复看）
  python -X utf8 -P -E docs/sources/scripts/B101-解梦灵书/render.py <《解梦灵书》.pdf> <输出目录>
图只放草稿区，不进 Git。
"""
import hashlib, sys
from pathlib import Path
import fitz  # pymupdf

SHA = 'c89c31cb415640ff35512b6514568f7a52b7bbebfdded17b497e839f24f8daca'
pdf, out = Path(sys.argv[1]), Path(sys.argv[2])
assert hashlib.sha256(pdf.read_bytes()).hexdigest() == SHA, 'sha256 与盘点不符'
assert pdf.stat().st_size == 18542671
out.mkdir(parents=True, exist_ok=True)
doc = fitz.open(pdf)
assert doc.page_count == 63, doc.page_count
for i, p in enumerate(doc, 1):
    W, H = p.rect.width, p.rect.height
    p.get_pixmap(matrix=fitz.Matrix(1.6, 1.6)).save(out / f'p{i:02d}.png')
    # 书本在扫描图中约占横向 0.14–0.87；版心在中线附近
    for tag, x0, x1 in (('R', 0.49, 0.875), ('L', 0.135, 0.51)):
        leaf = fitz.Rect(W * x0, 0, W * x1, H * 0.975)
        p.get_pixmap(matrix=fitz.Matrix(2.4, 2.4), clip=leaf).save(out / f'p{i:02d}{tag}.png')
        for h, y0, y1 in (('t', 0.0, 0.52), ('b', 0.45, 0.975)):
            p.get_pixmap(matrix=fitz.Matrix(3.6, 3.6), clip=fitz.Rect(leaf.x0, H * y0, leaf.x1, H * y1)).save(out / f'p{i:02d}{tag}{h}.png')
print('pages', doc.page_count, 'size', doc[0].rect, 'producer', doc.metadata.get('producer'))
