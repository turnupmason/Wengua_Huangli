"""阐微扫描本核对拼图：把要人眼核的地方裁下来拼成大图（每格带编号与电子本对照字），供逐格看图定结论。图不进 Git。
用法：
  python3 -X utf8 -P -E vmosaic.py banxin <草稿目录S> <输出前缀>             # 每页版心下段（书页数字）＋按卷推得的应有书页，60 页一张
  python3 -X utf8 -P -E vmosaic.py items <草稿目录S> <items.json> <输出前缀>  # items：[{id,scan,boxes,label}]，每格一条横排字条（竖排逐字取下横拼），18 条一张
"""
import sys, os, json
from PIL import Image, ImageDraw, ImageFont
FONT = ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc', 22)
CN = '〇一二三四五六七八九'
JUAN = [(51, 141, '一'), (143, 276, '二'), (277, 388, '三'), (389, 513, '四')]

def shuye(n):
    for a, b, j in JUAN:
        if a <= n <= b:
            k = n - a + 1
            return j, ''.join(CN[int(c)] for c in str(k))
    return '', ''

def banxin(S, out):
    import re
    V = {}
    for l in open(f'{S}/vo/vocr.jsonl', encoding='utf8'):
        d = json.loads(l)
        m = re.search(r'p(\d{3})_c(\d{2})_(\d+)\.png', d['img'])
        V[tuple(map(int, m.groups()))] = ''.join(o[4] for o in d['obs'])
    cells = []
    for n in range(51, 517):
        f = f'{S}/vo/seg/p{n:03d}.json'
        if not os.path.exists(f):
            continue
        cols = json.load(open(f))
        if not cols:
            continue
        im = Image.open(f'{S}/r300/p{n:03d}.png').convert('L')
        # 版心在首列或末列：取 OCR 含「任注／滴天／髓／卷」的一列，都不含时取字少的一列
        cand = [cols[0], cols[-1]]
        txt = lambda c: ''.join(V.get((n, c['col'], j // 10), '') for j in range(0, len(c['boxes']), 10))
        hit = [c for c in cand if re.search(r'任注|滴天|天髓|髓|闡|卷', txt(c))]
        c = hit[0] if hit else min(cand, key=lambda c: len(c['boxes']))
        x0, x1 = c['x']
        crop = im.crop((x0, 1450, x1, 2250)).resize(((x1 - x0) * 3 // 8, 300))
        j, s = shuye(n)
        cells.append((f'{n}', f'{j}{s}', crop))
    per = 60
    for k in range(0, len(cells), per):
        grp = cells[k:k + per]
        W = 62; Hh = 300 + 56
        sheet = Image.new('L', (W * 30, Hh * 2), 255)
        d = ImageDraw.Draw(sheet)
        for i, (lab, exp, crop) in enumerate(grp):
            x = (i % 30) * W; y = (i // 30) * Hh
            sheet.paste(crop, (x + 3, y))
            d.text((x + 2, y + 302), lab, font=FONT, fill=0)
            d.text((x + 2, y + 326), exp[-3:], font=FONT, fill=0)
        sheet.save(f'{out}_{k // per:02d}.png')
    print('banxin', len(cells))

def items(S, js, out, per=18, H=46):
    its = json.load(open(js, encoding='utf8'))
    imgs = {}
    rows = []
    for it in its:
        n = it['scan']
        if n not in imgs:
            imgs[n] = Image.open(f'{S}/r300/p{n:03d}.png').convert('L')
        tiles = []
        for (a, b, c, e) in it['boxes'][:26]:
            t = imgs[n].crop((a - 2, b - 2, c + 2, e + 2))
            s = H / max(t.height, t.width, 1)
            if max(t.height, t.width) < 26:
                s = 0.8
            tiles.append(t.resize((max(1, int(t.width * s)), max(1, int(t.height * s)))))
        rows.append((it, tiles))
    for k in range(0, len(rows), per):
        grp = rows[k:k + per]
        W = 1500; RH = H + 34
        sheet = Image.new('L', (W, RH * len(grp)), 255)
        d = ImageDraw.Draw(sheet)
        for i, (it, tiles) in enumerate(grp):
            y = i * RH
            d.text((4, y + 2), f"#{it['id']} p{it['scan']} {it['label']}"[:70], font=FONT, fill=0)
            x = 8
            for t in tiles:
                sheet.paste(t, (x, y + 28 + (H - t.height) // 2)); x += t.width + 6
            d.line((0, y + RH - 2, W, y + RH - 2), fill=170)
        sheet.save(f'{out}_{k // per:02d}.png')
    print('items', len(rows), 'sheets', (len(rows) + per - 1) // per)

if __name__ == '__main__':
    if sys.argv[1] == 'banxin':
        banxin(sys.argv[2], sys.argv[3])
    else:
        items(sys.argv[2], sys.argv[3], sys.argv[4])
