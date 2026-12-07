# RA consistency of 中星 in j12-13v_gl.txt (image transcription); emendations optional via argv 'read'
import math,re,sys,statistics as st
N={'初':0,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9}
def num(s):
    if s in('',None): return 0
    if s=='十': return 10
    if '十' in s:
        a,b=s.split('十'); return (N[a] if a else 1)*10+(N[b] if b else 0)
    return N[s]
ZH='子丑寅卯辰巳午未申酉戌亥'
def tmin(t):
    m=re.fullmatch(r'(.)(初|正)(.*?)刻(?:(.+)分)?',t)
    if not m: return None
    i=ZH.index(m[1]); h=2*i-(1 if m[2]=='初' else 0)
    v=h*60+num(m[3])*15+num(m[4] or '')
    return v%1440
def off(s):
    m=re.fullmatch(r'(.+?)偏(东|西)(?:(.+?)度)?(?:(.+?)分)?',s)
    if not m: return None,None
    d=num(m[3] or '')+num(m[4] or '')/60
    return m[1],(d if m[2]=='东' else -d)
GONG='戌酉申未午巳辰卯寅丑子亥'
def lam(lab):
    m=re.search(r'(.)宫(初|\d+)度',lab); return GONG.index(m[1])*30+(0 if m[2]=='初' else int(m[2]))
EPS=math.radians(23+29/60+30/3600)
def ra_sun(l):
    l=math.radians(l); return math.degrees(math.atan2(math.cos(EPS)*math.sin(l),math.cos(l)))%360
K=['昏刻','一更','二更','三更','四更','五更','攒点','旦刻']
rows=[]
for l in open(sys.argv[1] if len(sys.argv)>1 else 'j12-13v_gl.txt',encoding='utf-8'):
    l=l.strip()
    if not l or l[0]=='#': continue
    body=l.split('@')[0]; f=body.split('|')
    rows.append((f[0],f[1:]))
stars={}
bad=[]
for lab,cells in rows:
    L=lam(lab); rs=ra_sun(L)
    for k,c in zip(K,cells):
        t,s=c.split('/'); tm=tmin(t); nm,o=off(s)
        if tm is None or o is None: bad.append((lab,k,c)); continue
        ha=(tm-720)/4.0
        ra=(rs+ha+o)%360
        stars.setdefault(nm,[]).append((ra,lab,k,s))
out=[]
for nm,v in sorted(stars.items(),key=lambda x:-len(x[1])):
    ras=[r for r,*_ in v]; ref=ras[0]
    adj=[((r-ref+180)%360)-180 for r in ras]; med=st.median(adj)
    for (r,lab,k,s),a in zip(v,adj):
        dev=a-med
        if abs(dev)>0.05: out.append(f'{nm} {lab} {k} {s} dev={dev:+.2f}° n={len(v)}')
print('unparsed:',bad)
print('\n'.join(out))
