import re
rows={}
for l in open('zy.txt',encoding='utf8'):
    if l.startswith('#') or not l.strip(): continue
    c=l.strip().split('|'); rows.setdefault(c[0],[]).extend(c[1:])
def v(s):
    m=re.match(r'(\d+)分(\d+)',s); return int(m[1])*60+int(m[2])
for k,r in rows.items():
    x=[v(s) for s in r]; d=[x[i+1]-x[i] for i in range(len(x)-1)]
    dd=[(i+1,d[i]) for i in range(1,len(d)) if abs(d[i]-d[i-1])>8]
    print(k,len(x),dd)
