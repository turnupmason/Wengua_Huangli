import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ana import *
sys.stdout.reconfigure(encoding='utf-8')
CN=['正','二','三','四','五','六','七','八','九','十','十一','十二']
def five(br): return {x+br for x in (S[0::2] if B.index(br)%2==0 else S[1::2])}
# available = day records with lists, plus gz of list-groups minus note days (all list groups have day records anyway)
av={m:set(avail[m]) for m in M}
noteonlybr={m:''.join(sorted({g[1] for g in gnote[m]},key=B.index)) for m in M}
def G(n,m):
    o=occ[n][m]; s=set(o['d'])
    for br in o['g']: s|=five(br)&(av[m]|five(br))  # group list covers the branch
    return s
def consistent(n,ms):
    for a in ms:
        for b in ms:
            if (G(n,a)&av[b])-set(dnote[b]) != (G(n,b)&av[a])-set(dnote[a]): return False
    return True
rows=[]
for n,od in occ.items():
    tot=sum(len(G(n,m)) for m in M)
    kinds=set().union(*[o['gk']|o['dk'] for o in od.values()])
    kind='吉' if kinds=={'ji'} else '凶' if kinds=={'xiong'} else '吉凶两栏'
    ms=[m for m in M if G(n,m)]
    onlyg=all(not od[m]['d'] for m in M)
    U=set().union(*[G(n,m) for m in M])
    brs={m:{g[1] for g in G(n,m)} for m in ms}
    sts={m:{g[0] for g in G(n,m)} for m in ms}
    cls=rule=''
    if onlyg:
        if all(len(brs[m])==1 for m in ms):
            cls='月支（每月一支）'
        else: cls='月支（每月数支）'
        rule=' '.join(f"{CN[M.index(m)]}{''.join(sorted(brs[m],key=B.index))}" for m in ms)
    elif len(ms)>=4 and consistent(n,M):
        cls='固定干支（不随月）'; rule=' '.join(gzsort(U))
    elif all(len(brs[m])==1 for m in ms):
        cls='月支'; rule=' '.join(f"{CN[M.index(m)]}{''.join(brs[m])}" for m in ms)
    elif all(len(sts[m])==1 for m in ms):
        cls='月干'; rule=' '.join(f"{CN[M.index(m)]}{''.join(sts[m])}" for m in ms)
    else:
        mc=[[M[i] for i in range(k,12,3)] for k in range(3)]
        se=[M[i:i+3] for i in range(0,12,3)]
        if all(consistent(n,g) for g in mc):
            cls='按孟仲季'; rule=' | '.join(f"{'孟仲季'[k]}:{' '.join(gzsort(set().union(*[G(n,m) for m in mc[k]])))}" for k in range(3))
        elif all(consistent(n,g) for g in se):
            cls='按四季'; rule=' | '.join(f"{'春夏秋冬'[k]}:{' '.join(gzsort(set().union(*[G(n,m) for m in se[k]])))}" for k in range(4))
        else:
            cls='逐月干支'; rule=' | '.join(f"{CN[M.index(m)]}:{' '.join(gzsort(G(n,m)))}" for m in ms)
    miss=' '.join(f"{CN[M.index(m)]}(本月整组只注:{noteonlybr[m]})" for m in M if m not in ms)
    rows.append((n,kind,tot,len(ms),cls,rule,miss))
rows.sort(key=lambda r:-r[2])
with open('data/_ana3.tsv','w',encoding='utf-8') as f:
    for r in rows: f.write('\t'.join(map(str,r))+'\n')
import collections
print(collections.Counter(r[4] for r in rows))
