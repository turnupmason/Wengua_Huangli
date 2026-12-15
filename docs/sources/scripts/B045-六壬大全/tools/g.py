# 存疑核定用检索：在 ext.py 抽出的 b045／b044／b016 文本里按正则找段。
# 用法：python3 -X utf8 -P -E g.py <文本目录> [b045|b044|b016] 正则…
import sys, re, os
d = sys.argv[1]; a = sys.argv[2:]
src = a[0] if a and a[0] in ('b045', 'b044', 'b016') else 'b045'
pats = a[1:] if a and a[0] == src else a
L = [l.rstrip('\n').split('\t', 1) for l in open(os.path.join(d, src + '.txt'), encoding='utf-8')]
for p in pats:
    hits = [(n, t) for n, t in L if re.search(p, t)]
    print(f'## {p}: {len(hits)}')
    for n, t in hits[:12]:
        m = re.search(p, t); s = max(0, m.start() - 40)
        print(f'  {n}: …{t[s:m.end() + 40]}…')
