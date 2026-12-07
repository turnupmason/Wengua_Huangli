import sys,re
sys.stdout.reconfigure(encoding="utf-8")
src,dst=sys.argv[1],sys.argv[2]
t=open(src,encoding='utf8').read()
t=re.sub(r'[\u3000 ]{2,}','\n',t)
lines=[l.strip() for l in t.split('\n') if l.strip()]
# wrap very long lines at 。 to ~300 chars
out=[]
for l in lines:
    while len(l)>400:
        i=l.rfind('。',0,400)
        if i<50: i=400
        out.append(l[:i+1]); l=l[i+1:]
    if l: out.append(l)
open(dst,'w',encoding='utf8').write('\n'.join(out))
print(dst,len(out))
