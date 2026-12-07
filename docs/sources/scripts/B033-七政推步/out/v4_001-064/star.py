# star.py: reads stars.txt -> appends star fragments to data.txt (as #RAW rows)
# stars.txt lines:  #P page ; notes   then   原文名|g.d.m|南/北|d.m|等第原文|宿次
import re
cn={'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10}
def num(s):
    if not s: return ''
    if s=='十': return 10
    if '十' in s:
        a,b=s.split('十'); return (cn[a] if a else 1)*10+(cn[b] if b else 0)
    return cn[s]
def lon(t):
    if t=='?' or not t: return t
    g,d,m=t.split('.'); return f'{g}宮{d}度{m}分'
def lat(t):
    if t=='?' or not t: return t
    d,m=t.split('.'); return f'{d}度{m}分'
COLS="像星(原文)|像|星號|經度|緯向|緯度|等(數)|等第(原文)|宿次"
out=[]
for line in open('stars.txt',encoding='utf8'):
    line=line.rstrip('\n')
    if not line.strip(): continue
    if line.startswith('#P '):
        pg,notes=line[3:].split(' ; ',1)
        out.append(f"#T page={pg} ; title=黃道南北各像內外星經緯度立成 ; part={'start' if pg=='55' else 'continued'} ; notes={notes}")
        out.append("#C "+COLS); continue
    nm,lo,dr,la,mg,xiu=line.split('|')
    m=re.match(r'(.+?)內第(.+)星$',nm)
    xiang,no=(m.group(1),str(num(m.group(2)))) if m else (nm,'')
    mm=re.search(r'第(.)等',mg); mag=str(cn[mm.group(1)]) if mm else ''
    out.append('#RAW '+'|'.join([nm,xiang,no,lon(lo),dr,lat(la),mag,mg,xiu]))
open('stars_data.txt','w',encoding='utf8').write('\n'.join(out)+'\n')
print(len([o for o in out if o.startswith('#RAW')]),'stars')
