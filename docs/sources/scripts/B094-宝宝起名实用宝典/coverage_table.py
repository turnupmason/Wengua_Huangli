"""B094 逐页覆盖表：从 docs/knowledge/qiming/B094/NN-p*.md 的「## 覆盖清单」汇出每 PDF 页一行的 Markdown 表。

用法：python -X utf8 -I coverage_table.py [仓库根] [--write]
  不带 --write：打印表格。
  带 --write：把表格写进 docs/sources/books/B094.md 中 <!-- coverage:start --> 与 <!-- coverage:end --> 之间。
自检：p001–p223 每页恰好一行，不缺不重。
"""
import pathlib, re, sys

args = [a for a in sys.argv[1:] if a != '--write']
ROOT = pathlib.Path(args[0]) if args else pathlib.Path(__file__).resolve().parents[4]
BOOK, NPAGE = 'B094', 223
SEG = ROOT / 'docs/knowledge/qiming' / BOOK
MD = ROOT / 'docs/sources/books' / f'{BOOK}.md'
ITEM = re.compile(r'^\s*-\s*p(\d{3})｜(.*)$')
BOOKPAGE = re.compile(r'^（?(书页|书名页|前言|目录|非原书)')

rows = {}
for f in sorted(SEG.glob('[0-9][0-9]-p*.md')):
    sec = False
    for ln in f.read_text(encoding='utf-8').splitlines():
        if ln.startswith('## '):
            sec = '覆盖' in ln
            continue
        m = sec and ITEM.match(ln)
        if not m:
            continue
        n, parts = int(m.group(1)), m.group(2).split('｜')
        bp = parts.pop(0).strip('（）') if BOOKPAGE.match(parts[0]) else '—'
        assert n not in rows, f'p{n:03d} 重复：{f.name}'
        text = '；'.join(p.strip() for p in parts).replace('|', '/')
        rows[n] = f'| p{n:03d} | {bp} | {text} | [{f.stem}](../../knowledge/qiming/{BOOK}/{f.name}) |'

miss = sorted(set(range(1, NPAGE + 1)) - set(rows))
assert not miss and max(rows) == NPAGE, f'缺页 {miss}'
table = '\n'.join(['| PDF 页 | 书页 | 内容摘要（取自分段稿覆盖清单） | 分段稿 |', '|---|---|---|---|']
                  + [rows[n] for n in sorted(rows)])

if '--write' in sys.argv:
    s = MD.read_text(encoding='utf-8')
    a, b = '<!-- coverage:start -->', '<!-- coverage:end -->'
    assert a in s and b in s, f'{MD.name} 缺少标记'
    s = s[:s.index(a) + len(a)] + '\n' + table + '\n' + s[s.index(b):]
    MD.write_text(s, encoding='utf-8')
    print(f'已写入 {MD.name}：{len(rows)} 行')
else:
    print(table)
print(f'OK：{BOOK} p001–p{NPAGE:03d} 共 {len(rows)} 页，各一行', file=sys.stderr)
