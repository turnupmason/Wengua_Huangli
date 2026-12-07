import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import sys,collections
from ana import *
sys.stdout.reconfigure(encoding='utf-8')
CN=['正','二','三','四','五','六','七','八','九','十','十一','十二']
def avail_br(m): return gl[m]
rows=[]
for n,od in occ.items():
    tot=sum(len(o['g'])*5+len(o['d']) for o in od.values())
    kinds=set().union(*[o['gk']|o['dk'] for o in od.values()])
    kind='吉' if kinds=={'ji'} else '凶' if kinds=={'xiong'} else '吉/凶'
    months=[m for m in M if od[m]['g'] or od[m]['d']]
    # expand to per-month gz sets
    def gzs(m):
        s=set(od[m]['d'])
        for br in od[m]['g']:
            s|={x+br for x in (S[0::2] if B.index(br)%2==0 else S[1::2])}
        return s
    av={m:avail[m]|{x+br for br in gl[m] for x in (S[0::2] if B.index(br)%2==0 else S[1::2])} for m in M}
    G={m:gzs(m) for m in M}
    U=set().union(*G.values())
    cls=None; rule=''; dev=[]
    onlyg=all(not od[m]['d'] for m in M)
    # fixed set test
    if not onlyg:
        mism=[m for m in M if G[m]!=(U & av[m])]
        if len(months)>=6 and len(mism)<=2 and len(U)<=30:
            cls='固定干支'; rule=' '.join(gzsort(U)); dev=[f"{m}:多{''.join(gzsort(G[m]-(U&av[m])))}缺{' '.join(gzsort((U&av[m])-G[m]))}" for m in mism]
    if not cls:
        brs={m:{g[1] for g in G[m]} for m in months}
        sts={m:{g[0] for g in G[m]} for m in months}
        if all(len(brs[m])==1 for m in months):
            cls='月支'; rule=' '.join(f"{CN[M.index(m)]}{''.join(brs[m])}" for m in months)
        elif all(len(sts[m])==1 for m in months) and not onlyg:
            cls='月干'; rule=' '.join(f"{CN[M.index(m)]}{''.join(sts[m])}" for m in months)
        elif onlyg:
            cls='月支(多)'; rule=' '.join(f"{CN[M.index(m)]}{''.join(sorted(brs[m],key=B.index))}" for m in months)
        else:
            cls='逐月干支'; rule=' | '.join(f"{CN[M.index(m)]}:{' '.join(gzsort(G[m]))}" for m in months)
    rows.append((n,kind,tot,len(months),cls,rule,';'.join(dev)))
rows.sort(key=lambda r:-r[2])
with open('data/_ana_all.tsv','w',encoding='utf-8') as f:
    for r in rows: f.write('\t'.join(map(str,r))+'\n')
for r in rows: print(r[0],r[1],r[2],r[3],r[4],r[5][:160],r[6][:120])
