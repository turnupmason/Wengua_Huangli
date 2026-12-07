import re
def deg(s):
    m=re.match(r'(\d+)度(\d+)分',s); return int(m[1])*60+int(m[2])
speeds=[690,720,750,780,810,840,870,900]
rows=[l.rstrip('\n').split('|') for l in open('lf.txt',encoding='utf8') if l.strip() and not l.startswith('#')]
for i,r in enumerate(rows):
    v=[deg(x) for x in r[2:]]
    h=v[-1]/900*24  # estimate hours from 15deg col
    # best h: average
    h=sum(vi/s*24 for vi,s in zip(v,speeds))/8
    hq=round(h*8)/8
    exp=[s*hq/24 for s in speeds]
    bad=[(j,r[2+j],round(e,1)) for j,e in enumerate(exp) if abs(v[j]-e)>1.0]
    print(i,hq,r[0],r[1],bad if bad else 'ok')
