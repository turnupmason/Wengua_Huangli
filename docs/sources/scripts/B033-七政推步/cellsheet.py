# B033 加減立成疑格成批看图（S6）：给「表名|宮|度|量」清单，按 JSON 片段定位到册页、竖栏、格位，
# 裁出整页宽的行名条＋该格所在宮段（同页同段的格合一张），拼图并标序号（ASCII）。
# 用法：python -X utf8 -P -E cellsheet.py <清单.txt> <输出前缀> [每图段数=2] [放大=4.5]
#   清单每行：表名关键字|宮(0–11)|度(0–29)|量（加減差／加減分／比敷分／遠近度）
# AI 录入整理；创始人 2026-12-06 授权默认审定。图放草稿区，不进 Git。
import sys, os, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pymupdf as fitz
from PIL import Image, ImageDraw
from b033lib import load, rowdeg, cnum, gname
from cellcrop import frame

NAMES = ['jiajian-ri-yue', 'jiajian-wuxing']


def locate(key, g, d, q):
    for n in NAMES:
        for t in load(n)['tables']:
            if key not in t['title']:
                continue
            for f in t['fragments']:
                cs = f['columns']
                hit = [i for i, c in enumerate(cs) if c.endswith('/' + q) and (lambda m: m and cnum(m.group(1)) == g)(re.match(r'.*?([初一二三四五六七八九十]+)宮/', c))]
                if not hit:
                    continue
                for ri, r in enumerate(f['rows']):
                    if rowdeg(r[0]) == d:
                        ncell = len(cs) - 1
                        return t['title'], f['pdf'], f['page'], ri + 1, hit[0], ncell, r[hit[0]]
    return None


def crop(v, p, col, ci, ncell, z, ncol=9):
    """整页宽：上为行名条（各度名），下为该格所在宮段；印本有表头栏时也能按行名找到度。"""
    A, pg, x0, x1, y0, y1 = frame(v, p)
    lab = 0.11 if ncell == 9 else 0.13
    per = 3 if ncell == 9 else 2
    gi = (ci - 1) // per
    h = (1 - lab) / 3
    ya = lab + gi * h - 0.01; yb = ya + h + 0.02
    s = 2.0; fh = y1 - y0; W = pg.rect.width
    out = []
    for a, b in ((0, lab), (ya, yb)):
        clip = fitz.Rect(0, (y0 + a * fh) / s, W, (y0 + b * fh) / s)
        pm = pg.get_pixmap(matrix=fitz.Matrix(z, z), clip=clip, colorspace=fitz.csGRAY)
        out.append(Image.frombytes('L', (pm.width, pm.height), pm.samples))
    im = Image.new('L', (out[0].width, out[0].height + out[1].height + 6), 0)
    im.paste(out[0], (0, 0)); im.paste(out[1], (0, out[0].height + 6))
    return im


if __name__ == '__main__':
    lst, pre = sys.argv[1], sys.argv[2]
    per = int(sys.argv[3]) if len(sys.argv) > 3 else 2
    z = float(sys.argv[4]) if len(sys.argv) > 4 else 4.5
    items = [l.strip().split('|') for l in open(lst, encoding='utf8') if l.strip() and not l.startswith('#')]
    ims = []
    for k, (key, g, d, q) in enumerate(items, 1):
        loc = locate(key, int(g), int(d), q)
        if not loc:
            print(k, '未找到', key, g, d, q); continue
        title, v, p, col, ci, ncell, cell = loc
        band = (v, p, (ci - 1) // (3 if ncell == 9 else 2))
        print(k, title, gname(int(g) * 30 + int(d)), q, '印本录', cell, 'p%d-%d 右起第%d栏 第%d格' % (v, p, col, ci))
        if ims and ims[-1][2] == band:
            ims[-1][0].append(k); continue
        ims.append(([k], crop(v, p, col, ci, ncell, z), band))
    for b in range(0, len(ims), per):
        grp = ims[b:b + per]
        W = max(im.width for _, im, _ in grp); H = sum(im.height + 22 for _, im, _ in grp)
        canvas = Image.new('L', (W, H), 255); dr = ImageDraw.Draw(canvas); y = 0
        for ks, im, band in grp:
            dr.text((4, y + 5), '#' + ','.join(map(str, ks)) + '  p%d-%d' % band[:2], fill=0); canvas.paste(im, (0, y + 22)); y += im.height + 22
        out = '%s_%02d.png' % (pre, b // per + 1); canvas.save(out); print(out, canvas.size)
