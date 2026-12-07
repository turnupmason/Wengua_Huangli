from rules import *
B=load()
def V(cell,book,key):
    d=dao_of(cell); huang=d in HUANG
    if book=='选择(臞仙)' and d=='司命' and key[1] in '酉戌亥子丑': huang=False
    good=[c for c in cell['ji'] if not c.startswith('DAO:')]; bad=[c for c in cell['xiong'] if not c.startswith('DAO:')]
    if book=='鳌头core': bad=[c for c in bad if c in ('破','刑','害','五不遇','截路','旬空','建')]
    if huang: return '宜' if not bad else '中'
    return '中' if good and not bad else '忌'
VER={}
for b in ['协纪','诹吉','二遁阳','二遁阴','鳌头','选择(臞仙)']:
    VER[b]={k:V(c,b,k) for k,c in B[b].items()}
VER['鳌头core']={k:V(c,'鳌头core',k) for k,c in B['鳌头'].items()}
# 宗镜 rule
zg={}
for gz in JZ:
    for i,h in enumerate(ZHI):
        g,b=zongjing(gz,i)
        zg[(gz,h)]='忌' if any('大凶' in x for x in b) or (b and not g) else ('宜' if g and not b else '中')
VER['宗镜(用时法)']=zg
wt={}
for gz in JZ:
    for i,h in enumerate(ZHI):
        s=wutu(gz[0],i); wt[(gz,h)]='宜' if s in('太阳','太阴') else ('中' if s in '水木金' else '忌')
VER['乌兔']=wt
for b,v in VER.items(): print(b, collections.Counter(v.values()).most_common())
names=list(VER)
def jac(a,b,t):
    A={k for k,x in VER[a].items() if x==t}; Bb={k for k,x in VER[b].items() if x==t}
    return len(A&Bb)/len(A|Bb) if A|Bb else 0
for t in ['宜','忌']:
    print('\nJaccard',t); print('          '+' '.join('%6s'%n[:4] for n in names))
    for a in names: print('%-10s'%a[:5]+' '.join('%6.2f'%jac(a,b,t) for b in names))
# contradiction rate: one says 宜 other says 忌
print('\n互相矛盾格数（一宜一忌）')
for i,a in enumerate(names):
    for b in names[i+1:]:
        n=sum(1 for k in VER[a] if {VER[a][k],VER[b][k]}=={'宜','忌'}); print(a,b,n)
json.dump({b:{k[0]+k[1]:x for k,x in v.items()} for b,v in VER.items()},open('verdicts.json','w',encoding='utf-8'),ensure_ascii=False)
