"""B096《起名指南》逐页覆盖表：从 4 个分段稿的「## 覆盖清单」汇出 159 行 Markdown 表（PDF 页、书页、内容摘要、分段稿）。

用法：python -X utf8 -I coverage_table.py [仓库根] > 表.md
自检：p001–p159 每页恰好一行；清单里写了「书页 N」的，须与换算一致——
  p008–p088：书页＝PDF−7；书页 82 缺扫；p089–p157：书页＝PDF−6；p001–p007 为书名页、提要、序、目录；p158–p159 为数字图书馆附页。
"""
import pathlib, re, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
K = ROOT / 'docs/knowledge/qiming/B096'
ITEM = re.compile(r'^-\s*p(\d{3})｜(.*)$')


def shuye(p):
    if 8 <= p <= 88:
        return p - 7
    if 89 <= p <= 157:
        return p - 6
    return None


rows = {}
for f in sorted(K.glob('[0-9][0-9]-p*.md')):
    sec = False
    for ln in f.read_text(encoding='utf-8').splitlines():
        if ln.startswith('## '):
            sec = '覆盖' in ln
            continue
        m = sec and ITEM.match(ln)
        if not m:
            continue
        p, parts = int(m.group(1)), m.group(2).split('｜')
        assert p not in rows, f'p{p:03d} 重复'
        n = shuye(p)
        got = re.match(r'书页\s*(\d+)', parts[0])
        if got:
            assert n == int(got.group(1)), f'p{p:03d}: 清单写书页 {got.group(1)}，换算为 {n}'
            parts = parts[1:]
        label = str(n) if n else parts.pop(0) if p <= 7 else '无'
        if p == 89:
            label += '（82 缺扫）'
        desc = '；'.join(x.strip() for x in parts).replace('|', '／')
        rows[p] = (label, desc, f.name)

assert sorted(rows) == list(range(1, 160)), f'缺页 {sorted(set(range(1, 160)) - set(rows))}'
print('| PDF 页 | 书页 | 内容摘要 | 分段稿 |')
print('|---|---|---|---|')
for p in range(1, 160):
    label, desc, fn = rows[p]
    print(f'| p{p:03d} | {label} | {desc} | [{fn[:2]}](../../knowledge/qiming/B096/{fn}) |')
print(f'\n共 {len(rows)} 行，p001–p159 无缺；书页换算与清单所记一致。', file=sys.stderr)
