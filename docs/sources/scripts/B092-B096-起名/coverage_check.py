"""第八批（起名，B092–B096）覆盖自检：分段知识稿「## 覆盖清单」的 PDF 页号是否一页不漏、不越界。

用法：python -X utf8 -I coverage_check.py [仓库根]
清单行形如 `- p012｜…` 或 `- p012–p015｜…`（规则同 第七批-覆盖自检.py）。
"""
import pathlib, re, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
K = ROOT / 'docs/knowledge/qiming'
PAGES = {'B092': 228, 'B093': 272, 'B094': 223, 'B095': 332, 'B096': 159}
ITEM = re.compile(r'^\s*-\s*`?p(\d{1,3})(?:\s*[–—~-]\s*p?(\d{1,3}))?')


def covered(files):
    got = set()
    for f in files:
        sec = False
        for ln in f.read_text(encoding='utf-8').splitlines():
            if ln.startswith('## '):
                sec = '覆盖' in ln
            elif sec and (m := ITEM.match(ln)):
                a, b = int(m.group(1)), int(m.group(2) or m.group(1))
                assert a <= b, f'{f.name}: 区间倒置 {ln[:40]}'
                got.update(range(a, b + 1))
    return got


bad = 0
for book, n in PAGES.items():
    files = sorted((K / book).glob('[0-9][0-9]-p*.md'))
    got = covered(files)
    miss = sorted(set(range(1, n + 1)) - got)
    extra = sorted(x for x in got if x > n)
    ok = bool(files) and not miss and not extra
    bad += not ok
    print(f'{book}: {len(files)} 个分段稿，覆盖 {len(got & set(range(1, n + 1)))}/{n}'
          + ('' if ok else f'；缺 {miss[:30]}{"…" if len(miss) > 30 else ""}；越界 {extra[:10]}'))
sys.exit(1 if bad else 0)
