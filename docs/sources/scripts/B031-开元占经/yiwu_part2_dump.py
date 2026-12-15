"""B031 存疑核定（Y161–Y320）辅助：逐条列出存疑行与交付本原文上下文。
用法：python3 -X utf8 -P -E yiwu_part2_dump.py yiwu.tsv lines.txt Y起 Y止 [宽度]
从存疑文字中取引号内短语，在该条全文行（±1 行）内检索；取不到则全书检索。
"""
import re, sys
tsv, lp, a, b = sys.argv[1:5]
w = int(sys.argv[5]) if len(sys.argv) > 5 else 50
lines = open(lp, encoding='utf-8').read().split('\n')
for row in open(tsv, encoding='utf-8'):
    f = row.rstrip('\n').split('\t')
    if not (a <= f[0] <= b):
        continue
    print('=' * 10, f[0], f[3], f[4], f[5], '|', f[6])
    print('   整行:', f[7][:300])
    nums = [int(x) for x in re.findall(r'\d+', f[4])]
    rng = set()
    for n in nums:
        if 1 <= n <= len(lines):
            rng.update(range(max(1, n - 1), min(len(lines), n + 1) + 1))
    keys = re.findall(r'[「"“]([^」"”]+)[」"”]', f[6] + f[7])
    keys = [k for k in dict.fromkeys(keys) if len(k) >= 2]
    for k in keys:
        hits = [(n, m.start()) for n in sorted(rng) for m in re.finditer(re.escape(k), lines[n - 1])]
        if not hits:
            hits = [(n, m.start()) for n in range(1, len(lines) + 1) for m in re.finditer(re.escape(k), lines[n - 1])]
        for n, i in hits[:4]:
            s = lines[n - 1]
            print(f'   <{k}> [{n}] …{s[max(0, i - w):i + len(k) + w]}…')
        if not hits:
            print(f'   <{k}> 未检到')
