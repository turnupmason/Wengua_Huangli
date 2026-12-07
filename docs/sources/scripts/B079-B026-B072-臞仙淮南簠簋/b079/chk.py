import collections,sys
G='甲乙丙丁戊己庚辛壬癸';Z='子丑寅卯辰巳午未申酉戌亥'
rows={}
for l in open('cells.txt',encoding='utf8'):
    p=l.split(); rows[p[0]]=[c.rstrip('?') for c in p[1:]]
assert len(rows)==60 and all(len(v)==12 for v in rows.values())
GZ=[G[i%10]+Z[i%12] for i in range(60)]
assert set(GZ)==set(rows)
TG=dict(zip(range(1,13),'巳子未寅酉辰亥午丑申卯戌')) # 天罡
HK=dict(zip(range(1,13),'亥午丑申卯戌巳子未寅酉辰')) # 河魁
SS=dict(zip(range(1,13),'戌辰亥巳子午丑未寅申卯酉')) # 受死
SF={1:'庚申辛酉',2:'庚申辛酉',3:'庚申辛酉',4:'壬子癸亥',5:'壬子癸亥',6:'壬子癸亥',7:'甲寅乙卯',8:'甲寅乙卯',9:'甲寅乙卯',10:'丙午丁巳',11:'丙午丁巳',12:'丙午丁巳'}
MU={1:'乙未',2:'乙未',3:'乙未',4:'丙戌',5:'丙戌',6:'丙戌',7:'辛丑',8:'辛丑',9:'辛丑',10:'壬辰',11:'壬辰',12:'壬辰'}
def expect(gz,m):
    b=gz[1]; mb=Z[(m+1)%12]
    if b==mb: return '建'
    if b==Z[(m+7)%12]: return '破'
    if b==TG[m]: return '天罡'
    if b==HK[m]: return '河魁'
    if b==SS[m]: return '受死'
    if gz in SF[m][0:2] or gz in SF[m][2:4]: return '四废'
    if gz==MU[m]: return '墓'
    return None
bad=[]
for gz in GZ:
    for m in range(1,13):
        v=rows[gz][m-1]; e=expect(gz,m)
        good = v in ('天和','地和','人和','天宁','地宁','人宁')
        if e is None and not good: bad.append((gz,m,v,'expected 和宁'))
        if e is not None and v!=e: bad.append((gz,m,v,e))
print('mismatch',bad)
c=collections.Counter(v for r in rows.values() for v in r); print(c)
