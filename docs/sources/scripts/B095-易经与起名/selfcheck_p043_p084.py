"""B095 PDF p043–p084 机读表自检 + 书中五格算法例题回验。

用法：python -X utf8 -I selfcheck_p043_p084.py [仓库根]
"""
import json, pathlib, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
D = ROOT / 'docs/sources/data'
load = lambda n: json.loads((D / n).read_text(encoding='utf-8'))
WX5 = set('金木水火土')
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'

for n in ('B095-p043-p050-bazi.json', 'B095-81shu-sanlei.json', 'B095-renge-peizhi.json', 'B095-sancai.json'):
    d = load(n)
    for k in ('source', 'pages', 'stroke_basis', 'note'):
        assert d.get(k), (n, k)

# ---- 八字表：书中表 = 五虎遁／五鼠遁算法；例题四柱 ----
bz = load('B095-p043-p050-bazi.json')
assert [x['干'] for x in bz['天干']] == list(GAN) and [x['支'] for x in bz['地支']] == list(ZHI)
assert all(x['五行'] in WX5 for x in bz['天干'] + bz['地支'])
gz = lambda i: GAN[i % 10] + ZHI[i % 12]
JZ = [gz(i) for i in range(60)]
for col, rows in bz['年上起月表'].items():  # 甲己年正月丙寅：首月天干 = (年干序*2+2)%10
    g0 = (GAN.index(col[0]) * 2 + 2) % 10
    assert rows == [GAN[(g0 + m) % 10] + ZHI[(2 + m) % 12] for m in range(12)], col
for col, rows in bz['日上起时表'].items():  # 甲己日子时甲子：子时天干 = (日干序*2)%10
    g0 = GAN.index(col[0]) * 2 % 10
    assert rows == [GAN[(g0 + h) % 10] + ZHI[h] for h in range(12)], col
year_gz = lambda y: JZ[(y - 4) % 60]  # 立春后
assert JZ.index('己丑') + 1 == 26 and year_gz(2009) == '己丑' and year_gz(2010) == '庚寅' and year_gz(2011) == '辛卯' and year_gz(2069) == '己丑'  # 书页 34
month_gz = lambda yg, m: bz['年上起月表'][next(k for k in bz['年上起月表'] if yg[0] in k)][m - 1]
hour_gz = lambda dg, h: bz['日上起时表'][next(k for k in bz['日上起时表'] if dg[0] in k)][(h + 1) // 2 % 12]
assert month_gz('戊子', 12) == '乙丑'  # 2009-02-03 立春前，书页 35
assert month_gz('己丑', 1) == '丙寅' and hour_gz('庚辰', 21) == '丁亥'  # 2009-02-04 21:40，书页 37
assert month_gz('辛酉', 7) == '丙申' and hour_gz('辛巳', 4) == '庚寅'  # 1981 八月初三寅时（申月），书页 38
WXOF = {x['干']: x['五行'] for x in bz['天干']} | {x['支']: x['五行'] for x in bz['地支']}
cnt = {}
for ch in '辛酉丙申辛巳庚寅':
    cnt[WXOF[ch]] = cnt.get(WXOF[ch], 0) + 1
assert cnt == {'金': 5, '火': 2, '木': 1}  # 书：五金二火一木
assert sorted(WX5 - set(cnt)) == ['土', '水']  # 书：缺水缺土 → 取水、土字

# ---- 81 数三类 ----
s = load('B095-81shu-sanlei.json')
nums = s['numbers']
assert [x['数'] for x in nums] == list(range(1, 82)), '1–81 不齐'
assert all(x['五行'] in WX5 for x in nums)
cls = {x['数']: x['类'] for x in nums}
assert cls[3].startswith('矛盾') and {n for n, c in cls.items() if c == '未列'} == {4, 38, 67}
assert sum(c == '吉' for c in cls.values()) == 28 and sum(c == '凶' for c in cls.values()) == 38
assert sum(c == '半吉半凶' for c in cls.values()) == 11
lookup = lambda n: n - 80 if n > 81 else n
assert lookup(95) == 15 and lookup(82) == 2 and lookup(81) == 81

# ---- 人格配置 ----
p = load('B095-renge-peizhi.json')
assert len(p['人格对天地格']) == 50
wg = p['人格对外格']
assert sorted((x['人格'], x['外格']) for x in wg) == [(r, w) for r in range(1, 11) for w in range(1, 11)]
assert [(x['人格'], x['外格']) for x in wg if x['等级'] == '书中缺'] == [(5, 2)]
OK = {'大吉', '吉', '半吉', '小吉', '半凶', '凶', '大凶', '未标', '书中缺'}
assert all(x['等级'] in OK for x in wg + p['人格对天地格'])

# ---- 三才 ----
sc = load('B095-sancai.json')
items = sc['items']
assert len(items) == 125 and len({x['天'] + x['人'] + x['地'] for x in items}) == 125
assert all(x['天'] in WX5 and x['人'] in WX5 and x['地'] in WX5 and x['等级'] in OK for x in items)
assert sorted(x['天'] + x['人'] + x['地'] for x in items if x['等级'] == '书中缺') == ['火水水', '火金金']
SC = {x['天'] + x['人'] + x['地']: x['等级'] for x in items}


# ---- 五格算法（书页 42–43，本书自定外格）----
def wuge(surname, given):
    s, g = list(surname), list(given)
    tian = s[0] + 1 if len(s) == 1 else sum(s)
    ren = s[-1] + g[0]
    di = g[0] + 1 if len(g) == 1 else sum(g)
    wai = s[0] + g[-1]  # 本书：姓首字 + 名末字，单名也不加 1（与「总格−人格+1」通行法不同）
    return dict(天格=tian, 人格=ren, 地格=di, 外格=wai, 总格=sum(s) + sum(g))


def wx(n):
    d = n % 10 or 10
    return '木火土金水'[(d - 1) // 2]


# 书中例题（笔画照书，张＝10 照书）
assert wuge([4], [1])['天格'] == 5                    # 王 4+1
assert wuge([5, 10], [1])['天格'] == 15               # 司徒
assert wuge([10], [7, 9])['人格'] == 17               # 张志英
assert wuge([15, 17], [4, 5])['人格'] == 21            # 欧阳少民（阳＝陽 17）
assert wuge([6], [12])['地格'] == 13                  # 齐斌（斌 12+1）
assert wuge([6], [6, 12])['地格'] == 18               # 巩光清
assert wuge([10], [5])['外格'] == 15                  # 张石
assert wuge([10], [6, 17])['外格'] == 27              # 秦自阳
assert wuge([15, 15], [9])['外格'] == 24              # 诸葛亮（诸 15）
assert wuge([5, 10], [5, 2])['外格'] == 7             # 司徒立人
assert wuge([7], [2, 5])['总格'] == 14                # 李二平（二按 2）
r = wuge([10], [11, 12])                              # 徐彩婷，书页 48
assert r['地格'] == 23 and r['总格'] == 33 and r['人格'] == 21  # 书称「人格部 23」不合，实算 21
r = wuge([10], [7, 6])                                # 洪秀全（洪 氵4+共6），书页 49
assert (r['天格'], r['人格'], r['地格']) == (11, 17, 13)
assert (wx(11), wx(17), wx(13)) == ('木', '金', '火')  # 书：人格阳金克天格木，地格阳火克人格金
assert SC['木金火'] == '凶'
assert wx(10) == '水' and wx(19) == '水' and wx(30) == '水' and wx(24) == '火'
print('B095 p043–p084 自检通过')
