"""B092 PDF p121–p160 名作人物五格例题自检：按单姓五格算法重算天、人、地、总格，并核对尾数五行标注。

用法：python -X utf8 -I check_p121_p160_wuge.py [仓库根]
"""
import json, pathlib, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
data = json.loads((ROOT / 'docs/sources/data/B092-p121-p160-mingzhu-wuge.json').read_text(encoding='utf-8'))
WX = {1: '木', 2: '木', 3: '火', 4: '火', 5: '土', 6: '土', 7: '金', 8: '金', 9: '水', 0: '水'}

for k in ('source', 'pages', 'stroke_basis', 'note'):
    assert data.get(k), k
for ex in data['examples']:
    sur, giv = [s for _, s in ex['surname']], [s for _, s in ex['given']]
    assert len(sur) == 1 and 1 <= len(giv) <= 2, ex['name']
    assert all(isinstance(s, int) and s > 0 for s in sur + giv), ex['name']
    calc = {
        'tian': sur[0] + 1,
        'ren': sur[0] + giv[0],
        'di': giv[0] + giv[1] if len(giv) == 2 else giv[0] + 1,
        'zong': sum(sur) + sum(giv),
    }
    assert calc == ex['book'], (ex['name'], calc, ex['book'])
    for g, w in ex['wuxing_label'].items():
        assert w in '金木水火土' and WX[calc[g] % 10] == w, (ex['name'], g, w)
print(f"B092 p121–p160 五格例题 {len(data['examples'])} 个全部回验通过")
