"""B018 另本（增补四库未收方术汇刊本《增补选择通书玉匣记》148 页扫描）渲染脚本。

用法：python -X utf8 -P -E huikan-render.py <pdf> <outdir> [起页 止页] [--half]
  直接取出每页内嵌的扫描图（1820×3185 左右），缩到宽 1100 存 pNNN.png；
  --half 另存上下两半（pNNN-a.png 上半、pNNN-b.png 下半，宽 1400），小字看半页。
文件不进 Git；只把脚本入库，图存草稿区。
"""
import sys, fitz, os
src, out = sys.argv[1], sys.argv[2]
args = [a for a in sys.argv[3:] if not a.startswith('--')]
half = '--half' in sys.argv
d = fitz.open(src)
a, b = (int(args[0]), int(args[1])) if args else (1, d.page_count)
os.makedirs(out, exist_ok=True)
for n in range(a, b + 1):
    pg = d[n - 1]
    pix = pg.get_pixmap(matrix=fitz.Matrix(1100 / pg.rect.width, 1100 / pg.rect.width))
    pix.save(os.path.join(out, f'p{n:03d}.png'))
    if half:
        r = pg.rect
        z = 1400 / r.width
        for tag, clip in (('a', fitz.Rect(0, 0, r.width, r.height / 2 + 10)),
                          ('b', fitz.Rect(0, r.height / 2 - 10, r.width, r.height))):
            pg.get_pixmap(matrix=fitz.Matrix(z, z), clip=clip).save(os.path.join(out, f'p{n:03d}-{tag}.png'))
print('done', a, b)
