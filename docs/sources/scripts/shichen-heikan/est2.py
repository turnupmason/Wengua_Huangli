exec(open('est.py',encoding='utf-8').read().split("cal=json.load")[0])
QIS=['雨水','春分','谷雨','小满','夏至','大暑','处暑','秋分','霜降','小雪','冬至','大寒']
cnt=collections.Counter()
for qi in QIS:
    for gz in JZ:
        for h,d,v,good,bad,tm in current(gz,qi):
            if tm:
                cnt['登天门']+=1
                if bad: cnt['登天门且有凶神']+=1
                if '破' in bad: cnt['  其中时破']+=1
                if '五不遇' in bad: cnt['  其中五不遇']+=1
                if d not in HUANG: cnt['登天门落黑道']+=1
print(cnt)
# S2: three votes + 宗镜只取 冲月建 封顶次吉, 冲太岁只提醒
cal=json.load(open('cal.json',encoding='utf-8'))
def tier3(v,tm,hard):
    y=v.count('宜'); n=v.count('忌')
    if tm: return '次吉' if hard else '大吉'
    if n==0 and y==3: return '大吉'
    if n==0 and y>=1: return '吉'
    if y>n: return '次吉'
    if y==n==0: return '平'
    return '凶'
T=collections.Counter(); D=collections.Counter(); ex=[]
for c in cal:
    gz=c['gz']; cur=current(gz,c['qi']); mz='亥' if c['date']<'2026-12-07' else '子'
    for i,h in enumerate(ZHI):
        v=[v_xieji(gz,i,cur),v_quxian(gz,i),v_aotou(gz,i)]
        t=tier3(v,cur[i][5],[x for x in cur[i][4] if x in('破','五不遇')])
        if chong(h,mz) and t in('大吉','吉'): t='次吉'
        T[(cur[i][2],t)]+=1; D[t]+=1
        if cur[i][2]!=t and len(ex)<400: ex.append((c['date'],gz,h,cur[i][1],cur[i][2],t,''.join(v)))
print('S2 分布',D); print(sorted(T.items(),key=lambda x:-x[1]))
for e in ex:
    if e[0][8:] in('01','16','22'): print(e)
