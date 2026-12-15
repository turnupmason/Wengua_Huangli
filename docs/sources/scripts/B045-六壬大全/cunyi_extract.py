# 从十份逐段稿「## 存疑」节抽出存疑条目（共 378 条），附所涉段落原文，供逐条核定。
# 用法：python -X utf8 -P -E cunyi_extract.py <仓库根> <b045.txt> <输出 tsv>
import sys, re, glob, os
root, src, out = sys.argv[1:4]
L = {}
for l in open(src, encoding='utf-8'):
    n, t = l.rstrip('\n').split('\t', 1); L[int(n)] = t
files = sorted(glob.glob(os.path.join(root, 'docs/knowledge/liuren/B045/逐段/*.md')))
items = []
for f in files:
    sec = False
    for line in open(f, encoding='utf-8'):
        if line.startswith('## 存疑'): sec = True; continue
        if line.startswith('## '): sec = False
        if sec and re.match(r'^\s*[-*|0-9]', line):
            items.append((os.path.basename(f)[:2], line.strip()))
def segs(s):
    r = []
    for m in re.finditer(r'(?<!\d)(\d{1,4})(?:\s*[–\-~～/]\s*(\d{1,4}))?(?!\d)', s):
        a = int(m[1]); b = int(m[2]) if m[2] else a
        if b < a and m[2] and len(m[2]) < len(m[1]):  # 365–66 式简写
            b = int(m[1][:len(m[1]) - len(m[2])] + m[2])
        if 0 <= a <= 6131 and a <= b <= a + 12: r += list(range(a, b + 1))
    return [x for x in dict.fromkeys(r) if x in L]
with open(out, 'w', encoding='utf-8') as o:
    for i, (fk, t) in enumerate(items, 1):
        ss = segs(t)
        o.write(f'Y{i:03d}\t{fk}\t{",".join(map(str, ss))}\t{t}\n')
        for s in ss[:4]:
            o.write(f'\t\t\t    [{s}] {L[s][:260]}\n')
print('items', len(items))
