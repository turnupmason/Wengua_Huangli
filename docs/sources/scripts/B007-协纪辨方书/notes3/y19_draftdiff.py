# python -W ignore y19_draftdiff.py — compare OCR draft (B007-nianbiao.json, 甲寅—癸亥 文字) with y19.json readings
import json, os, re
H = os.path.dirname(os.path.abspath(__file__))
D = json.load(open('D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-nianbiao.json', encoding='utf-8'))['years']
Y = {y['year']: y for y in json.load(open(os.path.join(H, 'y19.json'), encoding='utf-8'))['years']}
YRS = list(Y)


def mine(y):
    d = {}
    for k, v in y['ji_text'].items():
        if k == '三元紫白':
            for yuan, s in v.items():
                for star, p in s.items(): d[yuan + star] = p
        elif isinstance(v, dict):
            for k2, v2 in v.items():
                if k2 != '十二吉山宜': d[k2] = v2
        else: d[k] = v
    for sec in y['xiong_text'].values(): d.update(sec)
    d['巡山罗喉'] = d.pop('巡山罗睺')
    return {k: v.replace(' ', '') for k, v in d.items()}


M = {g: mine(Y[g]) for g in YRS}
LAB = sorted({k for m in M.values() for k in m if not k[:2] in ('上元', '中元', '下元')} | {'一白', '六白', '八白', '九紫', '上元', '中元', '下元', '只门'}, key=len, reverse=True)
STOP = '开山立向修方吉|开山立向修方凶|开山凶|立向凶|修方凶|三元紫白|盖山黄道|通天窍|走马六壬|四利三元|十二吉山宜[^月]*年月日时|太岁[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]干.支.纳音属.'
blob = ''.join(s for g in YRS for s in D[g]['文字'])
blob = re.sub(STOP, '|', blob)
pat = re.compile('(' + '|'.join(map(re.escape, LAB)) + ')')
parts = pat.split(blob)
pairs, yuan = [], ''
for i in range(1, len(parts), 2):
    lab, val = parts[i], parts[i + 1].split('|')[0].strip()
    if lab in ('上元', '中元', '下元'): yuan = lab; continue
    if lab in ('一白', '六白', '八白', '九紫'):
        if not yuan: continue
        lab = yuan + lab
    if lab == '只门': lab = '巨门'
    pairs.append((lab, val))
# records: start new record when a label repeats
recs, cur = [], {}
for lab, val in pairs:
    if lab in cur: recs.append(cur); cur = {}
    cur[lab] = val
recs.append(cur)
seen, rows = set(), []
for r in recs:
    score = {g: sum(1 for k, v in r.items() if M[g].get(k) == v.replace(' ', '')) for g in YRS}
    g = max(score, key=score.get)
    if score[g] < 2 or score[g] < 0.6 * len(r): continue
    for k, v in r.items():
        if k in M[g] and M[g][k] != v.replace(' ', '') and len(v) <= 16 and (g, k, v) not in seen:
            seen.add((g, k, v)); rows.append((g, k, v, M[g][k]))
for g, k, v, m in rows: print(f'| {g} | {k} | {v} | {m} |')
print(len(rows), 'diffs')
print('--- values matching no year (true misreads / spill) ---')
allv = {}
for g in YRS:
    for k, v in M[g].items(): allv.setdefault(k, set()).add(v)
seen2 = set()
for lab, val in pairs:
    v = val.replace(' ', '')
    if v not in allv.get(lab, set()) and (lab, v) not in seen2:
        seen2.add((lab, v)); print(f'{lab}\t{v[:40]}')
