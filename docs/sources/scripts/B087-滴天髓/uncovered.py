import json,os,re,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from t2s import t2s
S=os.path.dirname(os.path.abspath(__file__))
A=json.load(open(os.path.join(S,'align.json'),encoding='utf8'))
raw=open(os.path.join(S,'txt','B087-pdf.txt'),encoding='utf8').read()
E=[];EP=[];cur=''
for line in raw.splitlines():
    m=re.match(r'=== (p\d{3}) ===',line)
    if m: cur=m[1]; continue
    for ch in t2s(line):
        if '一'<=ch<='鿿': E.append(ch); EP.append(cur)
E=''.join(E)
cov=[0]*len(E)
for r in A['pages']:
    if 'e_start' in r:
        for k in range(r['e_start'],r['e_end']): cov[k]=r['page']
    for s,t in r.get('e_unmatched',[]):
        for k in range(s,s+len(t)): cov[k]=0
k=0;out=[]
while k<len(E):
    if cov[k]==0:
        j=k
        while j<len(E) and cov[j]==0: j+=1
        if j-k>=int(sys.argv[1]): out.append((k,j))
        k=j
    else: k+=1
for a,b in out:
    prev=next((cov[x] for x in range(a-1,-1,-1) if cov[x]),0)
    print(f'{EP[a]} len={b-a} after_scan_p{prev}: {E[a:b][:90]}')
print(len(out),sum(b-a for a,b in out))
