"""B079 逐月吉凶日 720 格 与 B085《选择》卷二所抄臞仙「逐月吉凶日」逐格互核（S5）。
python -X utf8 hudui720.py
B085 数据：docs/sources/data/B085-zhuyue-60.tsv（选择.pdf 第 31–35 页，排印本）。
每个不同格都已对两书原图（B079 3.pdf p2–p4 5× 放大；B085 选择.pdf p31–35），定案写在 DINGAN，
并用 B079 自身「和／宁 只由 月×日支 决定」的通例（B079-zhuyue-check.py）判哪一边合例。"""
import json, csv, pathlib, collections, sys
sys.stdout.reconfigure(encoding='utf-8')
D = pathlib.Path(__file__).resolve().parents[2] / 'data'
a = json.loads((D / 'B079-zhuyue.json').read_text(encoding='utf-8'))['days']
rows = list(csv.reader((D / 'B085-zhuyue-60.tsv').open(encoding='utf-8'), delimiter='\t'))[1:]
assert len(rows) == 60 and [r[1] for r in rows] == list(a)
GOOD = {'天和', '地和', '人和', '天宁', '地宁', '人宁'}
# 月×日支 的和／宁通例（以 B079 全表多数为准）
hn = collections.defaultdict(collections.Counter)
for gz, v in a.items():
    for m, x in enumerate(v, 1):
        if x in GOOD: hn[(m, gz[1])][x[1]] += 1
rule = {k: c.most_common(1)[0][0] for k, c in hn.items()}
DINGAN = {  # (日, 月): 定案
    ('己巳', 12): '两说并存：明刻作「天宁」（3.pdf p2右末格，5×，左无土旁），B085 作「地宁」；同为宁，天地人无推法，以明刻为准',
    ('戊寅', 9): '读法相同（受死）；B085 该格未加黑底，只是排印体例，不算异文',
    ('辛巳', 11): '两说并存：明刻作「天和」（3.pdf p2左，5× 清楚），B085 作「人和」；同为和，以明刻为准',
    ('庚寅', 2): '从明刻「天宁」：二月寅日本表通例为宁（丙寅、戊寅、壬寅、甲寅二月皆宁），B085「天和」不合例，系 B085 转抄之误',
    ('癸巳', 3): '两说并存：明刻作「人宁」（3.pdf p3右末列），B085 作「天宁」；同为宁，以明刻为准',
    ('庚申', 5): '从明刻「地和」：五月申日本表通例为和（壬申、甲申、丙申、戊申五月皆和），B085「地宁」不合例，系 B085 转抄之误',
}
diff = []
for r in rows:
    gz = r[1]
    for m in range(1, 13):
        x, y = a[gz][m - 1], r[1 + m]
        if x != y:
            ex = rule.get((m, gz[1]))
            fit = lambda s: ('合例' if s in GOOD and s[1] == ex else '不合例') if ex and s in GOOD else '—'
            diff.append((r[0], gz, m, x, y, fit(x), fit(y)))
print(f'720 格逐格比对：相同 {720 - len(diff)}，不同 {len(diff)}')
print('B085页\t日\t月\tB079\tB085\tB079合例\tB085合例\t定案')
for d in diff: print(*d, DINGAN.get((d[1], d[2]), '★未定案'), sep='\t')
# 两书同有、而与推法不合的格：说明是原书本来如此，不是录入错
same_odd = [(gz, m, a[gz][m - 1]) for gz, m in (('壬子', 6), ('丁亥', 12), ('癸巳', 12)) if a[gz][m - 1] == next(r for r in rows if r[1] == gz)[1 + m]]
print('两书同作、与推法／通例不合的格：', same_odd)
same_rows = sum(1 for d in diff if d[3] in GOOD and d[4] in GOOD and d[3][1] == d[4][1])
print(f'其中「和／宁」同级、只差天地人的 {same_rows} 格；级别不同的 {sum(1 for d in diff if d[3][1:] != d[4][1:] and d[3] in GOOD)} 格；凶格读法 0 处不同')
assert {(d[1], d[2]) for d in diff} == set(DINGAN), '有新异文未定案'
assert len(same_odd) == 3
print('互核通过')
