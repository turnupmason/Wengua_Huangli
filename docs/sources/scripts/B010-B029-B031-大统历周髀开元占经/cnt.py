import re,sys
src=open(sys.argv[1],encoding='utf-8-sig').read().split('\n')
md=open(sys.argv[2],encoding='utf-8').read().split('\n')
# sections in md
secs=[];cur=None
for l in md:
    m=re.match(r'### (\S+)（全文行 (\d+)–(\d+)）',l)
    if m: cur=[m.group(1),int(m.group(2)),int(m.group(3)),0,0]; secs.append(cur); continue
    if l.startswith('## '): cur=None
    if cur and re.match(r'\| \d+ \|',l):
        cur[3]+=1; cur[4]+=l.count('存疑')
for name,a,b,rows,q in secs:
    txt=''.join(src[a-1098-1:b-1098])
    y=txt.count('曰'); y1=txt.count('一曰'); notes=txt.count('〈')
    print(f"{name}\t{a}–{b}\t曰{y}\t一曰{y1}\t曰-一曰{y-y1}\t注{notes}\t录{rows}\t存疑{q}")
print(len(secs), sum(s[3] for s in secs), sum(s[4] for s in secs))
