exec(open('ana.py',encoding='utf-8').read().split("GOODX=")[0])
GOODX=set('房尾箕斗室壁胃毕井张轸')
ji=set(JI)&cov
pool={d for d in cov if F[d]['zx'] in '除定执危成开' and F[d]['xiu'] in GOODX and not F[d]['po'] and not F[d]['xing']}
print('pool',len(pool),'ji in pool',len(pool&ji),'pool not ji',len(pool-ji))
import collections
for key in ['yan','hai','jie','zai','ysha','lijue','tiande','yuede']:
    a=sum(F[d][key] for d in pool&ji); b=sum(F[d][key] for d in pool-ji); print(key,'ji',a,'notji',b)
# by month branch x day branch table for pool-not-ji
cnt=collections.Counter((F[d]['mz'],F[d]['dz']) for d in pool-ji)
cj=collections.Counter((F[d]['mz'],F[d]['dz']) for d in pool&ji)
Z='寅卯辰巳午未申酉戌亥子丑'; Zd='子丑寅卯辰巳午未申酉戌亥'
print('month\day  '+' '.join(Zd))
for m in Z: print(m,' '.join(f"{cj[(m,z)]:>2}/{cnt[(m,z)]:<2}" for z in Zd))
