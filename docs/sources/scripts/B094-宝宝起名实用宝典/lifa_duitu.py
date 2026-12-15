"""B094 附录历法表逐页对图（S4）：扫描页 vs B094-lifa-rixing.json 推算日行。

用法：python3 -X utf8 -P -E lifa_duitu.py <PDF> <草稿目录> <ocr 可执行文件>
  ocr 可执行文件由同目录 ocr_vision.swift 编译：swiftc -O ocr_vision.swift -o <草稿目录>/ocr（macOS Vision，中文识别）
步骤：
  1. 渲染 PDF p169–p218 为 3 倍灰度图 <草稿目录>/lifa/pNNN.png（不进 Git）；
  2. Vision 识别每页，按「日」栏数字定行、按列间空白定 4 个月列，拼出每格 6 栏文字；
  3. 与推算行逐栏比：各栏取值合法集外的识别字只在「易混字表」内才放过（如 已→己巳、卵→卯、玉→壬、成→戌（地支位）），
     识别出合法字而与推算不同的、栏数对不上的、没识别出的，一律记「待看图」，裁出该格拼成核对图 <草稿目录>/lifa/sheet-NN.png（每张 24 格）；
  4. 输出 <草稿目录>/lifa/duitu.json：每页 自动合格行数、待看图行（日期、推算、识别）。待看图行由人看核对图定，结论写 books/B094/lifa-duitu.md。
自检：每页行数与推算一致（50 页共 6088 行），待看图行另列。
AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import json, pathlib, re, subprocess, sys
import pymupdf as fitz
from PIL import Image, ImageDraw, ImageFont

PDF, WORK, OCR = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]) / 'lifa', sys.argv[3]
ROOT = pathlib.Path(__file__).resolve().parents[4]
WORK.mkdir(parents=True, exist_ok=True)
data = json.loads((ROOT / 'docs/sources/data/B094-lifa-rixing.json').read_text(encoding='utf-8'))
rows = [dict(zip(data['columns'], r)) for r in data['rows']]

# 1) 渲染
doc = fitz.open(PDF)
pages = list(range(169, 219))
for p in pages:
    f = WORK / f'p{p}.png'
    if not f.exists():
        doc[p - 1].get_pixmap(matrix=fitz.Matrix(3, 3), colorspace=fitz.csGRAY).save(f)
# 2) 识别（缓存）
cache = WORK / 'ocr.jsonl'
if not cache.exists():
    out = subprocess.run([OCR] + [str(WORK / f'p{p}.png') for p in pages], capture_output=True, text=True, check=True).stdout
    cache.write_text(out, encoding='utf-8')
ocr = {int(re.search(r'p(\d+)\.png', j['file']).group(1)): j['items'] for j in map(json.loads, cache.read_text(encoding='utf-8').splitlines())}

GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
XIU, ZX, WX, WK = '角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸', '建除满平定执破危成收开闭', '金木水火土', '日一二三四五六'
LEGAL = [WK, None, GAN, ZHI, XIU, ZX, WX]  # None＝农历栏整体比
# 识别易混字：识别字（不在该栏合法集内）→ 可能的原字
CONF = {'已': '己巳', '巴': '巳己', '卵': '卯', '玉': '壬', '王': '壬', '戍': '戌戊', '成': '戌戊', '氏': '氐', '曰': '日', '末': '未',
        '五': '丑', '午': '牛', '于': '子', '仑': '轸', '畢': '毕', '炒': '轸', '珍': '轸', '診': '轸', '疹': '轸', '軫': '轸',
        '幣': '毕', '贵': '鬼', '奏': '奎癸', '圭': '奎', '委': '娄', '晶': '昴', '易': '昴', '帛': '昴',
        '甘': '廿', '升': '廿', '计': '廿', '卅': '廿', '女': '廿', '目': '日', '口': '日',
        '西': '酉', '两': '丙', '甲': '申', '审': '申', '葵': '癸', '発': '癸', '發': '癸', '元': '亢', '展': '辰', '虛': '虚',
        '冀': '翼', '莫': '翼', '国': '闰', '七': '乙', '璧': '壁', '开': '井', '-': '一', 'ー': '一', '•': '一二'}


def cell_ok(exp, got):
    """exp: [星期, 农历, 日干支, 宿, 建除, 纳音]；got: 识别串（去空格）。0＝不合，1＝逐字全同，2＝靠易混字表放过。"""
    lun = exp[1]
    want = exp[0] + lun + exp[2] + exp[3] + exp[4] + exp[5]
    if len(got) != len(want):
        return 0
    segs = [exp[0], lun, exp[2][0], exp[2][1], exp[3], exp[4], exp[5]]
    i = 0
    for k, s in enumerate(segs):
        g = got[i:i + len(s)]
        i += len(s)
        if g == s:
            continue
        if k == 1:  # 农历栏：逐字，识别字须是易混字且映到原字
            if not all(a == b or (b in CONF.get(a, '')) for a, b in zip(g, s)):
                return 0
            continue
        if g in LEGAL[k] or s not in CONF.get(g, ''):
            return 0
    return 1 if got == want else 2


report, STRIPS, CHOUK = {}, [], []
FONT = ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc', 30)
for p in pages:
    exp = [r for r in rows if r['pdf'] == p]
    months = sorted({int(r['date'][5:7]) for r in exp})
    items = [it for it in ocr[p] if 0.18 < it['y'] < 0.82]
    # 日栏数字定行
    lab = [(int(it['t']), it['y'] + it['h'] / 2) for it in items if re.fullmatch(r'\d{1,2}', it['t']) and it['x'] < 0.2 and 1 <= int(it['t']) <= 31]
    # y(d) = a + b(d-1) + c·组号（1–5、6–10…26–31 每组之间多一空隙）最小二乘
    import numpy as np
    A = np.array([[1, d - 1, min((d - 1) // 5, 5)] for d, _ in lab], float)
    coef = np.linalg.lstsq(A, np.array([y for _, y in lab]), rcond=None)[0]
    yday = {d: coef @ [1, d - 1, min((d - 1) // 5, 5)] for d in range(1, 32)}
    # 列：去掉日栏数字后的识别块按 x 聚 4 簇
    body = []
    for it in items:
        t = re.sub(r'[\s｜|：:;；,，、]', '', it['t'])  # 竖线、标点是识别噪声
        m = re.match(r'^(\d{1,2})(.*)$', t)
        x = it['x']
        if m:
            if not m.group(2):
                continue
            t = m.group(2)
            x = it['x'] + it['w'] * len(m.group(1)) / max(len(t) + len(m.group(1)), 1)
        body.append((x, it['y'] + it['h'] / 2, t, it))
    # 4 个列起点：取识别块起点最密的 4 处（彼此相距 ≥0.1），抗零星碎块
    xs, starts = [b[0] for b in body], []
    for _ in range(4):
        c = max((x for x in xs if all(abs(x - s) >= 0.1 for s in starts)), key=lambda x: sum(abs(y - x) < 0.012 for y in xs))
        starts.append(min(y for y in xs if abs(y - c) < 0.012))
    starts.sort()
    cells, wlen = {}, {}
    for r in exp:
        wlen[(months.index(int(r['date'][5:7])), int(r['date'][8:]))] = len(r['星期'] + r['农历'] + r['日干支'] + r['宿'] + r['建除'] + r['纳音五行'])
    for x, y, t, it in body:
        if x < starts[0] - 0.01:
            continue  # 日栏数字碎块
        col = max(i for i, s in enumerate(starts) if x >= s - 0.01)
        d = min(yday, key=lambda k: abs(yday[k] - y))
        if abs(yday[d] - y) > 0.009:
            continue
        # 识别块跨过竖线连到右邻列：按各列推算字数切开
        span = [col] + [c for c in range(col + 1, 4) if starts[c] < it['x'] + it['w'] - 0.02]
        for c in span[:-1]:
            n = wlen.get((c, d), 0)
            cells.setdefault((c, d), []).append((x, t[:n], it))
            t, x = t[n:], starts[c + 1]
        cells.setdefault((span[-1], d), []).append((x, t, it))
    ok, look, conf = 0, [], []
    for r in exp:
        col, d = months.index(int(r['date'][5:7])), int(r['date'][8:])
        parts = sorted(cells.get((col, d), []), key=lambda z: z[0])
        got = ''.join(t for _, t, _ in parts)
        e = [r['星期'], r['农历'], r['日干支'], r['宿'], r['建除'], r['纳音五行']]
        v = cell_ok(e, got)
        rec = {'date': r['date'], '推算': ' '.join([e[0], e[1], e[2], e[3] + e[4] + e[5]]), '识别': got, 'col': col, 'y': yday[d]}
        if v:
            ok += 1
            if v == 2:
                conf.append(rec)
        else:
            look.append(rec)
    report[p] = {'书页': exp[0]['书页'], '月': f"{exp[0]['date'][:4]} 年 {months[0]}–{months[-1]} 月", '行': len(exp), '自动合': ok, '其中易混放过': len(conf), '待看图': look,
                 '列起点': [round(s, 3) for s in starts], '日栏识别数': len(lab)}
    # 核对图：每条待看图行裁原图该格（含左右余量），右注页、日期、推算
    # 易混放过的格每 10 格抽 1 格也裁图（CHOUK），看图验证字表没放过真错
    chou = conf[::10]
    report[p]['易混抽看'] = [c['date'] for c in chou]
    if look or chou:
        im = Image.open(WORK / f'p{p}.png')
        W, H = im.size
        bounds = starts + [0.92]
        for lk in look + chou:
            x0, x1 = (bounds[lk['col']] - 0.035) * W, (bounds[lk['col'] + 1] - 0.005) * W
            y0, y1 = (lk['y'] - 0.012) * H, (lk['y'] + 0.012) * H
            c = im.crop((int(x0), int(y0), int(x1), int(y1))).convert('RGB')
            s = Image.new('RGB', (c.width + 620, c.height), 'white')
            s.paste(c, (0, 0))
            ImageDraw.Draw(s).text((c.width + 10, 8), f"p{p} {lk['date'][5:]} {lk['推算']}", fill='red', font=FONT)
            (STRIPS if lk in look else CHOUK).append(s)

for name, lst in (('sheet', STRIPS), ('chouk', CHOUK)):
    for k in range(0, len(lst), 24):  # 每 24 格拼一张核对图
        ss = lst[k:k + 24]
        sh = Image.new('RGB', (max(x.width for x in ss), sum(x.height + 4 for x in ss)), 'gray')
        yy = 0
        for x in ss:
            sh.paste(x, (0, yy))
            yy += x.height + 4
        sh.save(WORK / f'{name}-{k // 24 + 1:02d}.png')
total = sum(v['行'] for v in report.values())
assert total == 6088, total
(WORK / 'duitu.json').write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding='utf-8')
for p, v in report.items():
    print(f"p{p} 书页{v['书页']} {v['月']} 行{v['行']} 自动合{v['自动合']}（易混{v['其中易混放过']}） 待看图{len(v['待看图'])} 日栏{v['日栏识别数']} 列{v['列起点']}")
print('合计', total, '行；自动合', sum(v['自动合'] for v in report.values()), '（其中易混放过', sum(v['其中易混放过'] for v in report.values()),
      '，抽看', sum(len(v['易混抽看']) for v in report.values()), '）；待看图', sum(len(v['待看图']) for v in report.values()))
