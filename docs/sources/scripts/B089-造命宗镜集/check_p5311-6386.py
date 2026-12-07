"""B089 ¶5311–6386 機讀表自檢（格數完整、干支合法、表內規律與原文推法互證）。
用法：python -I check_p5311-6386.py [仓库根]
"""
import json, pathlib, sys
sys.stdout.reconfigure(encoding="utf-8")

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
D = ROOT / 'docs/sources/data'
L = lambda n: json.loads((D / n).read_text(encoding='utf-8'))
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
WX_G = dict(zip(G, '木木火火土土金金水水'))
WX_Z = dict(zip(Z, '水土木木土火火土金金土水'))
KE = {'木': '土', '土': '水', '水': '火', '火': '金', '金': '木'}
SHENG = {'木': '火', '火': '土', '土': '金', '金': '水', '水': '木'}
chong = lambda a, b: (Z.index(a) - Z.index(b)) % 12 == 6

zz, ys, qm = L('B089-p5311-5345-zaozang.json'), L('B089-p5347-5401-yongshi.json'), L('B089-p5651-6386-qimen.json')
for o in (zz, ys, qm):
    assert {'source', 'pages', 'note'} <= set(o)

# —— 造葬日表 ——
assert set(zz['伏斷日']['data']) == set(Z)                      # 12 支齊
assert len(zz['九土鬼']['data']) == 9 and all(d in JZ for d in zz['九土鬼']['data'])
for grp, days in zz['火星']['data'].items():                    # 每組相隔九位
    idx = [JZ.index(d) for d in days]
    assert all((b - a) % 60 == 9 for a, b in zip(idx, idx[1:])), grp
assert [len(v) for v in zz['火星']['data'].values()] == [7, 7, 6]
assert len(zz['監造吉日']['data']) == 22 == len(set(zz['監造吉日']['data']))
assert len(zz['拆屋吉日']['data']) == 35 == len(set(zz['拆屋吉日']['data']))
assert set(zz['葬埋逐月吉日']['data']) == {str(i) for i in range(1, 13)}
for k in ('監造吉日', '拆屋吉日', '九土鬼'):
    assert all(d in JZ for d in zz[k]['data']), k
assert all(d in JZ for v in zz['葬埋逐月吉日']['data'].values() for d in v)


def zhengchong(ming, ri):   # 竪造忌：日干克命干且日支冲命支
    return KE[WX_G[ri[0]]] == WX_G[ming[0]] and chong(ming[1], ri[1])


ex = zz['竪造忌']['本命']['example']
assert zhengchong(ex['生年'], ex['忌']) and not any(zhengchong(ex['生年'], d) for d in ex['不忌'])

# —— 用時 ——
wbu = ys['五不遇時']['data']
assert set(wbu) == set(G)
for g, sz in wbu.items():
    start = G.index('甲丙戊庚壬'[G.index(g) % 5])                  # 五鼠遁：甲己日起甲子時…
    assert JZ.index(sz) % 10 == (start + Z.index(sz[1])) % 10, sz   # 時柱合五鼠遁
    assert KE[WX_G[sz[0]]] == WX_G[g] and G.index(sz[0]) % 2 == G.index(g) % 2, sz   # 同性相克
MU = dict(zip(G, '未戌戌丑戌丑丑辰辰未'))                         # 陽干五行墓、陰干陰墓
rumu = {d for d in JZ if MU[d[0]] == d[1]}
got = {d for v in ys['時干入墓']['data'].values() for d in v}
assert rumu == got == set('丙戌 丁丑 戊戌 己丑 壬辰 癸未'.split())
for grp, v in ys['時干入墓']['data'].items():                    # 時柱確在該日組出現
    s = G.index('甲丙戊庚壬'[G.index(grp[0]) % 5])
    assert all(JZ.index(d) % 10 == (s + Z.index(d[1])) % 10 for d in v), grp
assert len(ys['二十四時']['pairs']) == 12
assert [p[1] for p in ys['二十四時']['pairs']] == list('亥子丑寅卯辰巳午未申酉戌')
assert sorted(sum(ys['神藏煞沒']['data'].values(), [])) == sorted('甲庚丙壬乾坤艮巽乙辛丁癸')

# —— 奇門 ——
assert len(qm['九宮']['data']) == 9
ju = qm['局元']['data']
assert sorted(sum(ju.values(), [])) == sorted(d for d in JZ if d[0] in '甲己')   # 12 符頭全
for name, zs in (('上局', '子午卯酉'), ('中局', '寅申巳亥'), ('下局', '辰戌丑未')):
    assert all(d[1] in zs for d in ju[name])
assert set(qm['六甲六儀']['data']) == {d for d in JZ if d[0] == '甲'}
assert sorted(sum(qm['三奇得使']['data'].values(), [])) == sorted(qm['六甲六儀']['data'])
assert len(qm['八門本宮']['data']) == 8 == len(set(qm['八門本宮']['data'].values()))
xing = qm['九星']['data']
assert sorted(v['宮'] for v in xing.values()) == list('123456789')
GUA_WX = {'1': '水', '2': '土', '3': '木', '4': '木', '5': '土', '6': '金', '7': '金', '8': '土', '9': '火'}
assert all(GUA_WX[v['宮']] == v['五行'] for v in xing.values())
# 星氣：同類=相、我生=旺、生我=廢、我克=休、克我=囚
MZ = {'木': '寅卯', '火': '巳午', '土': '辰戌丑未', '金': '申酉', '水': '亥子'}
inv = {v: k for k, v in SHENG.items()}
inv_ke = {v: k for k, v in KE.items()}
for w, m in qm['星氣（本書口徑）']['months'].items():
    assert m == {'相': MZ[w], '旺': MZ[SHENG[w]], '廢': MZ[inv[w]], '休': MZ[KE[w]], '囚': MZ[inv_ke[w]]}, w
# 八神沿後天八卦順（陽）逆（陰）布
bs = qm['八神']
for yin, key in ((False, 'example_陽遁直符坎'), (True, 'example_陰遁直符坎')):
    ring = bs['ring'] if not yin else [bs['ring'][0]] + bs['ring'][:0:-1]
    assert dict(zip(ring, bs['order'])) == bs[key], key
# 六儀擊刑：所刑之支在所加之宮
GZ = {'1': '子', '2': '未申', '3': '卯', '4': '辰巳', '6': '戌亥', '7': '酉', '8': '丑寅', '9': '午'}
for jia, (gong, why) in qm['六儀擊刑']['data'].items():
    assert why[-1] in GZ[gong] or why[0] in GZ[gong] and why.endswith('自刑'), jia
assert set(qm['六儀擊刑']['data']) == set(qm['六甲六儀']['data'])
# 門迫：所列皆門克宮
MEN_WX = {'開': '金', '休': '水', '生': '土', '傷': '木', '杜': '木', '景': '火', '死': '土', '驚': '金'}
for side in ('吉門被迫', '凶門被迫'):
    for men, gs in qm['門迫'][side].items():
        assert all(KE[MEN_WX[men]] == GUA_WX[g] for g in gs), men
# 天三門、地四戶例：己亥年八月初六壬午日午時
ex = qm['天三門地四戶']['example']
jiang, shi = Z.index(ex['月將']), Z.index('午')
at = lambda z: Z[(Z.index(z) - jiang + shi) % 12]               # 某支加臨之方
assert sorted(at(z) for z in '卯未酉') == sorted(ex['天門'])
JC = '建除滿平定執破危成收開閉'
fang = {JC[i]: Z[(shi + i) % 12] for i in range(12)}              # 建加時支順輪
assert {k: fang[k] for k in '除定危開'} == ex['地戶']
# 玉女守門：陽一局六儀順布 1–6 宮（中五寄坤），直使從旬首宮按時數順行到七宮
yi = {'甲子': 1, '甲戌': 2, '甲申': 3, '甲午': 4, '甲辰': 5, '甲寅': 6}
GONG_MEN = {1: '休', 2: '死', 3: '傷', 4: '杜', 5: '死', 6: '開', 7: '驚', 8: '生', 9: '景'}
for xun, (sz, men) in qm['玉女守門_陽一局']['data'].items():
    jia = yi[xun[:2]]
    assert jia + (JZ.index(sz) - JZ.index(xun[:2])) == 7 and GONG_MEN[jia] == men, xun
assert len(qm['格局']) >= 25
print('B089 ¶5311–6386 自檢通過')
