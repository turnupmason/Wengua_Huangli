# S2 逐段覆盖核对：收集 docs/knowledge/yunqi/B052/*.md 中全部段号引用，核对 1..N 每段恰被引用一次。
# 引用形式：「〔段 N〕」（逐段照录）、方剂表首列「N」或「N–M」、篇题注「段 N「…」」。
# 用法：python -X utf8 -P -E check_cover.py <paras.tsv> <仓库根>
import re, sys, os, glob
from collections import Counter
N = sum(1 for _ in open(sys.argv[1], encoding='utf8'))
root = sys.argv[2]
cnt = Counter()
for f in sorted(glob.glob(os.path.join(root, 'docs/knowledge/yunqi/B052/[0-9][0-9]*-*.md'))):
    if os.path.basename(f).startswith('00-'):
        continue
    for line in open(f, encoding='utf8'):
        for m in re.finditer(r'〔段 (\d+)〕', line):
            cnt[int(m.group(1))] += 1
        m = re.match(r'^\| (\d+)(?:–(\d+))? \|', line)
        if m:
            a = int(m.group(1)); b = int(m.group(2) or a)
            for n in range(a, b + 1):
                cnt[n] += 1
        if line.startswith('篇题与篇目注：'):
            for m in re.finditer(r'段 (\d+)「', line):
                cnt[int(m.group(1))] += 1
miss = [n for n in range(1, N + 1) if cnt[n] == 0]
dup = [n for n in range(1, N + 1) if cnt[n] > 1]
extra = [n for n in cnt if n < 1 or n > N]
print(f'docx 段数 {N}；被引用 {sum(1 for n in range(1, N + 1) if cnt[n])}；漏段 {len(miss)}；重复 {len(dup)}；越界 {len(extra)}')
if miss: print('漏段', miss[:50])
if dup: print('重复', dup[:50])
sys.exit(1 if (miss or dup or extra) else 0)
