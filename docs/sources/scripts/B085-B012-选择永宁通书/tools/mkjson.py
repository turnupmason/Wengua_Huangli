import re, json, sys
S=sys.argv[1]
md=open(S+'/notes/E-p161-211.md',encoding='utf-8').read()
out=[]; pdf=None
BR='子丑寅卯辰巳午未申酉戌亥'
for line in md.splitlines():
    m=re.match(r'## p(\d+)',line)
    if m: pdf=int(m.group(1))
    m=re.match(r'- (..)·(.)：(.*)$',line)
    if not m or pdf is None or pdf>181: continue
    day,hour,rest=m.groups()
    items=[];notes=[];dao=None
    # split on ； not inside parentheses
    depth=0;buf='';parts=[]
    for ch in rest:
        if ch in '（(':depth+=1
        if ch in '）)':depth-=1
        if ch=='；' and depth==0: parts.append(buf);buf=''
        else: buf+=ch
    parts.append(buf)
    for p in parts:
        p=p.strip()
        nm=re.match(r'^([^（]*)(（(.*)）)?$',p)
        name=nm.group(1).strip() if nm else p
        if nm and nm.group(3): notes.append(name+'：'+nm.group(3))
        if dao is None and (name.endswith('黄道') or name.endswith('黑道')): dao=name; continue
        items.append(name)
    out.append({"pdf":pdf,"book":pdf-5,"day":day,"hour":hour,"hour_index":BR.index(hour),"dao":dao,"dao_type":("黄" if dao and dao.endswith('黄道') else "黑"),"items":items,"note":"；".join(notes)})
with open(S+'/notes/E-shi.jsonl','w',encoding='utf-8') as f:
    for o in out: f.write(json.dumps(o,ensure_ascii=False)+'\n')
days=sorted(set(o['day'] for o in out),key=lambda d:[o['day'] for o in out].index(d))
print(len(out),'rows',len(days),'days')
from collections import Counter
c=Counter(o['day'] for o in out); print([d for d,n in c.items() if n!=12])
# sanity: 60 jiazi order
G='甲乙丙丁戊己庚辛壬癸'
jz=[G[i%10]+BR[i%12] for i in range(60)]
print('missing',[d for d in jz if d not in c]); print('order ok', days==jz)
# check dao matches standard
QL={'子':8,'午':8,'丑':10,'未':10,'寅':0,'申':0,'卯':2,'酉':2,'辰':4,'戌':4,'巳':6,'亥':6}
seq=['青龙','明堂','天刑','朱雀','金匮','天德','白虎','玉堂','天牢','元武','司命','勾陈']
bad=[(o['day'],o['hour'],o['dao']) for o in out if not o['dao'] or not o['dao'].startswith(seq[(o['hour_index']-QL[o['day'][1]])%12])]
print('dao mismatch',bad)
