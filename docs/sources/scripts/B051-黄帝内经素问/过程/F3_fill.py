# F3：把段内未引的连续原文并入相邻引句（紧贴其后的引句前置，否则接到紧贴其前的引句后）
import re, sys
P = {}
for l in open(sys.argv[1], encoding='utf8').read().split('\n'):
    if l: n, t = l.split('\t', 1); P[int(n)] = t
a, b = int(sys.argv[2]), int(sys.argv[3]); dry = sys.argv[4] == 'dry'
PUN = set('，。；？！：、）（「」『』 　')
for fp in sys.argv[5:]:
    L = open(fp, encoding='utf8').read().split('\n')
    sec = {}; cur = None
    for i, line in enumerate(L):
        m = re.match(r'### 段 (\d+)', line)
        if m: cur = int(m.group(1)); sec[cur] = []; continue
        if line.startswith('## '): cur = None
        if cur is not None: sec[cur].append(i)
    for n in sorted(sec):
        if not (a <= n <= b): continue
        t = P[n]
        while True:
            cov = [False] * len(t); spans = []  # (start,end,line,quote,frag)
            for i in sec[n]:
                for q in re.findall(r'『([^』]+)』', L[i]):
                    for f in re.split(r'…+', q):
                        if not f: continue
                        for m in re.finditer(re.escape(f), t):
                            spans.append((m.start(), m.end(), i, q, f))
                            for k in range(m.start(), m.end()): cov[k] = True
            runs = []; k = 0
            while k < len(t):
                if cov[k]: k += 1; continue
                s = k
                while k < len(t) and not cov[k]: k += 1
                if any(c not in PUN for c in t[s:k]): runs.append((s, k))
            if not runs: break
            s, e = runs[0]
            while t[s] in PUN: s += 1
            nxt = [x for x in spans if x[0] == e]
            prv = [x for x in spans if x[1] == runs[0][0]]
            if nxt:
                _, _, i, q, f = nxt[0]; nq = q.replace(f, t[s:e] + f, 1)
            elif prv:
                _, _, i, q, f = prv[0]; nq = q.replace(f, f + t[runs[0][0]:e], 1)
            else:
                print(f'段 {n} 无处可并：{t[s:e]}'); break
            print(f'段 {n} L{i+1} {"前" if nxt else "后"}并：{t[s:e] if nxt else t[runs[0][0]:e]}')
            L[i] = L[i].replace('『' + q + '』', '『' + nq + '』', 1)
    if not dry: open(fp, 'w', encoding='utf8').write('\n'.join(L))
