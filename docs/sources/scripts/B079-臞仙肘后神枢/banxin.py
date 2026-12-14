"""B079 版心条拼图：把每页左右外缘（版心残留处）裁成竖条，按页拼成一张图，用来逐页找叶码。
python -X utf8 -P -E banxin.py <册> <页起> <页止> [倍数]  → %B079_IMG%/bx_v{册}_{起}-{止}.png
每页两条：先右缘（右叶版心），后左缘（左叶版心）；条顶标页号。"""
import sys, os, fitz
BOOK = os.path.expanduser(r'~/Desktop/Mac数据/Huangli/Recorded/臞仙肘後神樞{}.pdf')
OUT = os.environ.get('B079_IMG', '.')
v, a, b = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]); z = float(sys.argv[4]) if len(sys.argv) > 4 else 1.6
d = fitz.open(BOOK.format(v)); strips = []
for p in range(a, b + 1):
    pg = d[p - 1]; w, h = pg.rect.width, pg.rect.height
    for x0, x1 in ((0.925, 1.0), (0.0, 0.075)):
        strips.append((p, pg.get_pixmap(matrix=fitz.Matrix(z, z), clip=fitz.Rect(x0*w, 0.08*h, x1*w, 0.96*h))))
W = sum(s.width + 6 for _, s in strips); H = max(s.height for _, s in strips) + 30
doc = fitz.open(); page = doc.new_page(width=W, height=H); x = 0
for i, (p, s) in enumerate(strips):
    page.insert_image(fitz.Rect(x, 30, x + s.width, 30 + s.height), pixmap=s)
    if i % 2 == 0: page.insert_text((x + 2, 20), str(p), fontsize=18, color=(1, 0, 0))
    x += s.width + 6
doc[0].get_pixmap().save(os.path.join(OUT, f'bx_v{v}_{a}-{b}.png')); print('ok')
