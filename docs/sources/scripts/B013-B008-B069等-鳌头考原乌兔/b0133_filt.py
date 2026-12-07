import sys,re
GZ=set('甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥')
NUM=set('正一二三四五六七八九十冬腊初廿卅、，；： （）()→—0123456789外小字吉凶日月春夏秋冬年')
src=open(sys.argv[1],encoding='utf-8').read().split('\n')
a,b=int(sys.argv[2]),int(sys.argv[3])
out=[]
for ln in src[a-1:b]:
    s=re.sub(r'^\s*[-*|]+\s*','',ln)
    s=re.sub(r'\*\*','',s)
    core=[c for c in s if not c.isspace()]
    if not core: continue
    gz=sum(c in GZ for c in core); num=sum(c in NUM for c in core)
    # drop lines that are mostly ganzhi lists
    if len(core)>12 and (gz+num)/len(core)>0.85: 
        # keep label prefix only
        m=re.match(r'^([^甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]{0,14})',s)
        out.append('  ['+(m.group(1).strip() if m else '')+' …表/日列]')
        continue
    out.append(ln)
sys.stdout.write('\n'.join(out))
