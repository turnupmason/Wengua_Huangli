# B085《选择》扫描 PDF 渲染（看图核对用）。
# 运行：python -X utf8 -P -E render.py <选择.pdf> <输出目录> <PDF页,…|起-止> [倍数=2.6] [裁切 top|bottom|left|right|full]
# 例：render.py 选择.pdf out 183,189 3 full ；输出 p183.png。AI 录入整理；创始人 2026-12-06 授权默认审定。
import sys
import fitz  # pymupdf

src, out, pages = sys.argv[1], sys.argv[2], sys.argv[3]
z = float(sys.argv[4]) if len(sys.argv) > 4 else 2.6
part = sys.argv[5] if len(sys.argv) > 5 else 'full'
doc = fitz.open(src)
ps = []
for t in pages.split(','):
    a, _, b = t.partition('-')
    ps += list(range(int(a), int(b or a) + 1))
for p in ps:
    pg = doc[p - 1]
    r = pg.rect
    clip = {'full': r, 'top': fitz.Rect(r.x0, r.y0, r.x1, r.y0 + r.height / 2), 'bottom': fitz.Rect(r.x0, r.y0 + r.height / 2, r.x1, r.y1),
            'left': fitz.Rect(r.x0, r.y0, r.x0 + r.width / 2, r.y1), 'right': fitz.Rect(r.x0 + r.width / 2, r.y0, r.x1, r.y1)}[part]
    pix = pg.get_pixmap(matrix=fitz.Matrix(z, z), clip=clip, colorspace=fitz.csGRAY)
    name = f'{out}/p{p:03d}' + ('' if part == 'full' else '-' + part) + '.png'
    pix.save(name)
    print(name, pix.width, pix.height)
