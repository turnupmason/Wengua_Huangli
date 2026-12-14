# B051 卷七至八（K1）逐句覆盖自检：段 A–B 每一分句（按，。；？！：、）切）都须见于该段「### 段 N」下的『』引句里。
# 用法：python3 -X utf8 -P -E k1_coverage.py <paras.tsv> <起段> <止段> <md 文件>...
import re, sys
P = {}
for l in open(sys.argv[1], encoding='utf8').read().split('\n'):
    if l: n, t = l.split('\t', 1); P[int(n)] = t
a, b = int(sys.argv[2]), int(sys.argv[3])
Q = {}  # 段号 → 该段下所有引句拼接
cur = None
for fp in sys.argv[4:]:
    for line in open(fp, encoding='utf8'):
        m = re.match(r'### 段 (\d+)', line)
        if m: cur = int(m.group(1)); Q.setdefault(cur, ''); continue
        if line.startswith('## '): cur = None
        if cur is not None: Q[cur] += '｜'.join(re.findall(r'『([^』]+)』', line)) + '｜'
miss = 0
for n in range(a, b + 1):
    if n not in Q: print(f'缺「### 段 {n}」'); miss += 1; continue
    for c in re.split(r"[，。；？！：、）]", P[n]):
        c = c.strip()
        if c and c not in Q[n]: print(f'段 {n} 未引：{c}'); miss += 1
print(f'段 {a}–{b} 覆盖自检，缺 {miss}')
assert all(isinstance(k, int) for k in Q)  # 自检：段号均已解析成整数
sys.exit(1 if miss else 0)
