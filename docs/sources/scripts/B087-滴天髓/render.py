"""渲染阐微扫描本（SSID-11335994_滴天髓闡微.pdf，516 页）供逐页视读。
用法：python3 -X utf8 -P -E render.py <阐微.pdf> <输出目录> [起页 止页]
输出：<输出目录>/r300/pNNN.png（300dpi 灰度整页，裁切放大用）、<输出目录>/sq60/pNNN.png（r300 横向压到 0.6，供 Vision 认命例横排块：字距大时 Vision 认不出，压窄后可认）、<输出目录>/h200/pNNN_R.png 与 pNNN_L.png（200dpi 右半、左半，竖排右起先看 R）。
图不进 Git。"""
import sys, os
import pymupdf
src, out = sys.argv[1], sys.argv[2]
a, b = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1, 10**6)
d = pymupdf.open(src)
for sub in ('r300', 'h200', 'sq60'):
    os.makedirs(os.path.join(out, sub), exist_ok=True)
for i in range(max(a, 1) - 1, min(b, d.page_count)):
    n = i + 1
    pg = d[i]
    p300 = os.path.join(out, 'r300', f'p{n:03d}.png')
    if not os.path.exists(p300):
        pg.get_pixmap(dpi=300, colorspace=pymupdf.csGRAY).save(p300)
    psq = os.path.join(out, 'sq60', f'p{n:03d}.png')
    if not os.path.exists(psq):
        from PIL import Image
        im = Image.open(p300); im.resize((int(im.width * 0.6), im.height)).save(psq)
    r = pg.rect
    mid = r.x0 + r.width / 2
    over = r.width * 0.04  # 两半各多留 4%，跨中缝的一列不被切断
    for tag, clip in (('R', pymupdf.Rect(mid - over, r.y0, r.x1, r.y1)), ('L', pymupdf.Rect(r.x0, r.y0, mid + over, r.y1))):
        ph = os.path.join(out, 'h200', f'p{n:03d}_{tag}.png')
        if not os.path.exists(ph):
            pg.get_pixmap(dpi=200, clip=clip, colorspace=pymupdf.csGRAY).save(ph)
print('done', d.page_count)
