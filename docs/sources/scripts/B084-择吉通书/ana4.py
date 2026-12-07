exec(open('ana.py',encoding='utf-8').read().split("GOODX=")[0])
import collections
Z='子丑寅卯辰巳午未申酉戌亥'
CHONG=lambda b:Z[(Z.index(b)+6)%12]
YUEYAN={'寅':'戌','卯':'酉','辰':'申','巳':'未','午':'午','未':'巳','申':'辰','酉':'卯','戌':'寅','亥':'丑','子':'子','丑':'亥'}
XING={'子':'卯','丑':'戌','寅':'巳','卯':'子','辰':'辰','巳':'申','午':'午','未':'丑','申':'寅','酉':'酉','戌':'未','亥':'亥'}
HAI={'子':'未','丑':'午','寅':'巳','卯':'辰','辰':'卯','巳':'寅','午':'丑','未':'子','申':'亥','酉':'戌','戌':'酉','亥':'申'}
SHA3={}
for g,s in [('申子辰','巳午未'),('寅午戌','亥子丑'),('亥卯未','申酉戌'),('巳酉丑','寅卯辰')]:
    for b in g: SHA3[b]=s
GOODX=set('房尾箕斗室壁胃毕井张轸')
def lmz(f): return Z[(abs(f['lm'])+1)%12]
def bad(f,m):
    dz=f['dz']; return CHONG(m)==dz or XING[m]==dz or YUEYAN[m]==dz or HAI[m]==dz or dz in SHA3[m] or bool(f['lijue'])
ji=set(JI)&cov
for name,mf in [('jieqi-month',lambda f:f['mz']),('lunar-month',lmz)]:
    pool={d for d in cov if F[d]['zx'] in '除定执危成开' and F[d]['xiu'] in GOODX and not bad(F[d],mf(F[d]))}
    print(name,'pool',len(pool),'hit',len(pool&ji),'pool-not-ji',len(pool-ji),'ji-not-pool',len(ji-pool))
    if name=='lunar-month': P=pool
rest=sorted(P-ji); miss=sorted(ji-P)
open('rest.txt','w').write('\n'.join(rest)); open('miss.txt','w').write('\n'.join(miss))
print(collections.Counter(d[:4] for d in rest).most_common(15))
# why missed
why=collections.Counter()
for d in miss:
    f=F[d]; m=lmz(f); dz=f['dz']
    r=[]
    if f['zx'] not in '除定执危成开': r.append('zx')
    if f['xiu'] not in GOODX: r.append('xiu')
    for k,t in [('po',CHONG(m)==dz),('xing',XING[m]==dz),('yan',YUEYAN[m]==dz),('hai',HAI[m]==dz),('sha3',dz in SHA3[m]),('lijue',bool(f['lijue']))]:
        if t: r.append(k)
    why[tuple(r)]+=1
print(why.most_common())
yanm=collections.Counter((abs(F[d]['lm']),F[d]['dz']) for d in miss if YUEYAN[lmz(F[d])]==F[d]['dz'])
print(sorted(yanm.items()))
allyan=collections.Counter((abs(F[d]['lm']),F[d]['dz']) for d in cov if YUEYAN[lmz(F[d])]==F[d]['dz'] and F[d]['zx'] in '除定执危成开' and F[d]['xiu'] in GOODX)
print(sorted(allyan.items()))
restm=collections.Counter(abs(F[d]['lm']) for d in rest); print('rest by lm',sorted(restm.items()))
for M in range(1,13):
    c1=collections.Counter(F[d]['dz'] for d in rest if abs(F[d]['lm'])==M)
    c2=collections.Counter(F[d]['dz'] for d in cov if abs(F[d]['lm'])==M and d in ji)
    print(M,'rest',dict(c1),'| ji dz',''.join(z for z in Z if c2[z]==0),'never')
