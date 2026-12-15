"""S2：核知识库「附一、逐页覆盖清单」是否 PDF 1–257 每页恰好一次、无漏无重。
用法：python -X utf8 -P -E s2_coverage.py   （在仓库根目录跑）
"""
import re

MD = 'docs/knowledge/zeri/B081-中华择吉.md'
TOTAL = 257
text = open(MD, encoding='utf-8').read()
sec = text.split('## 附一、逐页覆盖清单')[1].split('\n## ')[0]
seen, status = [], {}
for ln in sec.splitlines():
    m = re.match(r'^- p(\d{3})(?:–p?(\d{3}))?', ln)
    if not m:
        continue
    a = int(m.group(1)); b = int(m.group(2) or a)
    for p in range(a, b + 1):
        seen.append(p)
        status[p] = '空白' if ln.rstrip().endswith('空白页') else ('已录' if '已录' in ln else '?')
miss = sorted(set(range(1, TOTAL + 1)) - set(seen))
dup = sorted({p for p in seen if seen.count(p) > 1})
extra = sorted(p for p in set(seen) if not 1 <= p <= TOTAL)
from collections import Counter
print('覆盖页数', len(set(seen)), '／', TOTAL, '漏', miss, '重', dup, '越界', extra)
print('状态', dict(Counter(status.values())))
print('字小', sum('字小' in ln for ln in sec.splitlines()), '行带「字小」标记')
assert not miss and not dup and not extra and '?' not in status.values()
print('OK')
