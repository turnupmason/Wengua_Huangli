# 国图藏《御定星曆考原》第 3 冊（卷四）扫描 PDF：逐页渲染成半页 PNG，并给出阅读顺序表。
# 用法：python -X utf8 -P -E render_pdf.py <NLC892-…_第3冊.pdf> <输出目录> [缩放=0.45]
# 体例：PDF 第 1、42 页为封面封底（单页）；第 2–41 页为对开，右半（a）先读、左半（b）后读。
# 正文从 p02b 起到 p40a 止，共 76 个半页（H1–H76）；p02a、p40b、p41a、p41b 空白。
# 放大看小字：把缩放改成 0.9 并用 clip 裁上下半页（见 books/B008/kanben.md 所列 zoom 图）。
import hashlib, os, sys
import pymupdf

pdf, out = sys.argv[1], sys.argv[2]
zoom = float(sys.argv[3]) if len(sys.argv) > 3 else 0.45
os.makedirs(out, exist_ok=True)
raw = open(pdf, 'rb').read()
print('bytes', len(raw), 'sha256', hashlib.sha256(raw).hexdigest())
d = pymupdf.open(pdf)
print('pages', d.page_count)
for i, p in enumerate(d):
    r = p.rect
    if i in (0, d.page_count - 1):
        p.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom)).save(os.path.join(out, f'p{i + 1:02d}.png'))
        continue
    m = r.width / 2
    for tag, clip in (('a', pymupdf.Rect(m - 40, 0, r.width, r.height)), ('b', pymupdf.Rect(0, 0, m + 40, r.height))):
        p.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), clip=clip).save(os.path.join(out, f'p{i + 1:02d}{tag}.png'))
order = ['p02b'] + [f'p{n:02d}{t}' for n in range(3, 40) for t in 'ab'] + ['p40a']
assert len(order) == 76
open(os.path.join(out, 'order.txt'), 'w').write('\n'.join(f'H{i + 1}\t{o}' for i, o in enumerate(order)))
print('text half-pages', len(order))
