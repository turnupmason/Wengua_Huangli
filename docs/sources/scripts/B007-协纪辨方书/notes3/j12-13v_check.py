# Check j12-13v.json (python -W ignore j12-13v_check.py). Reports violations; fixes nothing.
import json, math, re, statistics as st, sys
d = json.load(open('j12-13v.json', encoding='utf-8'))
V = []
N = {'初': 0, '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9}
def num(s):
    if not s: return 0
    if '十' in s:
        a, b = s.split('十'); return (N[a] if a else 1) * 10 + (N[b] if b else 0)
    return N[s]
ZH = '子丑寅卯辰巳午未申酉戌亥'
def tmin(t):  # minutes after midnight
    m = re.fullmatch(r'(.)(初|正)(.*?)刻(?:(.+)分)?', t)
    i = ZH.index(m[1]); h = 2 * i - (1 if m[2] == '初' else 0)
    return (h * 60 + num(m[3]) * 15 + num(m[4] or '')) % 1440
def ke(s):  # '四十八刻十四分' -> minutes
    m = re.fullmatch(r'(.+?)刻(?:(.+)分)?', s); return num(m[1]) * 15 + num(m[2] or '')
GONG = '戌酉申未午巳辰卯寅丑子亥'
QI = '春分清明谷雨立夏小满芒种夏至小暑大暑立秋处暑白露秋分寒露霜降立冬小雪大雪冬至小寒大寒立春雨水惊蛰'
QI = [QI[i:i + 2] for i in range(0, len(QI), 2)]
def lam(lab):
    m = re.search(r'(.)宫(初|\d+)度', lab); return GONG.index(m[1]) * 30 + (0 if m[2] == '初' else int(m[2]))

# 1. qihou: 24 节气 in calendar order from 立春, 3 候 each
q = list(d['qihou']['rows'])
exp = QI[21:] + QI[:21]
if q != exp: V.append(f'qihou 节气次序不合: {q}')
for k, v in d['qihou']['rows'].items():
    if len(v) != 3: V.append(f'qihou {k} 候数 {len(v)}')

# 2. richuru
rr = d['richuru']['rows']
if len(rr) != 56: V.append(f'richuru 行数 {len(rr)}')
lams = [lam(r['label']) for r in rr]
if lams != sorted(lams): V.append('richuru 宫度不递增')
for r in rr:
    rise, sett = tmin(r['日出']), tmin(r['日入'])
    if rise + sett != 1440: V.append(f"richuru {r['label']} 日出+日入≠24h ({rise}+{sett})")
    if sett - rise != ke(r['昼']): V.append(f"richuru {r['label']} 昼≠日入-日出")
    if ke(r['昼']) + ke(r['夜']) != 1440: V.append(f"richuru {r['label']} 昼+夜≠96刻")
    pre = r['label'][:2]
    if pre in QI and lam(r['label']) != QI.index(pre) * 15: V.append(f"richuru {r['label']} 节气与宫度不合")
byl = {lam(r['label']): r for r in rr}
for L, r in byl.items():  # λ and 180-λ same day length
    M = (180 - L) % 360
    if M in byl and ke(byl[M]['昼']) != ke(r['昼']): V.append(f"richuru {r['label']} 与 λ={M} 昼长不对称")

# 3. genglou times
K = ['昏刻', '一更', '二更', '三更', '四更', '五更', '攒点', '旦刻']
g = d['genglou']['rows']
if len(g) != 56: V.append(f'genglou 行数 {len(g)}')
for r in g:
    if len(r) < 9 or any(len(r[k]) != 2 for k in K): V.append(f"genglou {r['label']} 格数不全")
    rc = byl[lam(r['label'])]
    rise, sett = tmin(rc['日出']), tmin(rc['日入'])
    T = {k: tmin(r[k][0]) for k in K}
    if (T['一更'] - sett) % 1440 != 120: V.append(f"genglou {r['label']} 一更≠日入+8刻")
    if (rise - T['攒点']) % 1440 != 135: V.append(f"genglou {r['label']} 攒点≠日出-9刻")
    span = (T['攒点'] - T['一更']) % 1440
    for i, k in enumerate(['二更', '三更', '四更', '五更'], 1):
        if abs((T[k] - T['一更']) % 1440 - span * i / 5) > 0.51: V.append(f"genglou {r['label']} {k} 非五等分")
    if (T['昏刻'] - sett) % 1440 != (rise - T['旦刻']) % 1440: V.append(f"genglou {r['label']} 昏-日入≠日出-旦")

# 4. genglou 中星 RA consistency (黄赤大距 23°29′30″, sun RA from 宫度, apparent solar time)
EPS = math.radians(23 + 29 / 60 + 30 / 3600)
def ra_sun(l):
    l = math.radians(l); return math.degrees(math.atan2(math.cos(EPS) * math.sin(l), math.cos(l))) % 360
stars = {}
for r in g:
    rs = ra_sun(lam(r['label']))
    for k in K:
        t, s = r[k]
        m = re.fullmatch(r'(.+?)偏(东|西)(?:(.+?)度)?(?:(.+?)分)?', s)
        o = num(m[3] or '') + num(m[4] or '') / 60
        ra = (rs + (tmin(t) - 720) / 4 + (o if m[2] == '东' else -o)) % 360
        stars.setdefault(m[1], []).append((ra, r['label'], k, s))
for nm, v in stars.items():
    adj = [((x[0] - v[0][0] + 180) % 360) - 180 for x in v]; med = st.median(adj)
    for x, a in zip(v, adj):
        if abs(a - med) > 0.05: V.append(f'中星离群 {nm} {x[1]} {x[2]} {x[3]} dev={a - med:+.2f}°')

# 5. xingtu: 占度 = 度标差 where both readable
for row in d['xingtu']['rows']:
    if row[5] == '合':
        ds = re.findall(r'(.)宫(初|[一二三四五六七八九十]+)度', row[4])
        a, b = [GONG.index(p) * 30 + (0 if n == '初' else num(n)) for p, n in ds]
        dd = abs(a - b) % 360; dd = min(dd, 360 - dd)
        if dd != int(row[3]): V.append(f'xingtu {row[0]} 度标差 {dd} ≠ 占 {row[3]}')

print('60甲子表：本范围无（不适用）')
print(f'VIOLATIONS: {len(V)}'); print('\n'.join(V))
