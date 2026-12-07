exec(open('ana4.py',encoding='utf-8').read().split("ji=set(JI)")[0])
import collections
ji=[d for d in JI if d in F]
zang=[d for d in ji if '葬' in marks[d].get('yi','')]
nz=[d for d in ji if '葬' not in marks[d].get('yi','')]
for k in ['zx','xiu','dz','dg']:
    a=collections.Counter(F[d][k] for d in zang); b=collections.Counter(F[d][k] for d in nz)
    print(k,[(x,a[x],b[x]) for x in sorted(set(a)|set(b),key=lambda x:-a[x])])
