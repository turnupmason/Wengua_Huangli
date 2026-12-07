import re,sys,glob,os
S=sys.argv[1]; FIX=len(sys.argv)>2
src={}
for l in open(S+'/b045.txt',encoding='utf-8'):
    n,t=l.rstrip('\n').split('\t',1); src[int(n)]=t
GZ=set('甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥、，；：。 加临上下日时将月年正二三四五六七八九十百千0123456789')
def runs(row,s,K=16):
    res=[];i=0
    while i<len(row)-K:
        if row[i:i+K] in s:
            j=i+K
            while j<len(row) and row[i:j+1] in s: j+=1
            res.append((i,j)); i=j
        else: i+=1
    return res
stat={'data':0,'prose':0}
for f in sorted(glob.glob(S+'/notes2/p*.md')):
    lines=open(f,encoding='utf-8').read().split('\n'); ch=0
    for k,line in enumerate(lines):
        m=re.match(r'^\|\s*(\d{1,4})(?:\s*[–\-~～]\s*(\d{1,4}))?\s*\|(.*)$',line)
        if not m: continue
        a=int(m[1]); b=int(m[2]) if m[2] else a
        if 2265<=a<=2653 or 178<=a<=487: continue
        s=''.join(src.get(i,'') for i in range(a,b+1)); row=m[3]
        rs=runs(row,s)
        if not rs: continue
        new=row
        for i,j in reversed(rs):
            seg=row[i:j]
            if sum(c in GZ for c in seg)/len(seg)>0.8: stat['data']+=1; continue
            stat['prose']+=1
            if not FIX and stat['prose']<=12: print(os.path.basename(f)[:3],a,seg)
            if FIX: new=new[:i]+'「'+seg[:12]+'……」'+new[j:]
        if FIX and new!=row: lines[k]=line[:line.index(m[3])]+new; ch+=1
    if FIX: open(f,'w',encoding='utf-8').write('\n'.join(lines)); print(os.path.basename(f),'fixed rows',ch)
print(stat)
