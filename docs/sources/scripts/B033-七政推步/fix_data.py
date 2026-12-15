# B033 机读数据整理补丁（2026-12-14，S4／S6）：可重复执行，只改列出的格。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
# ① 格式统一：太陰緯度表小字「N秒分」去衍「分」；日五星總年表七曜「金6」改「金六」；星表 21 页 5 栏格式统一为 9 栏。
# ② 疑误核定（books/B033/yiwu.md）：误读格改值（原读留 read_as）；印本刊误格值不动，片段加 yiwu 列表记「印本／应作／依据／编号」。
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from b033lib import DATA, cnum

def path(n): return os.path.join(DATA, 'B033-%s.json' % n)
def load(n): return json.load(open(path(n), encoding='utf8'))
def save(n, d): json.dump(d, open(path(n), 'w', encoding='utf8'), ensure_ascii=False, indent=1)

changed = {}

# ① weidu：「31分33秒分」→「31分33秒」
d = load('weidu'); k = 0
for t in d['tables']:
    for f in t['fragments']:
        for r in f['rows']:
            for i, c in enumerate(r):
                if isinstance(c, str) and c.endswith('秒分'):
                    r[i] = c[:-1]; k += 1
save('weidu', d); changed['weidu 秒分'] = k

# ① zhongxing 七曜阿拉伯数字
NUM = '〇一二三四五六七八九'
d = load('zhongxing'); k = 0
for t in d['tables']:
    for f in t['fragments']:
        if '七曜' not in (f['columns'] or []): continue
        ci = f['columns'].index('七曜')
        for r in f['rows']:
            if re.search(r'\d', r[ci] or ''):
                r[ci] = re.sub(r'\d', lambda m: NUM[int(m.group())], r[ci]); k += 1
save('zhongxing', d); changed['七曜数字'] = k

# ① stars：5 栏 → 9 栏
DENG = {'第一等大星': 1, '第二等大星': 2, '第三等中星': 3, '第四等中星': 4, '第五等小星': 5, '第六等小星': 6}
COLS9 = ['像星(原文)', '像', '星號', '經度', '緯向', '緯度', '等(數)', '等第(原文)', '宿次']
d = load('stars'); k = 0
for f in d['tables'][0]['fragments']:
    if f['columns'][0] != '像名星次': continue
    rows = []
    for name, lon, lat, deng, su in f['rows']:
        m = re.match(r'(.+?像)(內|外)?第(.+)星$', name)
        xiang, no = (m.group(1) + ('外' if m.group(2) == '外' else ''), str(cnum(m.group(3)))) if m else (name, '')
        ns, la = (lat[0], lat[1:]) if lat[:1] in '南北' else ('', lat)
        rows.append([name, xiang, no, lon, ns, la, str(DENG[deng]) if deng in DENG else '', deng, su]); k += 1
    f['columns'] = COLS9; f['rows'] = rows
# 旧 9 栏中「像外」星：像＝原名、星號空 → 统一为「X像外」＋星號
for f in d['tables'][0]['fragments']:
    for r in f['rows']:
        m = re.match(r'(.+?像)外第(.+)星$', r[0])
        if m and not r[2]:
            r[1], r[2] = m.group(1) + '外', str(cnum(m.group(2)))
save('stars', d); changed['星表改 9 栏'] = k

# ② 疑误核定：载入 yiwu_cells.json（由 yiwu.md 同批生成，逐格）
Y = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'yiwu_cells.json'), encoding='utf8'))
for n in sorted(set(y['file'] for y in Y)):
    d = load(n); k1 = k2 = 0
    for t in d['tables']:  # yiwu 记录每次按 yiwu_cells.json 重建；read_fix 按格去重（保留最早的原录）
        for f in t['fragments']:
            f.pop('yiwu', None)
            if 'read_fix' in f:
                u = {}
                for x in f['read_fix']:
                    u.setdefault((x['row'], x['col']), x)
                f['read_fix'] = list(u.values())
    for y in [y for y in Y if y['file'] == n]:
        hit = False
        for t in d['tables']:
            if t['title'] != y['table']: continue
            for f in t['fragments']:
                if f['pdf'] != y['pdf'] or f['page'] != y['page']: continue
                ci = f['columns'].index(y['col'])
                for r in f['rows']:
                    if r[0] != y['row']: continue
                    hit = True
                    if y['kind'] in ('read', 'tui'):  # 误读／残泐推定：改值
                        if r[ci] != y['value']:
                            r[ci] = y['value']
                        f.setdefault('read_fix', [])
                        rec = next((x for x in f['read_fix'] if x['row'] == y['row'] and x['col'] == y['col']), None)
                        if rec is None:
                            rec = {'row': y['row'], 'col': y['col'], 'read_as': y['old']}; f['read_fix'].append(rec); k1 += 1
                        rec.update(now=y['value'], how=y['kind'], yiwu=y['id'])
                    else:  # 印本刊误／两说／无从核定：值不动，记应作
                        rec = {'row': y['row'], 'col': y['col'], 'printed': r[ci], 'verdict': y['kind'], 'ying_zuo': y.get('value', ''), 'basis': y['basis'], 'yiwu': y['id']}
                        f.setdefault('yiwu', []).append(rec); k2 += 1
        if not hit:
            print('未找到格', y)
    d['status'] = ('AI 录入整理；创始人 2026-12-06 授权默认审定。逐页读图逐格录入；2026-12-14 疑误逐条核定（docs/sources/books/B033/yiwu.md）：'
                   '误读格与残泐推定格已改值（片段 read_fix 记原读，how=read／tui），印本刊误、两说、无从核定格照印本录，片段 yiwu 记「应作／另说」与依据')
    save(n, d); changed['yiwu ' + n] = (k1, k2)
print(changed)
