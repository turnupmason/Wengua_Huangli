exec(open('chk.py',encoding='utf8').read().split("bad=[]")[0])
import collections
hn=collections.defaultdict(collections.Counter)
for i,gz in enumerate(GZ):
    for m in range(1,13):
        v=rows[gz][m-1]
        if len(v)==2 and v[1] in '和宁': hn[(m,gz[1])][v[1]]+=1
print('和宁 table (rows=month, cols=branch)')
print('   '+' '.join(Z))
for m in range(1,13):
    s=''
    for z in Z:
        c=hn.get((m,z)); s+=' '+('·' if not c else (max(c,key=c.get) if len(c)==1 else '?'))
    print(f'{m:2d} '+s)
for k,c in hn.items():
    if len(c)>1: print('exception',k,dict(c))
print('levels by month, branch: stems order 0..4')
for z in Z:
    for m in range(1,13):
        out=''
        for i,gz in enumerate(GZ):
            if gz[1]==z: v=rows[gz][m-1]; out+= v[0] if len(v)==2 and v[1] in '和宁' else '.'
        print(z,m,out,end=' | ')
    print()
