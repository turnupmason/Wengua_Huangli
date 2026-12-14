# B084 逐日表 tsv → json（S4：数据文件名合 Bxxx-*.json；tsv 原样保留）。
# 每行加 PDF 页与左右半页（据 B084-jiri.json months[].first/last 定位），列名与 tsv 表头一致。
# 用法：python -X utf8 -P -E rili_to_json.py
import json, os, csv
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
D = os.path.join(REPO, 'docs', 'sources', 'data')
J = json.load(open(os.path.join(D, 'B084-jiri.json'), encoding='utf-8'))
rows = list(csv.reader(open(os.path.join(D, 'B084-rili.tsv'), encoding='utf-8'), delimiter='\t'))
head, body = rows[0], rows[1:]
assert head[0] == '公历' and all(len(r) == len(head) for r in body), 'tsv 列数不齐'
months = sorted(J['months'], key=lambda m: m['first'])
out, mi = [], 0
for r in body:
    while months[mi]['last'] < r[0]: mi += 1
    m = months[mi]
    assert m['first'] <= r[0] <= m['last'], r[0]
    out.append(r + [m['pdf_page'], m['side']])
dates = [r[0] for r in out]
assert dates == sorted(dates) and len(set(dates)) == len(dates)
data = {
    'meta': {'source': 'B084 张清邦编著《择吉通书 1984—2043》，中国统计出版社 1993', 'status': 'AI 录入整理；创始人 2026-12-06 授权默认审定',
             'from': 'docs/sources/data/B084-rili.tsv（逐格还原书印；2026-12-06 build.py 生成）由 rili_to_json.py 转出，内容逐格相同',
             'note': '每格是书上印的字（天星栏「咀」「翌」已按本书用字还原为觜、翼）；末列「书印异于推算」列出书印与推算不同的格（列名:书印）。书页＝PDF 页−12。自检见 scripts/B084-择吉通书/selfcheck.cjs。',
             'rows': len(out), 'first': dates[0], 'last': dates[-1]},
    'columns': head + ['PDF页', '半页'],
    'rows': out,
}
p = os.path.join(D, 'B084-rili.json')
with open(p, 'w', encoding='utf-8') as f:
    f.write(json.dumps({k: v for k, v in data.items() if k != 'rows'}, ensure_ascii=False, indent=1)[:-2])
    f.write(',\n "rows": [\n' + ',\n'.join('  ' + json.dumps(r, ensure_ascii=False) for r in out) + '\n ]\n}\n')
assert json.load(open(p, encoding='utf-8'))['rows'] == out
print('wrote', p, len(out), 'rows', dates[0], dates[-1])
