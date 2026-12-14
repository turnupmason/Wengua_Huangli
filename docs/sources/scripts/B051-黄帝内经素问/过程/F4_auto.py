# F4: 短的未引分句并进相邻引句（前置或后接），长的列出待手工新增条目
import re, sys, json
PT='/private/tmp/claude-501/s/346655218260/scratchpad/B051/paras.tsv'
P={}
for l in open(PT,encoding='utf8').read().split('\n'):
    if l: n,t=l.split('\t',1); P[int(n)]=t
A,B=int(sys.argv[1]),int(sys.argv[2]); LIM=int(sys.argv[3]); apply=sys.argv[4]=='apply'; files=sys.argv[5:]
DL='，。；？！：、）'
docs={fp:open(fp,encoding='utf8').read().split('\n') for fp in files}
# 段 → [(fp, line idx)] 条目行；Q 全部引句拼接
ent={}; Q={}
for fp,L in docs.items():
    cur=None
    for i,line in enumerate(L):
        m=re.match(r'### 段 (\d+)',line)
        if m: cur=int(m.group(1)); Q.setdefault(cur,''); continue
        if line.startswith('## '): cur=None
        if cur is not None:
            Q[cur]+='｜'.join(re.findall(r'『([^』]+)』',line))+'｜'
            if line.startswith('- 【'): ent.setdefault(cur,[]).append((fp,i))
manual=[]; nauto=0
def frs(q): return [f for f in re.split(r'…+',q) if f]
for n in range(A,B+1):
    t=P[n]; toks=[(m.start(),m.end(),m.group().rstrip(DL).strip()) for m in re.finditer(r'[^%s]+[%s]?'%(DL,DL),t)]
    miss=[c and c not in Q.get(n,'') for s,e,c in toks]
    runs=[]; k=0
    while k<len(toks):
        if miss[k]:
            j=k
            while j+1<len(toks) and miss[j+1]: j+=1
            runs.append((toks[k][0],toks[j][1])); k=j+1
        else: k+=1
    for s,e in runs:
        txt=t[s:e]; core=re.sub('[%s]'%DL,'',txt); done=False
        qlike=('曰' in txt or '？' in txt)
        if len(core)<=LIM or qlike:
            for mode in ('pre','app'):
                for fp,i in ent.get(n,[]):
                    line=docs[fp][i]
                    for q in re.findall(r'『([^』]+)』',line):
                        f=frs(q)
                        e2=e
                        while True:
                            m2=re.match(r'(帝曰|岐伯曰|岐伯對曰|鬼臾區曰)[：，]',t[e2:])
                            if not m2: break
                            e2+=m2.end()
                        xs=[x for x in range(s+1,e2+1) if t.startswith(f[0],x)]
                        if mode=='pre' and xs:   # 前置（引句可从末一分句中间起）
                            new=t[s:xs[0]]+q; add='+'+t[s:xs[0]]
                        elif mode=='app' and len(core)<=LIM and (t.endswith(f[-1],0,s) or (s>0 and t[s-1] in DL and t.endswith(f[-1],0,s-1))):
                            p=s if t.endswith(f[-1],0,s) else s-1
                            add=t[p:e].rstrip('，、；：'); new=q+add; add='…'+add
                            if add.endswith('曰'): continue  # 说话人悬在句尾，改手工
                        else: continue
                        docs[fp][i]=line.replace('『'+q+'』','『'+new+'』',1); done=True
                        print(f'自动 段{n} {fp.split("/")[-1]}:{i+1} {add}  ‖ {q[:10]}'); nauto+=1; break
                    if done: break
                if done: break
        if not done: manual.append({'段':n,'s':s,'原文':txt})
json.dump(manual,open('/private/tmp/claude-501/s/346655218260/scratchpad/B051/F4/manual.json','w',encoding='utf8'),ensure_ascii=False,indent=0)
print('自动',nauto,'手工',len(manual))
if apply:
    for fp,L in docs.items(): open(fp,'w',encoding='utf8').write('\n'.join(L))
