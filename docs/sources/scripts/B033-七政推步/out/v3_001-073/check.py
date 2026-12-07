import re
lines=open('data.txt',encoding='utf-8').read().splitlines()
# collect per table: list of (page,label,vals) grouped by column-set (宮 group)
tables={};order=[];title=None;gi=-1;raw=False
for ln in lines:
    if ln.startswith('@ '):
        _,p,t,part=ln.split(' ');page=int(p)
        if t!=title: title=t; gi=-1; tables[t]=[]
    elif ln.startswith('#C'): gi+=1; tables[title].append([])
    elif ln.startswith('#'): pass
    elif ln.strip():
        lab,v=ln.split(':',1); tables[title][gi].append((page,lab,v.split()))
def parse_dm(cells):
    # returns list of minutes, reconstructing implied degree; flag when '?' present
    out=[];deg=None;prevm=None
    for c in cells:
        if c in('(空)',) : out.append(None); continue
        if '?' in c: out.append(None); 
        if '?' in c:
            if 'd' in c: deg=int(c.split('d')[0])
            continue
        if 'd' in c: d,m=c.split('d'); deg=int(d); m=int(m)
        else: m=int(c)
        out.append(deg*60+m if deg is not None else m)
    return out
def parse_dms(c):
    d=re.search(r'(\d+)度',c); m=re.search(r'(\d+)分',c); s=re.search(r'(\d+)秒',c)
    return (int(d.group(1)) if d else None, int(m.group(1)), int(s.group(1)))
for t,groups in tables.items():
    print('==',t)
    if t.startswith('太陰'):
        for g,rows in enumerate(groups):
            for k in (0,2,4):
                deg=None;secs=[]
                for p,lab,v in rows:
                    d,m,s=parse_dms(v[k]); deg=d if d is not None else deg; secs.append(((deg or 0)*60+m)*60+s)
                adds=[parse_dms(v[k+1]) for p,lab,v in rows]; adds=[(m*60+s) for d,m,s in adds]
                for i in range(len(rows)-1):
                    diff=abs(secs[i+1]-secs[i])
                    if diff!=adds[i]: print(f' g{g} col{k} row {rows[i][1]} p{rows[i][0]}: lat {secs[i]}->{secs[i+1]} diff {diff//60}m{diff%60}s vs printed {adds[i]//60}m{adds[i]%60}s')
                # degree rollover suspicion
                for i in range(1,len(secs)-1):
                    if abs(secs[i+1]-2*secs[i]+secs[i-1])>40: print(f'  g{g} col{k} 2nd-diff outlier at {rows[i][1]} p{rows[i][0]}: {secs[i-1]},{secs[i]},{secs[i+1]}')
        continue
    # planet tables: 3 宮 per group, each 3 cols: 差, 分, (比敷/遠近)
    for g,rows in enumerate(groups):
        for q in range(3):
            A=parse_dm([v[q*3] for p,lab,v in rows]); B=parse_dm([v[q*3+1] for p,lab,v in rows]); C=parse_dm([v[q*3+2] for p,lab,v in rows])
            for i in range(len(rows)-1):
                if None in (A[i],A[i+1],B[i]): continue
                d=abs(A[i+1]-A[i])
                if d!=B[i]: print(f' g{g} 宮{q} 加減差 row {rows[i][1]} p{rows[i][0]}: {A[i]}->{A[i+1]} diff {d} vs 加減分 {B[i]}')
            for i in range(1,len(rows)-1):
                if None in (C[i-1],C[i],C[i+1]): continue
                sd=C[i+1]-2*C[i]+C[i-1]
                if abs(sd)>3: print(f' g{g} 宮{q} col3 2nd-diff {sd} at {rows[i][1]} p{rows[i][0]}: {C[i-1]},{C[i]},{C[i+1]}')
            for i in range(1,len(rows)-1):
                if None in (A[i-1],A[i],A[i+1]): continue
                sd=A[i+1]-2*A[i]+A[i-1]
                if abs(sd)>4: print(f' g{g} 宮{q} 加減差 2nd-diff {sd} at {rows[i][1]} p{rows[i][0]}: {A[i-1]},{A[i]},{A[i+1]}')
