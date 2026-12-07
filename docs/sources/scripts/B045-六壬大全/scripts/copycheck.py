import re,sys,glob,os
S=sys.argv[1]
src={}
for l in open(S+'/b045.txt',encoding='utf-8'):
    n,t=l.rstrip('\n').split('\t',1); src[int(n)]=t
K=20
tot=0; out={}
for f in sorted(glob.glob(S+'/notes2/p*.md')):
    bad=[]
    for line in open(f,encoding='utf-8'):
        m=re.match(r'^\|\s*(\d{1,4})(?:\s*[–\-~～]\s*(\d{1,4}))?\s*\|(.*)$',line)
        if not m: continue
        a=int(m[1]); b=int(m[2]) if m[2] else a
        if 2265<=a<=2653 or 178<=a<=487: continue  # 州县清单、逐月表名录：数据
        s=''.join(src.get(i,'') for i in range(a,b+1))
        row=m[3]
        for i in range(0,max(0,len(row)-K)):
            if row[i:i+K] in s: bad.append(a); break
    out[os.path.basename(f)]=bad; tot+=len(bad)
    print(os.path.basename(f),len(bad),bad[:15])
print('total',tot)
