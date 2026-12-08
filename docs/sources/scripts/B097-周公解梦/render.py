"""
B097《周公解梦》：由 docs/sources/data/B097-zhougong.json 生成
  docs/dianji/B097-表.md（全书逐条，按门类；典籍频道「全部表格」）
并在终端印出逐门类盘点表（门类、条数、吉凶、起止原句），抄进 docs/sources/books/B097.md。
  python -X utf8 -I docs/sources/scripts/B097-周公解梦/render.py
"""
import json
from collections import Counter
from pathlib import Path

root = Path(__file__).resolve().parents[3]
d = json.loads((root / 'sources/data/B097-zhougong.json').read_text(encoding='utf-8'))
es = d['entries']
order = [m['name'] for m in d['men']]
out = ['# 《周公解梦》全书逐条', '',
       f'全书 {len(es)} 条，分 {len(order)} 门，按原书次序排列。每条七个字：前半是梦见的景象，后半是断语。「吉凶」一栏按断语的字面归类：说好事的记「吉」，说坏事的记「凶」，好坏各半或只说有某事的记「平」。', '']
rows = ['| 门类 | 条数 | 吉 | 凶 | 平 | 起句（段号） | 止句（段号） |', '|---|---|---|---|---|---|---|']
for i, m in enumerate(order, 1):
    g = [e for e in es if e['men'] == m]
    c = Counter(e['jx'] for e in g)
    rows.append(f"| {m} | {len(g)} | {c['吉']} | {c['凶']} | {c['平']} | {g[0]['ju']}（¶{g[0]['line']}） | {g[-1]['ju']}（¶{g[-1]['line']}） |")
    out += [f'## {i}. {m}（{len(g)} 条）', '', '| 原句 | 吉凶 |', '|---|---|']
    out += [f"| {e['ju']} | {e['jx']} |" for e in g]
    out.append('')
(root / 'dianji/B097-表.md').write_text('\n'.join(out), encoding='utf-8')
c = Counter(e['jx'] for e in es)
print('\n'.join(rows))
print(f"| 合计 | {len(es)} | {c['吉']} | {c['凶']} | {c['平']} | | |")
