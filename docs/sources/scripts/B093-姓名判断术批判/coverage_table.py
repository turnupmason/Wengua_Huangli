"""B093 逐页覆盖表：从 docs/knowledge/qiming/B093/0N-*.md 的「## 覆盖清单」汇出每 PDF 页一行的 Markdown 表，
写进 docs/sources/books/B093.md 的 <!-- coverage:start --> 与 <!-- coverage:end --> 之间（没有标记就只打印）。

用法：python -X utf8 -I coverage_table.py [仓库根]
自检：p001–p272 每页恰好一行，不缺不重。
"""
import pathlib, re, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
SEG = ROOT / 'docs/knowledge/qiming/B093'
BOOK = ROOT / 'docs/sources/books/B093.md'
N = 272
LINE = re.compile(r'^- p(\d{3})｜(.*)$')


def rows():
    out = {}
    for f in sorted(SEG.glob('[0-9][0-9]-p*.md')):
        sec = False
        for ln in f.read_text(encoding='utf-8').splitlines():
            if ln.startswith('## '):
                sec = '覆盖' in ln
            elif sec and (m := LINE.match(ln)):
                p = int(m.group(1))
                assert p not in out, f'p{p:03d} 重复（{f.name}）'
                parts = m.group(2).split('｜')
                book = parts[0].replace('书页', '').strip() if parts else ''
                text = '｜'.join(parts[1:]).replace('|', '／')
                out[p] = (book, text, f.name)
    miss = sorted(set(range(1, N + 1)) - set(out))
    assert not miss and max(out) == N, f'缺页 {miss[:20]}'
    return out


def table(out):
    head = '| PDF 页 | 书页 | 章节与内容 | 分段稿 |\n|---|---|---|---|\n'
    return head + ''.join(f'| p{p:03d} | {b} | {t} | [{f[:2]}](../../knowledge/qiming/B093/{f}) |\n'
                          for p, (b, t, f) in sorted(out.items()))


if __name__ == '__main__':
    t = table(rows())
    s, e = '<!-- coverage:start -->', '<!-- coverage:end -->'
    if BOOK.exists() and s in (doc := BOOK.read_text(encoding='utf-8')):
        a, rest = doc.split(s, 1)
        BOOK.write_text(a + s + '\n' + t + e + rest.split(e, 1)[1], encoding='utf-8')
        print(f'B093 逐页覆盖表 {N} 行 → {BOOK}')
    else:
        print(t)
