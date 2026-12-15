"""B092 逐页覆盖表：从六份分段稿的「## 覆盖清单」汇出 228 行 Markdown 表（贴进 docs/sources/books/B092.md「逐页覆盖表」一节）。

用法：python3 -X utf8 -P -E coverage_table.py [仓库根] > 表.md（Windows 可用 python -X utf8 -I）
- 书页按全书换算统一算出：p001–p006 书名页、前言、目录（无正文页码）；p007–p184 书页＝PDF−6；扫描缺书页 179；
  p185–p223 书页＝PDF−5；扫描缺书页 219；p224＝书页 220（正文末页）；p225–p228 数字图书馆附页。
  分段稿清单行写了「书页 N」的，断言与换算一致。缺页 179、219 各插一行说明。
- 内容栏取分段稿该页清单行（去掉页码栏，过长截短，全文见分段稿）。
AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-07。
"""
import re, sys, pathlib

sys.stdout.reconfigure(encoding='utf-8')
ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
DIR = ROOT / 'docs/knowledge/qiming/B092'
N = 228
LINE = re.compile(r'^-\s*p(\d{3})｜(.*)$')
BOOKPAGE = re.compile(r'^书页?\s*(\d+)$')  # 01 稿写「书 1」，其余写「书页 35」
MAX = 110


def shuye(p):
    if p <= 6:
        return None
    if p <= 184:
        return p - 6
    if p <= 223:
        return p - 5
    if p == 224:
        return 220
    return None


rows = {}
for f in sorted(DIR.glob('0*.md')):
    a, b = map(int, re.findall(r'p(\d{3})', f.name))
    sec = False
    for ln in f.read_text(encoding='utf-8').splitlines():
        if ln.startswith('## '):
            sec = '覆盖' in ln
            continue
        m = LINE.match(ln) if sec else None
        if not m:
            continue
        p = int(m.group(1))
        assert a <= p <= b, f'{f.name}: p{p:03d} 越出本段'
        assert p not in rows, f'重页 p{p:03d}'
        parts = [x.strip() for x in m.group(2).split('｜')]
        for x in parts:
            if (bm := BOOKPAGE.match(x)):
                assert int(bm.group(1)) == shuye(p), f'p{p:03d} 清单写书页 {bm.group(1)}，换算为 {shuye(p)}'
        text = '｜'.join(x for x in parts if not BOOKPAGE.match(x) and x != '—').replace('|', '／')
        rows[p] = (text if len(text) <= MAX else text[:MAX] + '…', f.name)
assert sorted(rows) == list(range(1, N + 1)), f'缺页 {sorted(set(range(1, N + 1)) - set(rows))}'

print('| PDF 页 | 书页 | 内容（摘自分段稿清单，过长截短） | 分段稿 |')
print('|---|---|---|---|')
for p in range(1, N + 1):
    text, fn = rows[p]
    sy = shuye(p)
    sy = sy if sy else ('附页' if p > 224 else '—')
    print(f'| p{p:03d} | {sy} | {text} | [{fn[:2]}](../../knowledge/qiming/B092/{fn}) |')
    if p in (184, 223):
        miss = 179 if p == 184 else 219
        print(f'| （无） | {miss} | **原书缺页，需补扫**：扫描本缺此书页，内容无法补录（见 books/B092/yiwu.md Y00{2 if miss == 179 else 3}） | — |')
