"""B092 指定页（可裁区域）放大渲染，复核单字用（2026-12-14 复核字库改字时建）。

用法：python3 -X utf8 -P -E render_crop.py <PDF 路径> <输出目录> <页>[:x0,y0,x1,y1] ... [--zoom 6]
- 页为 PDF 页号（1 起）；裁区为页面比例 0–1（如 21:0,0.3,1,0.6）。
- 开头断言 sha256 与页数，与 B092-B096-起名/render.py 相同。输出在草稿区，不进 Git。
"""
import hashlib, pathlib, sys
import pymupdf as fitz

SHA = 'a918e177cb11cb9ebc3a9e891fb691c08c053de4f2b7f83cf6f162e245dc5d2c'
args = sys.argv[1:]
zoom = 6.0
if '--zoom' in args:
    i = args.index('--zoom'); zoom = float(args[i + 1]); del args[i:i + 2]
pdf, out, specs = pathlib.Path(args[0]), pathlib.Path(args[1]), args[2:]
assert hashlib.sha256(pdf.read_bytes()).hexdigest() == SHA, 'sha256 不符'
doc = fitz.open(pdf)
assert doc.page_count == 228, doc.page_count
out.mkdir(parents=True, exist_ok=True)
for s in specs:
    pno, _, box = s.partition(':')
    pg = doc[int(pno) - 1]
    r = pg.rect
    clip = r
    if box:
        x0, y0, x1, y1 = map(float, box.split(','))
        clip = fitz.Rect(r.x0 + r.width * x0, r.y0 + r.height * y0, r.x0 + r.width * x1, r.y0 + r.height * y1)
    name = f'p{int(pno):03d}' + (('_' + box.replace(',', '-')) if box else '') + f'_z{zoom:g}.png'
    pg.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=clip, colorspace=fitz.csGRAY).save(out / name)
    print(out / name)
