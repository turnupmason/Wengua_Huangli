import re,sys,os
N=sys.argv[1]; OUT=sys.argv[2]
def L(f): return open(os.path.join(N,f),encoding='utf-8').read().split('\n')
n1,n2,n3,n4,n5=[L(f) for f in ['b086-p001-062.md','b086-p063-124.md','b086-p125-186.md','b086-p187-248.md','b086-p249-311.md']]
def demote(lines):
    out=[]
    for x in lines:
        if x.startswith('## （p028'): continue
        if x.startswith('### '): x='#'+x
        elif x.startswith('## '): x='#'+x
        out.append(x)
    return out
up = demote(n1[122:392]) + demote(n2[69:472]) + demote(n3[68:330])
# drop section header lines that are notes-structure
up=[x for x in up if not re.match(r'^### (三、条目笔记|条目详录)',x)]
# 下篇
down=['### 下篇导言与 A–C 部（PDF 169–185）']+[('#'+x if x.startswith('## ') else x) for x in n3[331:440]]
# n4: drop page logs and process headings, convert entries
d4=[]; i=0; body=n4[6:899]; seen_bulu=False
cur=None
for x in body:
    if re.match(r'^p\d{3}',x) and not seen_bulu: continue
    if x.startswith('## 页面日志') or x.startswith('## 【新规则'): continue
    if x.startswith('## 补录'):
        seen_bulu=True; d4.append('\n#### D–H 部补录（转述补充点）'); continue
    m=re.match(r'^## (梦见)?(.+?)｜(.+)$',x)
    if m: cur=f'- **{m.group(2)}**｜p{m.group(3).strip()}：'; continue
    if cur is not None:
        if x.strip()=='' : continue
        d4.append(cur+x.strip()); cur=None; continue
    if x.strip(): d4.append(('- ' if seen_bulu and not x.startswith('-') else '')+x)
if cur: d4.append(cur+'（见本条上下文）')
down+=['\n### D–P 部（PDF 187–248）']+d4
# n5
d5=[]; skip=False
for x in n5[11:563]:
    if x.startswith('## 页日志'): skip=True; continue
    if x.startswith('## '):
        skip=False
        t=x[3:]
        m=re.search(r'PDF (\d+)–(\d+)',t)
        d5.append('\n#### '+( f'PDF {m.group(1)}–{m.group(2)}' if m else t.split('（')[0]))
        continue
    if skip: continue
    d5.append(x)
down+=['\n### P–Z 部（PDF 249–311）']+d5+n5[563:566]
open(os.path.join(OUT,'b086-up.md'),'w',encoding='utf-8').write('\n'.join(up))
open(os.path.join(OUT,'b086-down.md'),'w',encoding='utf-8').write('\n'.join(down))
# page logs
logs=[]
for f,ls in [('p001–062',n1[6:69]),('p063–124',n2[5:68]),('p125–186',n3[4:67])]:
    logs+=['',f'**{f}**','']+[x for x in ls if x.strip() and not x.startswith('#')]
logs+=['','**p187–248**','']+[x for x in n4 if re.match(r'^p\d{3}：',x)][:62]
logs+=['','**p249–311**','']+[x for x in n5 if re.match(r'^-? ?p\d{3}',x)]
open(os.path.join(OUT,'b086-log.md'),'w',encoding='utf-8').write('\n'.join(logs))
heads=[x for x in up if x.startswith('### ')]
open(os.path.join(OUT,'b086-upheads.txt'),'w',encoding='utf-8').write('\n'.join(heads))
