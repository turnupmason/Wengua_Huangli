import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ana import *
sys.stdout.reconfigure(encoding='utf-8')
CN=['正','二','三','四','五','六','七','八','九','十','十一','十二']
def five(br): return {x+br for x in (S[0::2] if B.index(br)%2==0 else S[1::2])}
av={m:set(avail[m]) for m in M}
def G(n,m):
    o=occ[n][m]; s=set(o['d'])
    for br in o['g']: s|=five(br)
    return s-set(dnote[m])
def fit(n,ms):
    """union over ms; return (U, missing list) where missing = cells available in month but absent"""
    U=set().union(*[G(n,m) for m in ms]) if ms else set()
    miss=[]
    for m in ms:
        for g in gzsort((U&(av[m]|{x for x in U if x[1] in occ[n][m]['g']}))-G(n,m)):
            if g in av[m]: miss.append(f"{CN[M.index(m)]}{g}")
    return U,miss
for n in sys.argv[1:]:
    print('==',n)
    U,miss=fit(n,M); print(' 全年:',' '.join(gzsort(U)),'| 缺:',' '.join(miss))
    for k,lab in ((0,'孟'),(1,'仲'),(2,'季')):
        ms=[M[i] for i in range(k,12,3)]; U,miss=fit(n,ms); print(f' {lab}:',' '.join(gzsort(U)),'| 缺:',' '.join(miss))
