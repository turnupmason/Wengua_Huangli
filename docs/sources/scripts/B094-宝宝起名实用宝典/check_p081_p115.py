"""B094 PDF p081–p115 机读表自检：英文字母表完整、名字密码回验书中例题 Rose→3、星座名单 12 宫齐全；
诗词取名条目字段完整、名字用字都出现在短引里（书中改字者除外）；名人五格按单姓双名算法回验。

用法：python -X utf8 -I check_p081_p115.py [仓库根]
"""
import json, pathlib, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
D = ROOT / 'docs/sources/data'
en = json.loads((D / 'B094-english.json').read_text(encoding='utf-8'))
mr = json.loads((D / 'B094-p081-p115-shici-mingren.json').read_text(encoding='utf-8'))
WX5 = set('金木水火土')

for obj in (en, mr):
    for k in ('source', 'pages', 'stroke_basis', 'note'):
        assert obj.get(k), k

# 字母表：26 字母各一次，数字 1–9，五行字只含金木水火土
letters = en['letters']
assert [x['letter'] for x in letters] == [chr(65 + i) for i in range(26)]
table = {c: int(d) for d, cs in en['letter_table'].items() for c in cs}
assert sorted(table) == [chr(65 + i) for i in range(26)] and set(table.values()) == set(range(1, 10))
for x in letters:
    assert table[x['letter']] == x['number'], x
    assert {c for c in x['wuxing'] if c in WX5}, x
    assert set(x['wuxing']) & WX5 and all(c in WX5 or c in '中带介于与之间' for c in x['wuxing']), x
assert sorted(map(int, en['number_meanings'])) == list(range(1, 11))


def code(name):
    n = sum(table[c] for c in name.upper() if c.isalpha())
    while n >= 10 and n not in (10, 11):
        n = sum(int(d) for d in str(n))
    return n


ex = en['worked_example']
assert [table[c] for c in ex['name'].upper()] == ex['digits'] and sum(ex['digits']) == ex['sum']
assert code(ex['name']) == ex['result'] == 3

zod = {(z['zodiac'], z['gender']) for z in en['zodiac_lists']}
assert len({z for z, _ in zod}) == 12 and len(zod) == 24, zod
listed = {n for z in en['zodiac_lists'] for n in z['names']}
assert listed == {n['name'] for n in en['names']}
for n in en['names']:
    assert n['gender'] in ('男', '女', '女/男'), n
    assert n['name_number'] == code(n['name']) and 1 <= n['name_number'] <= 11, n
    assert n['name'].isalpha() and n['keywords'], n
assert all(x['from'] and x['to'] and x['page'].startswith('p08') for x in en['nicknames'])

# 诗词佳句取名：名字每个字都在短引里（书中改字的「桂花」、三字「余内省」的「余」除外）
EXEMPT = {('桂花', '花'), ('余内省', '余')}
for s in mr['shici_names']:
    assert s['name'] and s['source'] and s['phrase'] and s['page'] in {f'p08{i}' for i in range(1, 6)}, s
    for ch in s['name']:
        assert ch in s['phrase'] or (s['name'], ch) in EXEMPT, (s['name'], ch)

# 名人五格（单姓双名）
for e in mr['wuge_examples']:
    s = e['surname'][0][1]
    a, c = (x[1] for x in e['given'])
    calc = {'tian': s + 1, 'ren': s + a, 'di': a + c, 'zong': s + a + c}
    assert calc == e['book'], (e['name'], calc)
    WX = '水木木火火土土金金水'
    for g, w in e['text_wuxing'].items():
        assert WX[calc[g] % 10] == w, (e['name'], g)
print(f"B094 p081–p115 自检通过：字母 26、英文名 {len(en['names'])}、昵称 {len(en['nicknames'])}、"
      f"诗词取名 {len(mr['shici_names'])}、五格例题 {len(mr['wuge_examples'])}")
