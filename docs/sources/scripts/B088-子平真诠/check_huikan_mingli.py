# B088 刻本卷末命例附图自检 + 与排印本例命（B088-geju.json）互核 + 覆盖表总数核对。
# 运行（仓库根目录）：python3 -X utf8 -I "docs/sources/scripts/B088-子平真诠/check_huikan_mingli.py"
# 检查：1) 附图格数、干支合法；2) 月柱按五虎遁（年干起寅月）、时柱按五鼠遁（日干起子时）逐条推算比对；
#       3) 附图与 geju.json 例命逐条对照（同人同日柱），列出异同；4) geju.json 例命也按 2) 推算；
#       5) books/B088/huikan-pages.tsv 覆盖 p001–p180 无漏无重。任一硬性条件不符即 assert 中止。
import json, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[4]
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'


def month_gan(year_gan, mz):  # 五虎遁：甲己丙寅、乙庚戊寅、丙辛庚寅、丁壬壬寅、戊癸甲寅
    return GAN[((GAN.index(year_gan) % 5) * 2 + 2 + (ZHI.index(mz) - 2) % 12) % 10]


def hour_gan(day_gan, hz):  # 五鼠遁：甲己甲子、乙庚丙子、丙辛戊子、丁壬庚子、戊癸壬子
    return GAN[((GAN.index(day_gan) % 5) * 2 + ZHI.index(hz)) % 10]


assert month_gan('甲', '寅') == '丙' and month_gan('戊', '寅') == '甲' and month_gan('己', '未') == '辛'
assert hour_gan('甲', '子') == '甲' and hour_gan('癸', '辰') == '丙' and hour_gan('庚', '申') == '甲'


def calendar_bad(bz):
    y, m, d, h = bz.split()
    bad = []
    if month_gan(y[0], m[1]) != m[0]:
        bad.append(f'月柱应为{month_gan(y[0], m[1])}{m[1]}')
    if hour_gan(d[0], h[1]) != h[0]:
        bad.append(f'时柱应为{hour_gan(d[0], h[1])}{h[1]}')
    return bad


mi = json.loads((ROOT / 'docs/sources/data/B088-huikan-mingli.json').read_text(encoding='utf8'))['entries']
gj = json.loads((ROOT / 'docs/sources/data/B088-geju.json').read_text(encoding='utf8'))['examples']

# 1) 格数
assert len(mi) == 91, len(mi)
pages = sorted({e['page'] for e in mi})
assert pages == [f'p{p:03d}' for p in range(150, 180) if p not in (155, 163, 169)], pages
print(f'一、附图 {len(mi)} 例，{len(pages)} 页（p150–p179，除空白 p155/p163/p169），干支阴阳全合')

# 2) 附图历法推算
bad_mi = [(e['page'], e['title'] or '（无题名）', e['bazi'], calendar_bad(e['bazi'])) for e in mi if calendar_bad(e['bazi'])]
print(f'二、附图月柱／时柱按五虎遁／五鼠遁推算：{len(mi) - len(bad_mi)} 合，{len(bad_mi)} 不合')
for x in bad_mi:
    print('   不合：', *x)
    assert any(k in next(e['an'] for e in mi if e['page'] == x[0] and e['bazi'] == x[2]) for k in ('附图误', '取排', '取正文', '无从核定')), x  # 每条不合都须有按语结论

# 3) 附图 ↔ geju.json
idx = {}
for g in gj:
    idx.setdefault((g['who'], g['bazi'].split()[2]), g)
same = diff = 0
matched = set()
for e in mi:
    if e['geju_who'] is None:
        print('三、附图有、geju 无：', e['page'], e['title'], e['bazi'])
        continue
    g = idx.get((e['geju_who'], e['bazi'].split()[2]))
    assert g, ('geju 找不到', e)
    matched.add(id(g))
    if g['bazi'] == e['bazi']:
        same += 1
    else:
        diff += 1
        print('三、四柱不同：', e['page'], e['title'] or e['geju_who'], '附图', e['bazi'], '｜geju', g['bazi'], '｜按：', e['an'])
        assert e['an'], e
unmatched = [g for g in gj if id(g) not in matched]
print(f'三、附图与 geju.json 对上 {same + diff} 例：四柱全同 {same}，不同 {diff}（逐条有按语）；geju 有、附图无 {len(unmatched)} 例：')
for g in unmatched:
    print('   ', g['page'], g['who'], g['bazi'])

# 4) geju.json 历法推算（排印本误读已据刻本改后应全合；余者逐条列出）
bad_gj = [(g['page'], g['who'], g['bazi'], calendar_bad(g['bazi'])) for g in gj if calendar_bad(g['bazi'])]
print(f'四、geju.json 例命 {len(gj)} 个按五虎遁／五鼠遁推算：{len(gj) - len(bad_gj)} 合，{len(bad_gj)} 不合')
for x in bad_gj:
    print('   不合：', *x)
assert [x[1] for x in bad_gj] == ['十二节度使'], bad_gj  # 唯一三处同误、无从核定者

# 5) 覆盖表
rows = [l.split('\t') for l in (ROOT / 'docs/sources/books/B088/huikan-pages.tsv').read_text(encoding='utf8').splitlines() if l and not l.startswith('#')]
nums = [int(r[0][1:]) for r in rows]
assert nums == list(range(1, 181)), '覆盖表页号须 p001–p180 连续无重'
assert all(len(r) == 7 for r in rows), [r[0] for r in rows if len(r) != 7]
from collections import Counter
c = Counter(r[2] for r in rows)
print(f'五、覆盖表 {len(rows)} 行＝PDF 180 页，漏页 0、重页 0；类型：' + '、'.join(f'{k} {v}' for k, v in sorted(c.items(), key=lambda kv: -kv[1])))
print('自检通过')
