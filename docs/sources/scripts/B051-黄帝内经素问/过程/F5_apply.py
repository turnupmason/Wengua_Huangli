# 用法：python3 apply.py <md> <edits.py>；edits.py 定义 E=[(段, old, new), ...]；old 在该段小节内首次出现处替换，找不到报错
# 新增条目：old 以 '@after:' 开头 → 在含 old 剩余部分的行之后插入 new 一行
import re, sys
fp, ep = sys.argv[1], sys.argv[2]
ns = {}; exec(open(ep, encoding='utf8').read(), ns)
L = open(fp, encoding='utf8').read().split('\n')
def sect(n):
    s = next(i for i, l in enumerate(L) if re.match(rf'### 段 {n}(\D|$)', l))
    e = next((i for i in range(s + 1, len(L)) if L[i].startswith('##')), len(L))
    return s, e
bad = 0
for n, old, new in ns['E']:
    s, e = sect(n)
    after = old.startswith('@after:'); key = old[7:] if after else old
    i = next((i for i in range(s, e) if key in L[i]), None)
    if i is None: print('找不到', n, key); bad += 1; continue
    if after: L.insert(i + 1, new)
    else: L[i] = L[i].replace(key, new, 1)
open(fp, 'w', encoding='utf8').write('\n'.join(L))
print('应用', len(ns['E']) - bad, '失败', bad)
