"""B091 逐页覆盖表：从六份分段稿的「## 覆盖清单」汇出 232 行 Markdown 表（贴进 docs/sources/books/B091.md 第五节）。

用法：python -X utf8 -I coverage_table.py [仓库根] > 表.md
- 书页按「PDF 第 N 页右半＝书页 2N−2、左半＝书页 2N−1」统一算出（各分段稿已逐页核对版心）。
- 内容栏取分段稿该页清单行（去掉页码栏，过长截短，全文见分段稿）。
AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-07。
"""
import re, sys, pathlib

sys.stdout.reconfigure(encoding='utf-8')
ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
DIR = ROOT / 'docs/knowledge/fengshui/B091'
LINE = re.compile(r'^-\s*p(\d{3})｜(.*)$')
NUM = r'(?:[0-9]+|[一二三四五六七八九〇]+)'
PG = r'[\s书页（）无版心，推定0-9一二三四五六七八九〇]*'
PAGE_ONLY = re.compile(rf'^右{PG}／左{PG}$')  # 01、02、05 段的「右 书页x／左 书页y」页码栏
PAGE_HEAD = re.compile(rf'^(右|左)\s*(?:书页|书)?\s*{NUM}(?:（无版心[^）]*）)?\s*[：:]?\s*')
MAX = 110


def clean(rest):
    parts = [p.strip() for p in rest.split('｜')]
    parts = [p for p in parts if not PAGE_ONLY.match(p)]
    parts = [PAGE_HEAD.sub(lambda m: m.group(1) + '：', p) for p in parts]
    parts = [re.sub(r'^(右|左)：（(.*)）$', r'\1：\2', p) for p in parts]  # 03 段「右 书页n（…）」
    s = '｜'.join(parts).replace('|', '／')
    return s if len(s) <= MAX else s[:MAX] + '…'


rows = {}
for f in sorted(DIR.glob('0*.md')):
    a, b = map(int, re.findall(r'p(\d{3})', f.name))
    sec = False
    for ln in f.read_text(encoding='utf-8').splitlines():
        if ln.startswith('## '):
            sec = '覆盖' in ln
            continue
        m = LINE.match(ln) if sec else None
        if m:
            p = int(m.group(1))
            assert a <= p <= b, f'{f.name}: p{p:03d} 越出本段'
            assert p not in rows, f'重页 p{p:03d}'
            rows[p] = (clean(m.group(2)), f.name)
assert sorted(rows) == list(range(1, 233)), f'缺页 {sorted(set(range(1, 233)) - set(rows))}'

print('| PDF 页 | 右半书页 | 左半书页 | 内容（摘自分段稿清单，过长截短） | 分段稿 |')
print('|---|---|---|---|---|')
for p in range(1, 233):
    text, fn = rows[p]
    print(f'| p{p:03d} | {2 * p - 2} | {2 * p - 1} | {text} | [{fn[:2]}](../../knowledge/fengshui/B091/{fn}) |')
