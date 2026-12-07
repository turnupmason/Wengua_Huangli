import re,sys,io,os
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
src=open('../out/full/k11-15.txt',encoding='utf-8').read().split('\n')
def line(n): return src[n-494]
parts=['p11.md','p12.md','p13a.md','p13b.md','p14.md','p15a.md','p15b.md']
body=''.join(open(p,encoding='utf-8').read() for p in parts)
cn={11:'十一',12:'十二',13:'十三',14:'十四',15:'十五'}
def vol(a): return 11 if a<556 else 12 if a<581 else 13 if a<661 else 14 if a<684 else 15
cov=[];chk=[];vt={};T=[0,0,0]
for s in re.split(r'\n(?=### )',body):
    m=re.match(r'### (.+?)（全文行 (\d+)–(\d+)）',s)
    if not m: continue
    a,b=int(m.group(2)),int(m.group(3))
    rows=0
    for r in s.split('\n'):
        mm=re.match(r'\| (\d+)(?:–(\d+))? \| (\d{3})',r)
        if mm: rows+=(int(mm.group(2))-int(mm.group(1))+1) if mm.group(2) else 1
    q=s.count('存疑')
    y=sum(line(n).count('曰') for n in range(a,b+1))
    v=vol(a); d=vt.setdefault(v,[0,0,0]); d[0]+=1; d[1]+=rows; d[2]+=q
    T[0]+=1;T[1]+=rows;T[2]+=q
    st='已录' if q==0 else f'已录；存疑 {q} 处'
    cov.append(f'| {cn[v]} | {m.group(1)} | {a}–{b} | {rows} | {st} |')
    chk.append((m.group(1),y,rows))
hdr='''# B031《开元占经》卷十一至卷十五 · 逐条录
> 唐 瞿昙悉达撰；交付本 开元占经.docx（四库本简体无标点）。2026-12-06 Claude 逐条录入；行号为全文行号（主稿 docs/knowledge/tianwen/B031-开元占经.md 的覆盖表同此行号）。

体例：每个"某某曰"占一行，同一家连说几事拆行；"又曰／一曰／又占曰"各占一行，出处写"某某·一曰""某某又曰"，承上而无新署名的分句写"某某（续）"。小注写"小注"，小注中的史例写"小注·史例（朝代年号）"。月行度、月生刺逐日、太白与月间距、正月逐日晕、八节月晕等数值另列表，表中各档计入该小节条数。原文只在术语或短句上加引号；讹字、脱文、义不明处在该行写"存疑：……"。
'''
out=[hdr,'## 覆盖清单','| 卷 | 小节 | 全文行 | 条数 | 状态 |','|---|---|---|---|---|']+cov
out.append(f'| 合计 | {T[0]} 小节 | 494–784 | {T[1]} | 存疑 {T[2]} 处 |')
out.append('\n各卷：'+'；'.join(f'卷{cn[v]} {d[0]} 小节 {d[1]} 条（存疑 {d[2]}）' for v,d in sorted(vt.items()))+'。')
out.append('\n自查（2026-12-06）：逐小节统计原文"曰"字数与本录条数。条数少于"曰"字数的四节（月犯房、月犯毕、月犯井、月犯鬼）已逐个核对，差额均为小注史例内部的"占曰／一曰／诏曰／谥曰"等，史例已整条录入；"去房三尺曰近五尺曰远"为定义语，已并入该条。条数多于"曰"字数的小节，是因同一家连说几事拆行、无署名正文（月行度）与数值表逐档计数。')
out.append('\n'+body)
p='D:/Wengua_Huangli/.claude/worktrees/book-lisuan-0c6dd3/docs/knowledge/tianwen/B031-开元占经/卷11-15.md'
os.makedirs(os.path.dirname(p),exist_ok=True)
open(p,'w',encoding='utf-8',newline='\n').write('\n'.join(out))
print(T, {v:d for v,d in vt.items()})
for n,y,r in chk:
    if r<y: print('LOW',n,y,r)
