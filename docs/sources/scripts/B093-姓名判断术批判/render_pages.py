"""B093 补齐（2026-12-14）按页渲染：只渲染要核的 PDF 页，整页 2.2 倍＋上下半页 3.3 倍（同 B092-B096-起名/render.py 口径）。

用法：python -X utf8 -P -E render_pages.py <PDF> <输出目录> 145 136-139 ...
输出含原书图像，放草稿区，不进 Git。
"""
import hashlib, pathlib, sys
import pymupdf as fitz

SHA = '517d6a859cf20e9f8e98d59790a9d276686424458a9a1b4d7f80cc99ab59fa99'
pdf, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
assert hashlib.sha256(pdf.read_bytes()).hexdigest() == SHA, 'sha256 不符'
doc = fitz.open(pdf)
assert doc.page_count == 272
out.mkdir(parents=True, exist_ok=True)
pages = []
for a in sys.argv[3:]:
    lo, _, hi = a.partition('-')
    pages += range(int(lo), int(hi or lo) + 1)
for i in pages:
    pg = doc[i - 1]
    r = pg.rect
    pg.get_pixmap(matrix=fitz.Matrix(2.2, 2.2), colorspace=fitz.csGRAY).save(out / f'p{i:03d}.png')
    for tag, clip in (('a', fitz.Rect(r.x0, r.y0, r.x1, r.y0 + r.height * 0.55)),
                      ('b', fitz.Rect(r.x0, r.y0 + r.height * 0.45, r.x1, r.y1))):
        pg.get_pixmap(matrix=fitz.Matrix(3.3, 3.3), clip=clip, colorspace=fitz.csGRAY).save(out / f'p{i:03d}{tag}.png')
print(len(pages), 'pages ->', out)
