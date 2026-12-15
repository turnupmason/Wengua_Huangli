"""B031 存疑核定辅助：在交付本全文行中检索关键词，打印行号与上下文。
用法：python3 yiwu_part1_kwic.py <lines.txt> <关键词> [左右宽度=40] [起行-止行]
"""
import sys
path, kw = sys.argv[1], sys.argv[2]
w = int(sys.argv[3]) if len(sys.argv) > 3 else 40
lo, hi = (map(int, sys.argv[4].split('-')) if len(sys.argv) > 4 else (1, 10**9))
for n, s in enumerate(open(path, encoding='utf-8'), 1):
    if not lo <= n <= hi:
        continue
    i = s.find(kw)
    while i >= 0:
        print(f"{n}: …{s[max(0,i-w):i+len(kw)+w].rstrip()}…")
        i = s.find(kw, i + 1)
