"""B095 S6 疑点核定表自检：books/B095/yidian.md 每条都有五种结论之一、无空白结论、无从核定的都写了依据。

用法（仓库根）：python3 -X utf8 -P -E docs/sources/scripts/B095-易经与起名/yidian_check.py
主结论＝结论栏里最先出现的那一类（一条含几小点的按先写的那类计，与 yidian.md 末节统计口径同）。
AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
"""
import collections, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[4]
md = (ROOT / 'docs/sources/books/B095/yidian.md').read_text(encoding='utf-8')
KINDS = ['据他书', '据本书', '两说并存', '无从核定', '非误']
rows = [[c.strip() for c in l.split('|')[1:-1]] for l in md.splitlines() if re.match(r'^\| [YN]\d', l)]
cnt, bad = collections.Counter(), []
for no, page, q, concl, basis in rows:
    hit = sorted((concl.find(k), k) for k in KINDS if k in concl)
    if not hit:
        bad.append(f'{no} 结论栏无五种结论之一：{concl}')
        continue
    cnt[hit[0][1]] += 1
    if re.search(r'照录待|待人工|待核', concl):
        bad.append(f'{no} 结论留空白：{concl}')
    if '无从核定' in concl and basis in ('', '—') and '看' not in concl and '书' not in concl:
        bad.append(f'{no} 无从核定未写看过哪些书')
seg = collections.Counter(r[0][:3] for r in rows if r[0].startswith('Y'))
print('条数', len(rows), '分段稿', dict(sorted(seg.items())), '新发现', sum(r[0].startswith('N') for r in rows))
print('主结论', {k: cnt[k] for k in KINDS})
for b in bad:
    print('不合', b)
assert len(rows) == 112 and not bad
print('B095 疑点核定表自检通过')
