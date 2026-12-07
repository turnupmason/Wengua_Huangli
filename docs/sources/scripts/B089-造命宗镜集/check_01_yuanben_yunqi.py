"""B089 卷一卷二（¶1–1730）机读表自检。
用法: python -I check_01_yuanben_yunqi.py
断言格数完整（8 卦×6 爻、24 山×12 支、5 气×12 支、25 墓运、60 年等）与推法规律；
原书与推算不合之处只打印「原书异」，不报错（这些已记入知识稿疑点）。
"""
import json, os, sys
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import gen_01_yuanben_yunqi as G

DATA = G.DATA
def load(n):
    with open(os.path.join(DATA, n), encoding='utf-8') as f:
        return json.load(f)
diffs = []

# 1 浑天五气
h = load('B089-浑天五气.json')
assert len(h['卦']) == 8 and all(len(v['六爻']) == 6 for v in h['卦'].values())
assert sorted(h['二十四山']) == sorted(G.SHAN24) and all(len(v['年支→气']) == 12 for v in h['二十四山'].values())
for g, v in h['卦'].items():
    covered = ''.join(y['太岁年支'] for y in v['六爻'])
    assert sorted(covered) == sorted(G.ZHI), g
    computed_rows = [y['太岁年支'] for y in reversed(v['六爻'])]
    for a, b in zip(computed_rows, v['原书太岁行(上→初)']):
        assert set(a) == set(b), (g, a, b)   # 原书「五天五气图」每卦年份行与起宫推算一致
assert h['二十四山']['乾']['年支→气']['寅']['五天气'] == '赤天火'  # ¶1099 例

# 2 卦气候爻
q = load('B089-卦气候爻.json')
assert len(q['四正卦分爻']) == 24 and len(q['辟卦候爻']) == 72
for r in q['四正卦分爻']:
    if r['原书']:
        assert r['原书'] == r['纳甲'], r
hy = {(r['辟卦'], r['爻']): r['纳甲'] for r in q['辟卦候爻']}
for r in q['原书可读候爻']:
    if hy[(r['卦'], r['爻'])] != r['干支']:
        diffs.append(f"候爻 {r['卦']}{r['爻']}：原书 {r['干支']}，推算 {hy[(r['卦'], r['爻'])]}")
assert sorted({r['节气'] for r in q['辟卦候爻']}) == sorted(G.QI24)

# 3 五气生胎养
s = load('B089-五气生胎养.json')
for st, byqi in s['表'].items():
    assert len(byqi) == 5
    for qi, v in byqi.items():
        assert len(v['五格']) == 5, (st, qi)
        for nm, c in v['五格'].items():
            if c['推算'] != c['原书']:
                diffs.append(f"{st}·{qi}·{nm}：原书 {c['原书']}，推算 {c['推算']}")

# 4 五天气化运
w = load('B089-五天气化运.json')
assert len(w['五气']) == 5
for qi, d in w['五气'].items():
    wx = qi[-1]
    zs = [a['支'] for a in d['阶段']]
    assert sorted(zs) == sorted(G.ZHI), qi
    for a in d['阶段']:
        assert G.stage_zhi(wx, a['阶段']) == a['支'], (qi, a)
        for kind in ('宜化', '忌化'):
            for item in a[kind]:
                gz, he = item.split('+')
                assert gz[1] == a['支'] and G.HE[gz[0]] == he, (qi, item)
                r = G.rel(wx, G.HUA[gz[0]])
                assert (r in ('同', '生我', '我克')) == (kind == '宜化'), (qi, item, r)
    assert len(d['化']) == 5
    for c in d['化']:
        assert (c['对本气'] in ('同', '生我', '我克')) == (c['判'] == '吉'), (qi, c)
    # 胎煞：漏胎/堕胎＝本气胎支上纳音为我生者
    tz = G.stage_zhi(wx, '胎')
    for nm, gz in d['胎煞'].items():
        r = G.rel(wx, G.nayin_wx(gz))
        assert gz[1] == tz, (qi, gz)
        if nm in ('漏胎', '堕胎'):
            assert r == '我生', (qi, nm, gz)
        else:
            diffs.append(f"{qi}·{nm} {gz}：纳音对本气为「{r}」")

# 5 洪范墓运
m = load('B089-洪范墓运.json')
assert len(m['洪范五行']) == 24
cnt = {}
for s_, wx in m['洪范五行'].items():
    cnt[wx] = cnt.get(wx, 0) + 1
assert cnt == {'水': 8, '木': 3, '火': 4, '金': 4, '土': 5}, cnt   # 原书「水八山、土五山、金四山、火四山、木三山」
assert len(m['墓运']) == 20   # 4 墓 × 5 年干组（水土同墓，共二十五运之说见知识稿）
for r in m['墓运']:
    assert r['墓运'] == r['原书墓运'] and r['运'] == r['原书运'], r
    # 所忌地支＝克运之五行三合局＋其临官
    ke = [k for k, v in G.KE.items() if v == r['运']][0]
    expect = set(G.ZHI[(G.ZHI.index(G.CHANGSHENG[ke]) + i) % 12] for i in (0, 4, 8, 3)) if ke != '土' else set('辰戌丑未')
    assert set(G.JI_ZHI[r['运']]) == expect, (r['运'], expect)
    t = r['五运制化']['原书']
    if t and not r['五运制化']['推算'].startswith(t):
        diffs.append(f"五运制化 {r['年干']}年{r['山组']}山 {r['墓运']}：原书「{t}」，推算「{r['五运制化']['推算']}」")
fei = m['飞宫']['表(墓支+顺逆→月建支→宫)']
assert len(fei) == 8 and all(len(v) == 12 for v in fei.values())
assert fei['丑顺']['巳'] == '巽'   # ¶1665、¶1667 两例

# 6 运气司天
y = load('B089-运气司天.json')
assert len(y['司天在泉']) == 6 and len(y['五运']) == 10 and len(y['六气分司']) == 6
order = ['厥阴风木', '少阴君火', '太阴湿土', '少阳相火', '阳明燥金', '太阳寒水']
for k, v in y['司天在泉'].items():
    assert order.index(v['在泉']) == (order.index(v['司天']) + 3) % 6, k
i0 = G.QI24.index('大寒')
for n, f in enumerate(y['六气分司']):
    assert f['起'] == G.QI24[(i0 + 4 * n) % 24] and f['止'] == G.QI24[(i0 + 4 * n + 4) % 24], f
for g, v in y['五运'].items():
    assert v['天运空亡山(推算，洪范五行)'][0] in v['原书'], (g, v)
    if v['平气条件(不及年，年前大寒后日时遇)']:
        assert v['平气条件(不及年，年前大寒后日时遇)'][0] == G.HE[g], g
yrs = [x for e in y['逐年'] for x in e['年'].split()]
assert len(yrs) == 58 and len(set(yrs)) == 58
missing = sorted(set(G.JIAZI) - set(yrs), key=G.JIAZI.index)
assert missing == ['丙子', '丙午'], missing   # 原书缺此一组
for e in y['逐年']:
    a = e['年'].split()
    assert G.nayin_wx(a[0]) == G.nayin_wx(a[1])
    if e['年克']:
        assert G.KE[G.nayin_wx(a[0])] == e['年克'], e['年']   # 「某运年克」＝年纳音所克
    zz = ''.join(sorted(x[1] for x in a))
    key = next(k for k in y['司天在泉'] if sorted(k) == sorted(zz))
    st = y['司天在泉'][key]['司天']
    if not e['司天在泉(原书)'][0][:2] in st:
        diffs.append(f"{e['年']} 司天：原书「{e['司天在泉(原书)'][0]}」，例当「{st}」")
    zq = y['司天在泉'][key]['在泉']
    if not e['司天在泉(原书)'][1][:2] in zq:
        diffs.append(f"{e['年']} 在泉：原书「{e['司天在泉(原书)'][1]}」，例当「{zq}」")

# 7 律吕
l = load('B089-律吕.json')
assert len(l['十二律']) == 12
names = [t['律'] for t in l['十二律']]
seq = l['相生次序']
for a, b in zip(seq, seq[1:]):
    za = G.ZHI[names.index(a)]; zb = G.ZHI[names.index(b)]
    assert (G.ZHI.index(zb) - G.ZHI.index(za)) % 12 == 7, (a, b)   # 隔八相生
gw = l['山律吕相生']['干维']; dz = l['山律吕相生']['地支']
for a, b in zip(gw, gw[1:]):
    assert (G.SHAN24.index(b) - G.SHAN24.index(a)) % 24 == 14, (a, b)
for a, b in zip(dz, dz[1:]):
    assert (G.ZHI.index(b) - G.ZHI.index(a)) % 12 == 7, (a, b)
for t in l['十二律']:
    norm = t['管长(原书)'].replace('〇', '')
    if norm != t['九进位推算']:
        diffs.append(f"律管 {t['律']}：原书 {t['管长(原书)']}，九进位推算 {t['九进位推算']}")

print('自检通过。原书与推算不合（已记疑点）：')
for d in diffs:
    print(' -', d)
