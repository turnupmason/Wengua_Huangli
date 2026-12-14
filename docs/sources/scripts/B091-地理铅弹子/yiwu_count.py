"""B091 疑误核定表（books/B091/yiwu.md）计数自检：每条 Y 编号连续不缺、每条都有结论、按主结论（首个粗体结论）分类计数。

用法：python3 -X utf8 -P -E yiwu_count.py [仓库根]
AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
"""
import re, sys, pathlib, collections

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
t = (ROOT / 'docs/sources/books/B091/yiwu.md').read_text(encoding='utf-8')
rows = [l for l in t.splitlines() if re.match(r'^\| Y\d+ \|', l)]
ids = [int(re.match(r'^\| Y(\d+)', l).group(1)) for l in rows]
assert ids == list(range(1, len(ids) + 1)), '编号不连续'
KINDS = [('原书缺', '原书缺'), ('非原书内容', '非原书内容'), ('整理稿误判', '整理稿误判'), ('原书注位误', '原书误'), ('原书图文错位', '原书误'), ('原书误', '原书误'), ('原书脱', '原书误'),
         ('两说并存', '两说并存'), ('无从核定', '无从核定'), ('不误', '不误'), ('不影响判定', '不误'), ('不是两说', '整理稿误判'), ('已核定', '不误'),
         ('据本页注字', '原书误'), ('据通行', '原书误'), ('见 Y', '互见')]
c = collections.Counter()
bad = []
for l in rows:
    last = l.rstrip('|').split('|')[-1]
    for k, v in KINDS:
        if k in last:
            c[v] += 1
            break
    else:
        bad.append(l[:40])
    if re.search(r'照录待核|待人工|待复核', last):
        bad.append('空白结论：' + l[:40])
assert not bad, bad
print(f'共 {len(rows)} 条（Y01–Y{ids[-1]:02d}），每条都有结论：' + '；'.join(f'{k} {v}' for k, v in c.most_common()))
