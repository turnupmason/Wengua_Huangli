exec(open('ana.py',encoding='utf-8').read().split("GOODX=")[0])
import collections
GOODX=set('房尾箕斗室壁胃毕井张轸')
ji=set(JI)&cov
bad=lambda f: f['po'] or f['xing'] or f['yan'] or f['hai'] or f['jie'] or f['zai'] or f['ysha'] or bool(f['lijue'])
pool={d for d in cov if F[d]['zx'] in '除定执危成开' and F[d]['xiu'] in GOODX and not bad(F[d])}
print('pool',len(pool),'ji in pool',len(pool&ji),'pool not ji',len(pool-ji),'ji not pool',len(ji-pool))
rest=sorted(pool-ji)
print(collections.Counter(F[d]['zx'] for d in rest).most_common())
print(collections.Counter(F[d]['xiu'] for d in rest).most_common())
print(collections.Counter(F[d]['dz'] for d in rest).most_common())
print(collections.Counter(d[:4] for d in rest).most_common(60))
print(rest[:40])
print('ld rest',sorted(collections.Counter(F[d]['ld'] for d in rest).items()))
print('ld ji',sorted(collections.Counter(F[d]['ld'] for d in pool&ji).items()))
CH={'子':'午','丑':'未','寅':'申','卯':'酉','辰':'戌','巳':'亥'}; CH.update({v:k for k,v in CH.items()})
print('suipo rest',sum(CH[F[d]['yz']]==F[d]['dz'] for d in rest),'ji',sum(CH[F[d]['yz']]==F[d]['dz'] for d in pool&ji))
print('taisui rest',sum(F[d]['yz']==F[d]['dz'] for d in rest),'ji',sum(F[d]['yz']==F[d]['dz'] for d in pool&ji))
