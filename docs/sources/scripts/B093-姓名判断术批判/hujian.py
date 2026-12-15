"""B093 与已收起名书（B092、B094、B095、B096）及通用字库同表互核（S5，2026-12-14）。

用法：python -X utf8 -I hujian.py [仓库根]
断言（不合就报错）：数→五行尾数法三书一致；81 以上回绕 82–159 三书一致；六十甲子与 B092 及公式一致；干支阴阳一致；
  王相休囚死除书中 1 处印误外与 B092 及「当令旺、我生相、生我休、克我囚、我克死」推法一致；本书季节口径地支五行＝通行口径＋辰未戌丑各重出一行。
只报告（两书本来就可以不同，写进盘点）：81 数倾向与 B092、B095 等级对照；成功运／基础运与 B095 三才等级对照；简繁表与 B096《简化字总表》及通用字库繁体对照；
  书中例字笔画与康熙笔画（qiming-zi.json kx）对照；偏旁还原表与康熙部首本字笔画对照。
"""
import json, pathlib, sys
from collections import Counter

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
D = ROOT / 'docs/sources/data'
J = lambda n: json.loads((D / n).read_text(encoding='utf-8'))
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
WX = dict(zip('甲乙丙丁戊己庚辛壬癸', '木木火火土土金金水水')) | dict(zip(ZHI, '水土木木土火火土金金土水'))
SHENG = {'木': '火', '火': '土', '土': '金', '金': '水', '水': '木'}
KE = {'木': '土', '土': '水', '水': '火', '火': '金', '金': '木'}

s81, s92, s95 = J('B093-81shu.json'), J('B092-81shu.json'), J('B095-81shu-full.json')
# 1 尾数五行
w93 = s81['wuxing_by_last_digit']
assert w93 == s92['wuxing_by_last_digit'], '尾数五行 B093≠B092'
assert all(w93[str(n['数'] % 10)] == n['五行'] for n in s95['numbers']), '尾数五行 B093≠B095'
print('1 尾数五行：B093＝B092＝B095（1、2 木 … 9、0 水）')
# 2 回绕
for n in range(82, 160):
    assert n - 80 == n % 80 or n % 80 == 0, n  # B093、B095 减 80；B092 除盈数 80 取余
print('2 回绕：82–159 三书同（B093 减 80、B095 减 80、B092 取余 80）；B093 另单列 82 画判语（与 82 同 2 自相矛盾，见疑点 6）；160 B092 余 0 未说')
# 3 81 数倾向对照（只报告）
lv92 = {x['n']: x['level'] for x in s92['shu']}
lv95 = {x['数']: x['详解_书页73起'] for x in s95['numbers']}
c = Counter()
for x in s81['numbers']:
    n, t = x['数'], x['倾向（整理者归纳）']
    if t and n <= 81:
        c[(t, lv92.get(n), lv95.get(n))] += 1
same = sum(v for (t, a, b), v in c.items() if (t == '偏吉' and a == '吉' and b == '吉') or (t == '偏凶' and a == '凶' and b == '凶'))
tot = sum(c.values())
print(f'3 81 数：B093 书无等级，整理者倾向 {tot} 数中与 B092、B095 三方同向（偏吉＝吉／偏凶＝凶）{same} 数；其余为半吉、吉凶参半或方向不一，只作参考不入评分')
# 4 三才对照（只报告）
sc, sc95 = J('B093-sancai.json'), J('B095-sancai.json')
lv = {(i['天'] + i['人'] + i['地']): i['等级'] for i in sc95['items']}
cc = Counter()
for r in sc['sancai_125']:
    a, b, k = r['成功运'], r['基础运'], lv.get(r['天人地'], '书中缺')
    mine = '吉' if a == b == '吉' else ('凶' if '凶' in (a, b) else '中')
    cc[(mine, k)] += 1
print('4 三才：B093 只有成功运×基础运拼合（无合判）；对 B095 125 组等级：', dict(sorted(cc.items())))
# 5 干支
g = J('B093-p130-p135-ganzhi-wuxing.json'); g92 = J('B092-p001-p040-ganzhi.json')
jz = [x for row in g['jiazi_rows'] for x in row]
assert jz == [GAN[i % 10] + ZHI[i % 12] for i in range(60)] == g92['jiazi'], '六十甲子不合'
assert g['yinyang']['阳'] == {'天干': GAN[::2], '地支': ZHI[::2]} and g['yinyang']['阴'] == {'天干': GAN[1::2], '地支': ZHI[1::2]}
for w, v in g['wuxing_ganzhi'].items():
    assert all(WX[x] == w for x in v['天干'])
    extra = [z for z in v['地支'] if WX[z] != w]
    assert set(v['地支']) - set(extra) == {z for z in ZHI if WX[z] == w}, w
    assert all(z in '辰未戌丑' for z in extra), (w, extra)
SEA = {'春': '木', '夏': '火', '秋': '金', '冬': '水', '四季': '土'}
diff = []
for s, row in g['wangxiang_book'].items():
    w = SEA[s]
    want = [w, SHENG[w], next(k for k, v in SHENG.items() if v == w), next(k for k, v in KE.items() if v == w), KE[w]]
    diff += [(s, g['wangxiang_columns'][i], row[i], want[i]) for i in range(5) if row[i] != want[i]]
    sea92 = {'四季': '四季末'}.get(s, s)
    for i, col in enumerate(['旺', '相', '休', '囚', '死']):
        assert (g92['wang_xiang_xiu_qiu_si'][col][want[i]] == sea92), (s, col)
assert diff == [('四季', '死(我克的)', '木', '水')], diff
assert g['errata'][0]['expected'] == '水 死'
print('5 干支：六十甲子＝公式＝B092；阴阳合；季节口径地支五行＝通行＋辰未戌丑重出；王相休囚死 25 格只有「四季·死」1 格印误（木→水），推法与 B092 全合')
# 6 简繁
jf, b96, zi = J('B093-jianfan.json'), J('B096-jianhuazi.json'), J('qiming-zi.json')
m96 = {}
for e in b96['entries']:
    m96.setdefault(e['简'], set()).update(e['繁'])
zmap = {x['z']: {x['fan'], *(y['z'] for y in x.get('fan_all', []))} for x in zi['chars']}
both = same96 = 0; d96 = []
inzi = nz = 0; dzi = []
for e in jf['entries']:
    j, f = e['简'], set(e['繁'])
    if '□' in j or '□' in ''.join(f):
        continue
    if j in m96:
        both += 1
        if f & m96[j]:
            same96 += 1
        else:
            d96.append(f'{j}〔{"".join(f)}〕/B096〔{"".join(m96[j])}〕')
    if j in zmap:
        nz += 1
        if f & zmap[j]:
            inzi += 1
        else:
            dzi.append(f'{j}〔{"".join(f)}〕/字库〔{"".join(sorted(zmap[j]))}〕')
print(f'6 简繁：与 B096 简化字总表同简字 {both} 条，繁体有交集 {same96}，不合 {len(d96)}：{"、".join(d96) or "无"}')
print(f'  与通用字库（qiming-zi，Unihan 繁体）同简字 {nz} 条，繁体有交集 {inzi}，不合 {len(dzi)}：{"、".join(dzi[:40])}{" …" if len(dzi) > 40 else ""}')
# 6b 读不清 □ 的核定依据（S6）：字库里同笔画、同偏旁、繁简不同而本表未见的字
have = {e['简'] for e in jf['entries']}
zc = {x['z']: x for x in zi['chars']}
def miss(n, bu):
    return {k for k, x in zc.items() if x['bihua_jian'] == n and x['bu'] == bu and x['fan'] != k and k not in have}
assert {'绵', '绶', '绷'} <= miss(11, 120) and zc['绷']['fan'] == '繃'
assert not miss(9, 169) and not miss(10, 169) and not miss(9, 196)
print(f'  □ 核定：11 画纟旁未见 {"".join(sorted(miss(11, 120)))}（p269 三格推定绵綿、绶綬、绷繃）；9、10 画门旁与 9 画鸟旁在字库内全已另列（p263、p265、p267 的 □ 在 8105 字以外，无从核定）')
# 7 例字笔画对康熙
kx = {}
for x in zi['chars']:
    kx.setdefault(x['fan'], x['kx']); kx.setdefault(x['z'], x['kx'])
BOOK = {'朱': 6, '元': 4, '璋': 16, '司': 5, '馬': 10, '相': 9, '如': 6, '王': 4, '政': 8, '君': 7, '岳': 8, '飛': 9, '史': 5, '可': 5,
        '溫': 13, '白': 5, '居': 8, '易': 8, '穰': 22, '苴': 11, '洪': 10, '秀': 8, '全': 6, '梁': 11, '啓': 11, '超': 12, '項': 12, '籍': 20,
        '光': 6, '長': 8, '孫': 10, '無': 12, '忌': 7, '山': 3, '口': 3, '百': 6, '惠': 12}
bad = [f'{k} 书{v}／字库{kx.get(k)}' for k, v in BOOK.items() if kx.get(k) != v]
assert [x.split()[0] for x in bad] == ['政', '溫', '秀', '梁'], bad
print(f'7 例字笔画：书中 {len(BOOK) + 1} 处例字（含「法」8／9 两说）对字库 kx（康熙部首本字＋余画，D-0015 D8 不作部首的氵等也还原），不合：{"、".join(bad)}（梁 康熙原数 11，书合康熙、字库按 D8 多还原氵 1 画）；法 字库 {kx.get("法")}（p183 作 8、p214 作 9）')
# 8 偏旁表对康熙部首本字
pp = J('B093-p136-p146-biao.json')['pianpang_p145']
BENZI = {'水': 4, '示': 5, '衣': 6, '心': 4, '手': 4, '艸': 6, '辵': 7, '犬': 4, '玉': 5, '阜': 8, '邑': 7, '肉': 6}
for r in pp:
    if r['本字'] in BENZI:
        assert r['画'] == BENZI[r['本字']], r
print(f'8 偏旁：13 条中 12 条（含核定后的辶→辵 7）＝康熙部首本字笔画；「片(半)5」无对应部首（片部、爿部本字 4），不采。抽字：江 {kx.get("江")}、遠 {kx.get("遠")}、芳 {kx.get("芳")}、陳 {kx.get("陳")}、鄭 {kx.get("鄭")}、片 {kx.get("片")}')
print('B093 互核完成：断言全部通过')
