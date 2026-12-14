"""渲染指定 PDF 页（或页内区域）为 PNG 供看图核对。
用法：python -X utf8 -P -E render.py <pdf> <outdir> <scale> <页|起-止> [...]   页号为 PDF 页
      页号可带区域后缀 :t（上半）:b（下半），如 97:b
"""
import os, sys
import pymupdf

src, out, scale = sys.argv[1], sys.argv[2], float(sys.argv[3])
os.makedirs(out, exist_ok=True)
d = pymupdf.open(src)
for arg in sys.argv[4:]:
    part = ''
    if ':' in arg:
        arg, part = arg.split(':')
    a, b = (map(int, arg.split('-')) if '-' in arg else (int(arg), int(arg)))
    for p in range(a, b + 1):
        r = d[p - 1].rect
        clip = {'t': pymupdf.Rect(0, 0, r.width, r.height * .55), 'b': pymupdf.Rect(0, r.height * .45, r.width, r.height)}.get(part, r)
        d[p - 1].get_pixmap(matrix=pymupdf.Matrix(scale, scale), clip=clip).save(f'{out}/p{p:03d}{part}.png')
