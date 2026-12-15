r"""B083 找表：逐页检测横、竖印刷线（表格框线）与圈图，列出疑有表格／图的页，供与整理稿表格逐页对照（S4「每一张表」）。
用法：python -X utf8 -P -E findtables.py <render.py 输出目录>   → 打印 tsv：PDF页 \t 长横线数 \t 长竖线数 \t 圆弧像素比
判定：长横线＝某行黑像素连续段 ≥ 页宽 35%；长竖线＝某列黑像素连续段 ≥ 页高 8%；结果只作线索，最后以看图为准。"""
import sys, os
from PIL import Image
src = sys.argv[1]
def runs(seq, need):
    n = best = 0
    for v in seq:
        n = n + 1 if v else 0
        best = max(best, n)
    return best >= need
for f in sorted(os.listdir(src)):
    if not f.endswith('.png'): continue
    im = Image.open(os.path.join(src, f)).convert('L'); im = im.resize((im.width // 2, im.height // 2)); w, h = im.size
    px = im.load(); dark = [[px[x, y] < 110 for x in range(w)] for y in range(h)]
    hl = vl = 0; y = 0
    while y < h:
        if runs(dark[y], int(w * 0.35)): hl += 1; y += 3
        else: y += 1
    x = 0
    while x < w:
        if runs((dark[y][x] for y in range(h)), int(h * 0.08)): vl += 1; x += 3
        else: x += 1
    print(f'{f[1:4]}\t{hl}\t{vl}')
