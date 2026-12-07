"""B094《宝宝起名实用宝典》PDF p001–p040 机读表自检。

用法：python -X utf8 -I check_p001_p040.py [仓库根]
- B094-shili.json：按书中五格算法重算 16 例全部候选与备选名（天、人、地、总、外格），
  与书印格数比对；五行按格数尾数比对；八字五行个数与书比对。只允许 EXPECTED_MISPRINTS 里的差异。
- B094-p030-p040-ganzhi.json：天干地支五行、60 甲子、年/月/时干公式、旺相休囚死按规则重算比对。
八字本身的回验见同目录 bazi_check.cjs（需 apps/huangli 的 lunar-javascript）。
"""
import json, pathlib, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
D = ROOT / 'docs/sources/data'
GAN = '甲乙丙丁戊己庚辛壬癸'
ZHI = '子丑寅卯辰巳午未申酉戌亥'
WX = set('金木水火土')
GAN_WX = dict(zip(GAN, '木木火火土土金金水水'))
ZHI_WX = dict(zip(ZHI, '水土木木土火火土金金土水'))
# 书中印误：(例号, 名, 格) → 书印值
EXPECTED_MISPRINTS = {(2, '田阳', 'ren'): 23, (2, '田阳', 'zong'): 23, (6, '王历岳', 'di'): 15}


def tail_wx(n):
    return '木木火火土土金金水水'[(n - 1) % 10]


def wuge(sur, giv):
    """书中算法（例题归纳）：单姓天格＋1；双姓（父母姓连用）按复姓不加 1；单名地格＋1；三字名地格取后两字；总格不含假数。"""
    s, g = sur, giv
    tian = s[0] + 1 if len(s) == 1 else s[0] + s[1]
    ren = s[-1] + g[0]
    di = g[0] + 1 if len(g) == 1 else sum(g[-2:])
    zong = sum(s) + sum(g)
    wai = zong - ren + (1 if len(s) == 1 else 0) + (1 if len(g) == 1 else 0)  # 本段例题未列外格，按通行式附算
    return {'tian': tian, 'ren': ren, 'di': di, 'zong': zong, 'wai': wai}


def check_shili():
    d = json.loads((D / 'B094-shili.json').read_text(encoding='utf-8'))
    ex = d['examples']
    assert [e['no'] for e in ex] == list(range(1, 17)), '实例须 1–16 齐全'
    assert d['stroke_basis'] and d['source']['台账'] == 'B094'
    seen = {}
    for e in ex:
        assert len(e['bazi']) == 4 and all(p[0] in GAN and p[1] in ZHI for p in e['bazi']), e['no']
        cnt = {k: 0 for k in WX}
        for p in e['bazi']:
            cnt[GAN_WX[p[0]]] += 1
            cnt[ZHI_WX[p[1]]] += 1
        assert cnt == e['wx_count'], (e['no'], '五行个数', cnt, e['wx_count'])
        for c in e['candidates']:
            chars = c['surname'] + c['given']
            assert ''.join(x for x, _ in chars) == c['name'], c['name']
            assert all(isinstance(n, int) and n > 0 for _, n in chars), c['name']
            calc = wuge([n for _, n in c['surname']], [n for _, n in c['given']])
            for k, v in c['book'].items():
                if v is None:
                    continue
                key = (e['no'], c['name'], k)
                if v != calc[k]:
                    assert EXPECTED_MISPRINTS.get(key) == v, (key, '书', v, '算', calc[k])
                    seen[key] = calc[k]
                    continue
                assert c['book_wx'].get(k, tail_wx(v)) == tail_wx(v), (key, '五行', c['book_wx'].get(k))
            if (e['no'], c['name'], 'zong') in EXPECTED_MISPRINTS:  # 田阳：书标总格「水」与 23 尾数火不合，单独记
                assert c['book_wx']['zong'] == '水'
        # 备选名与家长选中名：按所在笔画组算格数
        nsur = max(len(c['surname']) for c in e['candidates'] if e['chosen'].startswith(''.join(x for x, _ in c['surname'])))
        for a in e['alternates']:
            assert all(len(n.split('（')[0]) == len(a['pattern']) for n in a['names']), a
        cp = e['chosen_pattern']
        e['_chosen_wuge'] = wuge(cp[:nsur], cp[nsur:])
    assert set(seen) == set(EXPECTED_MISPRINTS), ('印误清单与实算不符', seen)
    return ex, seen


def check_ganzhi():
    g = json.loads((D / 'B094-p030-p040-ganzhi.json').read_text(encoding='utf-8'))
    assert [x['gan'] for x in g['tiangan']] == list(GAN)
    assert all(GAN_WX[x['gan']] == x['wuxing'] and x['yinyang'] == '阳阴'[i % 2] for i, x in enumerate(g['tiangan']))
    assert [x['zhi'] for x in g['dizhi']] == list(ZHI) and all(ZHI_WX[x['zhi']] == x['wuxing'] for x in g['dizhi'])
    jz = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
    assert [p for n in g['nayin'] for p in n['pair']] == jz, '纳音 30 对须按 60 甲子顺序'
    assert len({n['nayin'] for n in g['nayin']}) == 30
    assert all(n['nayin'][-1] in WX for n in g['nayin'])
    for e in g['jiazi_printed_errata']:
        assert e['correct'][-2:] in jz, e
    # 年干支公式
    y = g['year_formula']['example']
    seq = (y['year'] - 3) % 60 or 60
    assert seq == y['seq'] and jz[seq - 1] == y['ganzhi']
    assert jz[(1984 - 3) % 60 - 1] == '甲子' and jz[((2043 - 3) % 60 or 60) - 1] == '癸亥'
    # 月干：口诀 vs 公式，逐年 1900–2100
    for yr in range(1900, 2101):
        ystem = GAN[(yr - 4) % 10]
        grp = next(k for k in g['month_first_stem'] if ystem in k)
        n = ((yr % 5) - 2) * 2 - 1
        n = n + 10 if n < 0 else n
        assert GAN[n - 1] == g['month_first_stem'][grp], (yr, '月干公式与口诀不合')
    assert g['month_formula']['example']['stem'] == '庚'
    # 月干：五虎遁序列 = 年干 → 正月干 递推（甲己年 丙寅…丁丑）
    for grp, s in g['month_first_stem'].items():
        assert GAN.index(s) == (GAN.index(grp[0]) % 5 * 2 + 2) % 10
    for grp, s in g['hour_first_stem'].items():
        assert GAN.index(s) == (GAN.index(grp[0]) % 5 * 2) % 10
    assert [m['zhi'] for m in g['month_jieqi']] == list('寅卯辰巳午未申酉戌亥子丑')
    assert all(a['to'] == b['from'] for a, b in zip(g['month_jieqi'], g['month_jieqi'][1:] + g['month_jieqi'][:1]))
    # 旺相休囚死：按规则重算，表 2 印本须与规则一致（缺休行），表 1 只「相」行错位
    season_wx = {'春': '木', '夏': '火', '秋': '金', '冬': '水', '四季末': '土'}
    sheng = {a[0]: a[2] for a in g['sheng']}
    ke = {a[0]: a[2] for a in g['ke']}
    rule = {}
    for s, w in season_wx.items():
        rule[s] = {'旺': w, '相': sheng[w], '休': next(k for k, v in sheng.items() if v == w),
                   '囚': next(k for k, v in ke.items() if v == w), '死': ke[w]}
    for s, row in g['wangxiang_table2_printed'].items():
        assert all(rule[s][k] == v for k, v in row.items()), (s, row)
        assert '休' not in row
    bad = []
    for w, row in g['wangxiang_table1_printed'].items():
        for st, s in row.items():
            if s != '（空）' and rule.get(s, {}).get(st) != w:
                bad.append((w, st, s))
    assert {st for _, st, _ in bad} == {'相'}, bad
    return rule


if __name__ == '__main__':
    ex, seen = check_shili()
    rule = check_ganzhi()
    for e in ex:
        w = e['_chosen_wuge']
        print(f"例{e['no']:>2} {e['chosen']}：天{w['tian']} 人{w['ren']} 地{w['di']} 总{w['zong']}（外{w['wai']}）"
              f" 人格{tail_wx(w['ren'])} 总格{tail_wx(w['zong'])}")
    print('印误（书印→按书算法）：', {f'{k[1]}{k[2]}': f'{EXPECTED_MISPRINTS[k]}→{v}' for k, v in seen.items()})
    print('旺相休囚死（规则）：', {s: r['相'] + '相/' + r['休'] + '休' for s, r in rule.items()})
    print('OK：16 例 × 候选全部回验；干支表、公式、旺衰表自检通过')
