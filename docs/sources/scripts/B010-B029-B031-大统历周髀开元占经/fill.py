import re,sys
srcp,mdp=sys.argv[1],sys.argv[2]
src=open(srcp,encoding='utf-8-sig').read().split('\n')
md=open(mdp,encoding='utf-8').read()
secs=[];cur=None;vol=None
volname={'二十六':'二十六','二十七':'二十七','二十八':'二十八'}
for l in md.split('\n'):
    m=re.match(r'## 卷(二十[六七八])',l)
    if m: vol=m.group(1); cur=None; continue
    if l.startswith('## '): cur=None
    m=re.match(r'### (\S+)（全文行 (\d+)–(\d+)）',l)
    if m: cur=[vol,m.group(1),int(m.group(2)),int(m.group(3)),0,0]; secs.append(cur); continue
    if cur and re.match(r'\| \d+ \|',l):
        cur[4]+=1; cur[5]+=l.count('存疑')
def st(q): return '已录' if q==0 else f'已录；存疑 {q} 处'
# rebuild whole coverage table
rows=['| 卷 | 小节 | 全文行 | 条数 | 状态 |','|---|---|---|---|---|']
for v,n,a,b,r,q in secs: rows.append(f'| {v} | {n} | {a}–{b} | {r} | {st(q)} |')
md=re.sub(r'\| 卷 \| 小节 \|.*?<!--TABLE28-->','\n'.join(rows),md,flags=re.S)
# self check
sc=['用脚本逐小节统计原文「曰」字（含小注内「占曰」「志曰」、巫咸「命曰」等）与「一曰」，与本稿行数对照。「一曰」是同条异说，并入同行，故以「曰−一曰」为主要对照数。','','| 卷 | 小节 | 原文「曰」 | 其中「一曰」 | 曰−一曰 | 小注〈〉 | 本稿行数 | 对照 |','|---|---|---|---|---|---|---|---|']
tot=[0,0,0]
for v,n,a,b,r,q in secs:
    t=''.join(src[a-1099:b-1098]); y=t.count('曰'); y1=t.count('一曰'); k=t.count('〈')
    d=y-y1
    note='行数≥曰数' if r>=d else '见说明'
    sc.append(f'| {v} | {n} | {y} | {y1} | {d} | {k} | {r} | {note} |')
    tot[0]+=y;tot[1]+=y1;tot[2]+=r
sc.append('')
vols={}
for v,n,a,b,r,q in secs:
    x=vols.setdefault(v,[0,0,0]); x[0]+=1; x[1]+=r; x[2]+=q
sc.append('合计：'+'；'.join(f'卷{v} {x[0]} 小节 {x[1]} 行，存疑 {x[2]} 处' for v,x in vols.items())+f'；总计 {len(secs)} 小节 {tot[2]} 行，存疑 {sum(s[5] for s in secs)} 处。')
md=md.replace('<!--SELFCHECK-->','\n'.join(sc))
open(mdp,'w',encoding='utf-8',newline='\n').write(md)
for l in sc:
    if '见说明' in l: print(l)
print(sc[-1])
