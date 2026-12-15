# B051 自检：知识库 md 里的『』原文引句、机读表 rows 的「原文」必须逐字见于 docx 所引段（或全书）。
# 用法：python -X utf8 -P -E check_quotes.py <paras.tsv> <文件或目录>...
import json, os, re, sys
P = {}
for l in open(sys.argv[1], encoding='utf8').read().split('\n'):
    if l: n, t = l.split('\t', 1); P[int(n)] = t
ALL = '\n'.join(P.values())
def norm(s): return re.sub(r'[\s　]', '', s)
NALL = norm(ALL)
def frags(q):  # 引句中的「……」表示省略，分段核
    return [f for f in re.split(r'…+|⋯+|\.\.\.+', q) if norm(f)]
bad = 0; nq = 0
def check(q, where, seg=None):
    global bad, nq
    for f in frags(q):
        nq += 1
        segs = seg if isinstance(seg, list) else ([seg] if seg else [])
        if segs and any(norm(f) in norm(P.get(s, '')) for s in segs): continue
        if not segs and norm(f) in NALL: continue
        if segs and norm(f) in NALL:
            print(f'段号不对 {where} 段{segs}：{f}'); bad += 1; continue
        print(f'不见于原文 {where}：{f}'); bad += 1
files = []
for a in sys.argv[2:]:
    if os.path.isdir(a):
        files += [os.path.join(a, x) for x in sorted(os.listdir(a)) if x.endswith(('.md', '.json'))]
    else: files.append(a)
for fp in files:
    if fp.endswith('.md'):
        for i, line in enumerate(open(fp, encoding='utf8'), 1):
            for q in re.findall(r'『([^』]+)』', line): check(q, f'{os.path.basename(fp)}:{i}')
    else:
        d = json.load(open(fp, encoding='utf8'))
        for k, r in enumerate(d.get('rows', [])):
            o = r.get('原文')
            for q in (o if isinstance(o, list) else [o] if o else []): check(q, f'{os.path.basename(fp)}#row{k}', r.get('段'))
print(f'核引句 {nq} 段落片段，不合 {bad}')
sys.exit(1 if bad else 0)
