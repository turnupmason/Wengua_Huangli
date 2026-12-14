import re, sys
S='/private/tmp/claude-501/s/346655218260/scratchpad/B051'
P={}
for l in open(S+'/paras.tsv',encoding='utf8').read().split('\n'):
    if l: n,t=l.split('\t',1); P[int(n)]=t
E={}
for l in open(S+'/F2/entries.tsv',encoding='utf8'):
    if l.strip():
        n,s,b=l.rstrip('\n').split('\t'); E.setdefault(int(n),[]).append((int(s),b))
for n in (61,62,63,64,77,78,79,80,81,91,92,103,104):
    E.setdefault(n,[]).append((0,f'- 【音义】本段原文全录：『{P[n]}』。'))
for fp in sys.argv[1:]:
    L=open(fp,encoding='utf8').read().split('\n')
    out=[];i=0;added=0
    while i<len(L):
        m=re.match(r'### 段 (\d+)',L[i])
        if not m: out.append(L[i]); i+=1; continue
        n=int(m.group(1)); out.append(L[i]); i+=1
        # collect section bullet blocks
        blocks=[]; pre=[]
        while i<len(L) and (L[i].startswith('- ') or L[i].startswith('  ')):
            if L[i].startswith('- '): blocks.append([L[i]])
            else: blocks[-1].append(L[i])
            i+=1
        t=P[n]; last=-1; pos=[]
        for b in blocks:
            qs=re.findall(r'『([^』]+)』',b[0])
            if b[0].startswith(('- 机读','- 按')): pos.append(10**9); continue
            if not qs: pos.append(last); continue
            f=re.split(r'…+',qs[0])[0]
            p=t.find(f,max(last,0));
            if p<0: p=t.find(f)
            if p<0: p=last
            pos.append(p); last=max(last,p)
        new=sorted(E.get(n,[]),key=lambda x:x[0])
        res=[];k=0
        for b,p in zip(blocks,pos):
            while k<len(new) and new[k][0]<=p: res.append([new[k][1]]); k+=1; added+=1
            res.append(b)
        while k<len(new) and True:
            # place before trailing inf blocks
            break
        # remaining new entries go before trailing 机读/按 blocks
        if k<len(new):
            j=len(res)
            while j>0 and res[j-1][0].startswith(('- 机读','- 按')): j-=1
            for s,b in new[k:]: res.insert(j,[b]); j+=1; added+=1
        for b in res: out.extend(b)
        E.pop(n,None)
    open(fp,'w',encoding='utf8').write('\n'.join(out))
    print(fp,'added',added)
print('unplaced',sorted(E))
