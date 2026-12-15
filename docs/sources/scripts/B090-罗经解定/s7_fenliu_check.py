"""B090 S7 分流自检：docs/rules/candidates/B090-buqi.md 总表与 B090.md 原编号一一对应。

用法：python -X utf8 -P -E s7_fenliu_check.py
断言：98 个原编号不漏不重；A 类去向的 BQ 编号在候选表里；B、C 类写了知识库文件的，那个文件确有「- B090-<编号>｜」条目和所写小节标题。
AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
SRC = (ROOT / 'docs/rules/candidates/B090.md').read_text('utf-8')
DOC = (ROOT / 'docs/rules/candidates/B090-buqi.md').read_text('utf-8')
ID = r'(?:P4-)?R\d+'

src_ids = set()
for line in SRC.splitlines():
    if line.startswith('| ') and not line.startswith('| 原编号') and not line.startswith('|---'):
        src_ids |= set(re.findall(ID, line.split('|')[1]))
assert len(src_ids) == 98, len(src_ids)

total = DOC.split('## 一、98 条分流总表')[1].split('**计数**')[0]
rows = [l.split('|')[1:-1] for l in total.splitlines() if l.startswith('| ') and not l.startswith('| 原编号')]
ids = [r[0].strip() for r in rows]
assert len(ids) == len(set(ids)) == 98, (len(ids), [k for k, v in Counter(ids).items() if v > 1])
assert set(ids) == src_ids, (src_ids - set(ids), set(ids) - src_ids)

bq = set(re.findall(r'^\| (B090-BQ-\d\d) \|', DOC, re.M))
cnt = Counter()
for r in rows:
    i, cat, dest = r[0].strip(), r[2].strip(), r[3]
    cnt[cat] += 1
    assert cat in 'ABC', r
    if cat == 'A':
        for n in re.findall(r'BQ-(\d\d)', dest):
            assert f'B090-BQ-{n}' in bq, (i, n)
        assert re.search(r'BQ-\d\d', dest), i
    m = re.search(r'`(docs/knowledge/fengshui/B090/[^`]+\.md)`「([^」]+)」', dest)
    if cat == 'B':
        assert m, i
    if m:
        txt = (ROOT / m.group(1)).read_text('utf-8')
        assert f'- B090-{i}｜' in txt, (i, m.group(1))
        heads = [l for l in txt.splitlines() if l.startswith('#')]
        assert any(m.group(2) in h for h in heads), (i, m.group(2))
assert sum(cnt.values()) == 98
print('原编号 98 个全对上；分流计数', dict(cnt), '；候选', len(bq), '条')
