"""阐微扫描本命例四柱、大运（横排块）由 Vision 整页识别结果抽出，与电子本命例 JSON 逐造比对。
用法：python3 -X utf8 -P -E vchart.py <full_sq.jsonl（vocr.swift 跑 sq60 整页，见 render.py）> <vdiff 输出 json> <仓库根> <输出 json>
块的认法：一行全是天干、紧下一行同数全是地支、左右对齐（扫描本右起为年／首步）。4 对＝四柱；5–9 对＝大运。
比对：命例按电子本页落到扫描页（vdiff 的 e_pages），在该页及前后各 2 页里找四柱相同的块，再核大运。"""
import json, re, sys, collections
from Foundation import NSString
FULL, VD, R, OUT = sys.argv[1:5]
T2S = lambda s: str(NSString.stringWithString_(s).stringByApplyingTransform_reverse_('Hant-Hans', False))
GAN = '甲乙丙丁戊己庚辛壬癸'; ZHI = '子丑寅卯辰巳午未申酉戌亥'
GMAP = {**{c: c for c in GAN}, '七': '乙', '两': '丙', '雨': '丙', '戍': '戊', '成': '戊', '茂': '戊', '已': '己', '巳': '己', '康': '庚', '庾': '庚', '赓': '庚', '廣': '庚', '广': '庚',
        '幸': '辛', '王': '壬', '玉': '壬', '士': '壬', '発': '癸', '葵': '癸', '笑': '癸', '炎': '癸', '癸': '癸'}
ZMAP = {**{c: c for c in ZHI}, '于': '子', '予': '子', '垂': '丑', '亜': '丑', '共': '丑', '寓': '寅', '黄': '寅', '卵': '卯', '邮': '卯', '郎': '卯', '展': '辰', '晨': '辰',
        '已': '巳', '巴': '巳', '己': '巳', '牛': '午', '末': '未', '米': '未', '中': '申', '由': '申', '甲': '申', '串': '申', '日': '巳', '西': '酉', '再': '酉', '面': '酉', '商': '酉', '成': '戌', '戍': '戌', '戊': '戌', '茂': '戌'}

def chars(obs):
    out = []
    for x, y, w, h, t in obs:
        t = T2S(t.replace(' ', ''))
        for k, c in enumerate(t):
            out.append((x + w * (k + 0.5) / len(t), y + h / 2, h, c))
    return out

def blocks(obs):
    cs = [c for c in chars(obs) if c[3] in GMAP or c[3] in ZMAP]
    rows = []
    for c in sorted(cs, key=lambda c: -c[1]):
        for r in rows:
            if abs(r[0] - c[1]) < 0.007:
                r[1].append(c); break
        else:
            rows.append([c[1], [c]])
    segs = []  # 行内按横距切段（字距过大处断开）
    for y, cc in rows:
        cc.sort(key=lambda c: -c[0])
        cur = [cc[0]]
        for c in cc[1:]:
            if cur[-1][0] - c[0] > 0.11:
                segs.append((y, cur)); cur = [c]
            else:
                cur.append(c)
        segs.append((y, cur))
    out = []
    for y, s in segs:
        if len(s) < 4:
            continue
        g = ''.join(GMAP.get(c[3], '?') for c in s)
        if g.count('?') > 0:
            continue
        for y2, s2 in segs:
            if not (0.012 < y - y2 < 0.06) or len(s2) != len(s):
                continue
            if max(abs(a[0] - b[0]) for a, b in zip(s, s2)) > 0.03:
                continue
            z = ''.join(ZMAP.get(c[3], '?') for c in s2)
            if '?' in z:
                continue
            out.append({'kind': 'pillars' if len(s) == 4 else 'luck', 'gz': [a + b for a, b in zip(g, z)],
                        'xy': [round(s[0][0], 3), round(y, 3), round(s[-1][0], 3), round(y2, 3)]})
    return out

P = {}
for l in open(FULL, encoding='utf8'):
    d = json.loads(l)
    n = int(re.search(r'p(\d{3})\.png', d['img'])[1])  # sq60/pNNN.png
    P[n] = blocks(d['obs'])
VDJ = json.load(open(VD, encoding='utf8'))
ep2scan = collections.defaultdict(set)
for r in VDJ['pages']:
    for e in r.get('e_pages', []):
        ep2scan[e].add(r['page'])
items = json.load(open(f'{R}/docs/sources/data/B087-mingli-biaozhu.json', encoding='utf8'))['items']
res = []
for it in items:
    sc = sorted(ep2scan.get(it['page'], []))
    near = sorted({p for s in sc for p in range(s - 2, s + 3)})
    pil = [b for p in near for b in P.get(p, []) if b['kind'] == 'pillars']
    cand = [(p, b) for p in near for b in P.get(p, []) if b['kind'] == 'pillars' and b['gz'] == it['pillars']]
    rec = {'id': it['id'], 'e_page': it['page'], 'pillars': it['pillars'], 'luck': it['luck'], 'scan_near': near[:1] + near[-1:]}
    if cand:
        p, b = cand[0]
        rec['scan'] = p
        # 大运：同页或下一页里，首步与电子本首步同、或位于四柱块正下方的大运块
        lk = [(q, x) for q in (p, p + 1) for x in P.get(q, []) if x['kind'] == 'luck']
        best = None
        for q, x in lk:
            sc_ = sum(a == b_ for a, b_ in zip(x['gz'], it['luck']))
            if q == p and abs(x['xy'][0] - b['xy'][0]) < 0.05 and x['xy'][1] < b['xy'][3]:
                sc_ += 3
            if best is None or sc_ > best[0]:
                best = (sc_, q, x)
        if best:
            rec['scan_luck'] = best[2]['gz']; rec['luck_page'] = best[1]
            rec['luck_same'] = best[2]['gz'] == it['luck']
        rec['status'] = 'pillars_ok' + ('+luck_ok' if rec.get('luck_same') else '+luck_check')
    else:
        rec['status'] = 'not_found'
        # 近似：同页四柱块与电子本相同字数最多者
        sims = sorted(((sum(a == b_ for a, b_ in zip(''.join(b['gz']), ''.join(x or '??' for x in (it['pillars'] or [])))), p, b['gz']) for p in near for b in P.get(p, []) if b['kind'] == 'pillars'), reverse=True)
        if sims and sims[0][0] >= 5:
            rec['nearest'] = {'scan': sims[0][1], 'gz': sims[0][2], 'same_chars': sims[0][0]}
    res.append(rec)
json.dump({'blocks': {str(k): v for k, v in P.items() if v}, 'items': res}, open(OUT, 'w', encoding='utf8'), ensure_ascii=False)
print(collections.Counter(r['status'] for r in res), 'nearest', sum(1 for r in res if 'nearest' in r), 'blocks', sum(len(v) for v in P.values()))
