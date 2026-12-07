from books import *
B=load()
for k,v in B.items(): print(k,len(v))
names=['协纪','诹吉','二遁阳','二遁阴','鳌头','选择(臞仙)']
def feat(cell): return set(cell['ji'])|set(cell['xiong'])|set(cell.get('other',[]))
F=['DAO','建','合','破','刑','害','三合','天乙','天官','福星','禄','马','喜神','五不遇','截路','旬空','孤辰','寡宿','天罡','河魁']
def cells(b,f):
    s=set()
    for key,c in B[b].items():
        fs=feat(c)
        if f=='DAO':
            d=dao_of(c); 
            if d: s.add((key,d))
        elif f in fs or (f in('天官','福星') and '天官+福星' in fs): s.add(key)
    return s
print('feature counts'); print('feat',*names)
for f in F: print(f,*[len(cells(b,f)) for b in names])
print('\nJaccard vs 协纪 per feature')
for f in F:
    a=cells('协纪',f)
    print(f, *[('%.2f'%(len(a&cells(b,f))/len(a|cells(b,f))) if a|cells(b,f) else '-') for b in names[1:]])
print('\nJaccard 鳌头 vs 选择 per feature')
for f in F:
    a=cells('鳌头',f); b=cells('选择(臞仙)',f)
    print(f, '%.2f'%(len(a&b)/len(a|b)) if a|b else '-', len(a),len(b))
# name-level overall jaccard
def pairs(b): return {(k,n) for k,c in B[b].items() for n in feat(c)}
print('\nall (cell,name) Jaccard')
for i,a in enumerate(names):
    for b in names[i+1:]:
        A,Bb=pairs(a),pairs(b); print(a,b,'%.2f'%(len(A&Bb)/len(A|Bb)))
