"""B095 逐页覆盖表：从九份分段稿的「## 覆盖清单」汇出 332 行 Markdown 表（贴进 docs/sources/books/B095.md「逐页覆盖表」一节）。

用法：python -X utf8 -I coverage_table.py [仓库根] > 表.md
书页按逐页页脚统一换算（分段稿 01 所记「−12 到底、p332＝书页 320」有误，以此为准）：
  p001 书名页；p002–p003 前言 1–2；p004–p006 引言 1–3；p007–p012 目录 1–6（前置部分自带页码）；
  p013–p116 书页＝PDF−12；扫描缺书页 105；p117–p189 书页＝PDF−11；扫描缺书页 179；
  p190–p331 书页＝PDF−10（附录 p275＝265，末页 p331＝321）；p332 数字图书馆信息页（不属原书）。
分段稿清单行写了「书页 N」的，断言与换算一致。缺页 105、179 各插一行说明。
内容栏取分段稿该页清单行（去掉页码栏，过长截短，全文见分段稿）。
AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-07。
"""
import re, sys, pathlib

sys.stdout.reconfigure(encoding='utf-8')
ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
DIR = ROOT / 'docs/knowledge/qiming/B095'
N = 332
LINE = re.compile(r'^-\s*p(\d{3})｜(.*)$')
BOOKPAGE = re.compile(r'^书页\s*(\d+)')
MAX = 110
FRONT = {1: '书名页', 2: '前言 1', 3: '前言 2', 4: '引言 1', 5: '引言 2', 6: '引言 3',
         **{p: f'目录 {p - 6}' for p in range(7, 13)}}
GAP_AFTER = {116: 105, 189: 179}  # 该 PDF 页之后扫描缺的书页


def shuye(p):
    if p <= 12 or p == 332:
        return None
    return p - (12 if p <= 116 else 11 if p <= 189 else 10)


# 换算自检：缺页两侧相接、附录首页、末页
assert shuye(116) == 104 and shuye(117) == 106 and shuye(189) == 178 and shuye(190) == 180
assert shuye(275) == 265 and shuye(331) == 321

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
        if (bm := BOOKPAGE.match(parts[0])):
            assert int(bm.group(1)) == shuye(p), f'p{p:03d} 清单写书页 {bm.group(1)}，换算为 {shuye(p)}'
        text = '｜'.join(parts[1:]).replace('|', '／')
        rows[p] = (text if len(text) <= MAX else text[:MAX] + '…', f.name)
assert sorted(rows) == list(range(1, N + 1)), f'缺页 {sorted(set(range(1, N + 1)) - set(rows))}'

print('| PDF 页 | 书页 | 内容（摘自分段稿清单，过长截短） | 分段稿 |')
print('|---|---|---|---|')
for p in range(1, N + 1):
    text, fn = rows[p]
    sy = shuye(p) or FRONT.get(p) or '信息页'
    print(f'| p{p:03d} | {sy} | {text} | [{fn[:2]}](../../knowledge/qiming/B095/{fn}) |')
    if p in GAP_AFTER:
        print(f'| （无） | {GAP_AFTER[p]} | **原书扫描缺，需创始人补扫**（页脚 p116＝104→p117＝106、p189＝178→p190＝180 逐页核过；内容见分段稿疑点） | — |')
