import re, sys
S='/private/tmp/claude-501/s/346655218260/scratchpad/B051'
P={}
for l in open(S+'/paras.tsv',encoding='utf8').read().split('\n'):
    if l: n,t=l.split('\t',1); P[int(n)]=t
files=sys.argv[3:]
a,b=int(sys.argv[1]),int(sys.argv[2])
Q={};cur=None
for fp in files:
    for line in open(fp,encoding='utf8'):
        m=re.match(r'### 段 (\d+)',line)
        if m: cur=int(m.group(1)); Q.setdefault(cur,''); continue
        if line.startswith('## '): cur=None
        if cur is not None: Q[cur]+='｜'.join(re.findall(r'『([^』]+)』',line))+'｜'
D="，。；？！：、）"
for n in range(a,b+1):
    t=P[n]; q=Q.get(n,'')
    # clause spans
    spans=[];i=0
    for m in re.finditer('[%s]'%D,t):
        spans.append((i,m.start(),m.end())); i=m.end()
    if i<len(t): spans.append((i,len(t),len(t)))
    runs=[];curr=None
    for s,e,e2 in spans:
        c=t[s:e].strip()
        miss = c and c not in q
        if miss:
            if curr is None: curr=[s,e]
            else: curr[1]=e
        elif c:
            if curr: runs.append(curr); curr=None
    if curr: runs.append(curr)
    for k,(s,e) in enumerate(runs):
        txt=t[s:e]
        # include trailing punctuation if it's ？ or ！ 
        if e<len(t) and t[e] in '？！': txt+=t[e]
        print(f'{n}\t{s}\t{txt.strip()}')
