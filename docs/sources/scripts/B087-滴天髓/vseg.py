"""阐微扫描本竖排切字：把每一列（含双行小注）切成单字，按阅读顺序横排拼成「行图」，交 macOS Vision（vocr.swift，只认横排）识别。
用法：python3 -X utf8 -P -E vseg.py <r300 目录> <输出目录> <起页> <止页>
输出：<输出目录>/lines/pNNN_cKK.png（每列一张行图）、<输出目录>/seg/pNNN.json（每列每字的框，供回查裁图）。
shortcut: 命例四柱、大运是横排块，本法切出的是乱字；命例另由 Vision 整页横排识别（charts 由 vchart.py 处理）。"""
import sys, os, json
import numpy as np
from PIL import Image

def runs(prof, thr, mingap):
    out = []; s = None; last = -10**9
    for i, v in enumerate(prof):
        if v > thr:
            if s is None:
                s = i
            elif i - last > mingap:
                out.append((s, last + 1)); s = i
            last = i
    if s is not None:
        out.append((s, last + 1))
    return out

def page_columns(ink):
    """版面是等距竖栏：在列距 90–130px（300dpi）里找「栏界处墨最少」的列距与相位，按栏界切列。"""
    h, w = ink.shape
    xp = ink[int(h * 0.04):int(h * 0.96)].sum(0).astype(float)
    k = np.ones(9) / 9
    sm = np.convolve(xp, k, 'same')
    xs = np.where(xp > 2)[0]
    if len(xs) < 50:  # 空白页
        return []
    lo, hi = xs[0], xs[-1]
    best = None
    for P in np.arange(90, 131, 0.5):
        for ph in np.arange(0, P, 1.0):
            pos = np.arange(lo - P + ph, hi + P, P)
            pos = pos[(pos >= lo) & (pos <= hi)].astype(int)
            if len(pos) < 3:
                continue
            c = sm[pos].mean()
            if best is None or c < best[0]:
                best = (c, P, ph)
    if best is None:
        return []
    _, P, ph = best
    bnd = list(np.arange(lo - P + ph, hi + P, P))
    cols = []
    for a, b in zip(bnd, bnd[1:]):
        a = max(int(a), 0); b = min(int(b), w)
        if b - a > 20 and xp[a:b].sum() > 300:
            # 栏界附近微调：在 ±P/6 内找墨最少处
            cols.append((a, b))
    return cols

def glyphs_in_column(ink, x0, x1):
    """返回 [(kind, [boxes])]：kind='big' 单行字；'dbl' 双行小注块（先右后左）。box=(x0,y0,x1,y1)。"""
    sub = ink[:, x0:x1]
    yp = sub.sum(1)
    rows = [r for r in runs(yp, 0, 3) if r[1] - r[0] >= 6]
    hs = sorted(r[1] - r[0] for r in rows if r[1] - r[0] >= 25)
    med = hs[len(hs) // 2] if hs else 50
    split = []
    for (y0, y1) in rows:
        k = int(round((y1 - y0) / med)) if (y1 - y0) > med * 1.6 else 1
        for j in range(k):
            split.append((y0 + (y1 - y0) * j // k, y0 + (y1 - y0) * (j + 1) // k))
    rows = split
    W = x1 - x0
    items = []
    for (y0, y1) in rows:
        band = sub[y0:y1]
        xpb = band.sum(0)
        segs = [s for s in runs(xpb, 0, max(4, W // 14)) if s[1] - s[0] >= 4]
        if len(segs) >= 2 and W > 60:
            # 双行：以最宽的空隙为界，分左右两半
            gaps = [(segs[i + 1][0] - segs[i][1], i) for i in range(len(segs) - 1)]
            g, i = max(gaps)
            if g >= 6 and min(segs[i][1] - segs[0][0], segs[-1][1] - segs[i + 1][0]) >= W * 0.22:
                L = (x0 + segs[0][0], y0, x0 + segs[i][1], y1)
                R = (x0 + segs[i + 1][0], y0, x0 + segs[-1][1], y1)
                items.append(('dbl', R, L)); continue
        xs = np.where(xpb > 0)[0]
        items.append(('big', (x0 + xs[0], y0, x0 + xs[-1] + 1, y1)))
    # 双行小注：小注字高小，相邻行粘连时 runs 已分开；把连续 dbl 归成一块，先右列全读完再读左列
    seq = []; blk = None
    for it in items:
        if it[0] == 'dbl':
            if blk is None:
                blk = ([], [])
            blk[0].append(it[1]); blk[1].append(it[2])
        else:
            if blk:
                seq += blk[0] + blk[1]; blk = None
            seq.append(it[1])
    if blk:
        seq += blk[0] + blk[1]
    return seq

def line_image(img, boxes, H=72, pad=14):
    tiles = []
    for (a, b, c, d) in boxes:
        t = img.crop((a, b, c, d))
        hh = d - b; ww = c - a
        # 标点（、。）很小：照原比例缩放，保持小
        s = min(H / max(hh, 1), H / max(ww, 1))
        if max(hh, ww) < 30:
            s = 1.0
        t = t.resize((max(1, int(ww * s)), max(1, int(hh * s))))
        tiles.append(t)
    W = sum(t.width + pad for t in tiles) + pad
    out = Image.new('L', (max(W, 10), H + 2 * pad), 255)
    x = pad
    for t in tiles:
        out.paste(t, (x, pad + (H - t.height) // 2)); x += t.width + pad
    return out

if __name__ == '__main__':
    src, dst, a, b = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
    os.makedirs(dst + '/lines', exist_ok=True); os.makedirs(dst + '/seg', exist_ok=True)
    for n in range(a, b + 1):
        p = f'{src}/p{n:03d}.png'
        if not os.path.exists(p):
            continue
        img = Image.open(p).convert('L')
        ink = np.array(img) < 140
        cols = page_columns(ink)
        rec = []
        for k, (x0, x1) in enumerate(reversed(cols)):  # 右起
            seq = glyphs_in_column(ink, x0, x1)
            if not seq:
                continue
            for j in range(0, len(seq), 10):
                line_image(img, seq[j:j + 10]).save(f'{dst}/lines/p{n:03d}_c{k:02d}_{j // 10}.png')
            rec.append({'col': k, 'x': [int(x0), int(x1)], 'boxes': [[int(v) for v in bx] for bx in seq]})
        json.dump(rec, open(f'{dst}/seg/p{n:03d}.json', 'w'))
    print('ok')
