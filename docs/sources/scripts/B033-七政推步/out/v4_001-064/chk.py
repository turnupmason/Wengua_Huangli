# print column series (in minutes) and second differences flags for numeric d.m tables in data.txt for given page
import sys,re
pg=sys.argv[1]; on=False; rows=[]
for line in open('data.txt',encoding='utf8'):
    if line.startswith('#T '): on=('page='+pg+' ' in line+' ' or 'page='+pg+' ;' in line)
    elif on and not line.startswith('#') and '|' in line: rows.append(line.split('|',1)[1].split())
def v(t):
    p=t.split('.')
    try: return int(p[0])*60+int(p[1]) + (int(p[2])/60 if len(p)>2 else 0)
    except: return None
if not rows: sys.exit()
for c in range(len(rows[0])):
    s=[v(r[c]) if c<len(r) else None for r in rows]
    d=[None if a is None or b is None else b-a for a,b in zip(s,s[1:])]
    dd=[None if a is None or b is None else b-a for a,b in zip(d,d[1:])]
    flag=[i+1 for i,x in enumerate(dd) if x is not None and abs(x)>int(sys.argv[2] if len(sys.argv)>2 else 6)]
    print('col',c+1,'d=',d,'FLAG rows',flag if flag else '')
