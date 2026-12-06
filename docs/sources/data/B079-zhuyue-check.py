"""B079《臞仙肘后神枢》逐月吉凶日 720 格自检（AI 录入整理；创始人 2026-12-06 授权默认审定）。
用法：python docs/sources/data/B079-zhuyue-check.py
1) 凶格与通行推法逐格比对：建、破、天罡、河魁、受死、正四废、墓（书中自带，规律见下）；
2) 「和／宁」是否只由 月 × 日支 决定；输出规律表与例外；
3) 「天／地／人」做若干特征检验，报告最小误差（未找到规律）。"""
import json, collections, itertools, pathlib, sys
sys.stdout.reconfigure(encoding='utf-8')
G = '甲乙丙丁戊己庚辛壬癸'; Z = '子丑寅卯辰巳午未申酉戌亥'
GZ = [G[i % 10] + Z[i % 12] for i in range(60)]
data = json.loads((pathlib.Path(__file__).parent / 'B079-zhuyue.json').read_text(encoding='utf-8'))['days']
assert list(data) == GZ and all(len(v) == 12 for v in data.values())
M = range(1, 13)
TIANGANG = dict(zip(M, '巳子未寅酉辰亥午丑申卯戌'))
HEKUI = dict(zip(M, '亥午丑申卯戌巳子未寅酉辰'))
SHOUSI = dict(zip(M, '戌辰亥巳子午丑未寅申卯酉'))
SIFEI = {m: ['庚申辛酉', '壬子癸亥', '甲寅乙卯', '丙午丁巳'][(m - 1) // 3] for m in M}  # 正四废
MU = {m: ['乙未', '丙戌', '辛丑', '壬辰'][(m - 1) // 3] for m in M}  # 书中「墓」：春乙未 夏丙戌 秋辛丑 冬壬辰
GOOD = {'天和', '地和', '人和', '天宁', '地宁', '人宁'}

def expect(gz, m):
    b = gz[1]
    if b == Z[(m + 1) % 12]: return '建'
    if b == Z[(m + 7) % 12]: return '破'
    if b == TIANGANG[m]: return '天罡'
    if b == HEKUI[m]: return '河魁'
    if b == SHOUSI[m]: return '受死'
    if gz in (SIFEI[m][:2], SIFEI[m][2:]): return '四废'
    if gz == MU[m]: return '墓'
    return None

bad = []
for gz in GZ:
    for m in M:
        v, e = data[gz][m - 1], expect(gz, m)
        if (e is None and v not in GOOD) or (e is not None and v != e):
            bad.append((gz, m, v, e or '和/宁'))
print('总格数', sum(len(v) for v in data.values()))
print('等级计数', dict(collections.Counter(x for v in data.values() for x in v)))
print('凶格不符', bad)

hn = collections.defaultdict(collections.Counter)
for gz in GZ:
    for m in M:
        v = data[gz][m - 1]
        if v in GOOD: hn[(m, gz[1])][v[1]] += 1
print('\n「和／宁」月 × 日支（· = 该月该支只出凶格）\n     ' + ' '.join(Z))
for m in M:
    print(f'{m:>2}月 ' + ' '.join('·' if (m, z) not in hn else max(hn[(m, z)], key=hn[(m, z)].get) for z in Z))
exc = {k: dict(c) for k, c in hn.items() if len(c) > 1}
print('和宁例外', exc)

rows = [(i, m, data[GZ[i]][m - 1][0]) for i in range(60) for m in M if data[GZ[i]][m - 1] in GOOD]
def err(key):
    d = collections.defaultdict(collections.Counter)
    for i, m, lv in rows: d[key(i, m)][lv] += 1
    return len(d), sum(sum(c.values()) - max(c.values()) for c in d.values())
print('\n「天／地／人」特征检验（键数, 误判数 / %d）' % len(rows))
for name, key in [('月, 日支', lambda i, m: (m, i % 12)), ('月, 日干', lambda i, m: (m, i % 10)),
                  ('月, 序数 mod 3', lambda i, m: (m, i % 3)), ('月, 日支, 干序 mod 3', lambda i, m: (m, i % 12, (i // 12) % 3)),
                  ('日干支（不分月）', lambda i, m: i)]:
    print(' ', name, err(key))

assert bad == [('壬子', 6, '人和', '四废')], bad  # 唯一凶格不符：刻本疑漏标
assert exc == {(12, '亥'): {'宁': 4, '和': 1}}, exc  # 唯一和宁例外：丁亥十二月「地和」
print('\n自检通过')
