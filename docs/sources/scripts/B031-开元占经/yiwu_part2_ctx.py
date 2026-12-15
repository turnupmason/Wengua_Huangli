"""B031 存疑核定（Y161–Y320）辅助：在交付本全文行中检索上下文。
用法：
  python3 -X utf8 -P -E yiwu_part2_ctx.py LINES.txt N 关键词 [宽度]   # 第 N 行内关键词上下文
  python3 -X utf8 -P -E yiwu_part2_ctx.py LINES.txt all 关键词 [宽度] # 全书检索（列行号）
"""
import sys
path, where, key = sys.argv[1], sys.argv[2], sys.argv[3]
w = int(sys.argv[4]) if len(sys.argv) > 4 else 60
lines = open(path, encoding='utf-8').read().split('\n')
rng = range(1, len(lines) + 1) if where == 'all' else [int(x) for x in where.split(',')]
for n in rng:
    s = lines[n - 1]
    i = s.find(key)
    while i >= 0:
        print(f'[{n}] …{s[max(0, i - w):i + len(key) + w]}…')
        i = s.find(key, i + 1)
