"""《地理五诀》（待定书号）S2 逐页覆盖表：从两份逐页录文生成 127 行（PDF 页、卷、叶、半叶、内容、状态），断言不缺页、不重页。
AI 录入整理；创始人 2026-12-06 授权默认审定。
用法（仓库根目录）：python3 -X utf8 -P -E docs/sources/scripts/待定-地理五诀/coverage.py > 草稿区/coverage.md
页↔叶：每叶两 PDF 页，单数页为前半叶（版心叶码拼合后核过，见盘点第一节）。
"""
import re, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[4]
BOOK = ROOT / 'docs/sources/books/待定-地理五诀'
JUAN = [('卷五', 1, 28), ('卷六', 29, 54), ('卷七', 55, 102), ('卷八', 103, 124), ('跋', 125, 126)]
SMALL = {10, 22, 23, 24, 25, 26, 27, 116, 117, 118, 119, 120, 121, 122, 123, 124}  # 图中小字逐格放大看过的页
pages = {}
for f in ('wip-pages-p001-p084.md', 'pages-p085-p127.md'):
    cur = None
    for line in (BOOK / f).read_text().splitlines():
        m = re.match(r'## p(\d{3})(.*)', line)
        if m:
            cur = int(m.group(1)); assert cur not in pages, f'重页 p{cur:03d}'
            pages[cur] = [m.group(2).strip(), 0, f]; continue
        if cur: pages[cur][1] += len(line)
assert sorted(pages) == list(range(1, 128)), f'缺页：{sorted(set(range(1, 128)) - set(pages))}'
print('| PDF 页 | 卷 | 叶 | 半叶 | 内容（录文页题） | 录文字数 | 状态 |')
print('|---|---|---|---|---|---|---|')
for p in range(1, 128):
    head, n, f = pages[p]
    j = next(((nm, a) for nm, a, b in JUAN if a <= p <= b), None)
    if j:
        leaf = (p - j[1]) // 2 + 1; half = '前' if (p - j[1]) % 2 == 0 else '后'
        st = '已录；字小已放大' if p in SMALL else '已录'
        if n == 0: st = '已录（图页：图中只有二十四山圈、水流线与「水口」字，图意即断语页所列）'
        if p == 126: st = '已录（装饰页，无术数知识点）'
        if p == 115: st = '已录（后十二行空白）'
        print(f'| p{p:03d} | {j[0]} | {leaf} | {half} | {head or "（接上页）"} | {n} | {st} |')
    else:
        print(f'| p{p:03d} | — | — | — | {head} | {n} | 数字化信息页（非原书） |')
print(f'\n合计 {len(pages)} 页：原书半叶 126（卷五 28、卷六 26、卷七 48、卷八 22、跋 2）＋数字化信息页 1；漏页 0、重页 0。')
