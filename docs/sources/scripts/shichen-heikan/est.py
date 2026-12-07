from rules import *
B=load()
SEQ=['青龙','明堂','天刑','朱雀','金匮','天德','白虎','玉堂','天牢','玄武','司命','勾陈']
QL={'子':'申','午':'申','丑':'戌','未':'戌','寅':'子','申':'子','卯':'寅','酉':'寅','辰':'辰','戌':'辰','巳':'午','亥':'午'}
def dao(dz,h): return SEQ[(ZHI.index(h)-ZHI.index(QL[dz]))%12]
TT=X['贵登天门时_表']['rows']; TCOLS=X['贵登天门时_图']['cols']
FIX={('小满申将','丙'):['',''],('小雪寅将','甲'):['午','子']}
JB=X['日建破合害刑']['rows']; WBY=X['五不遇时']['rows']['五鼠遁所得时辰(笔记者推算)']
XI=X['喜神']['rows']['方/时']; LUX=X['八禄(日禄时)']['rows']['时']
YANG=X['天乙贵人']['rows']['阳贵(昼)']; YIN=X['天乙贵人']['rows']['阴贵(夜)']
def tianmen(g,qi):
    col=[c for c in TCOLS if c.startswith(qi)][0]
    cell=[s.replace('?','') for s in TT[col][GAN.index(g)]]
    return FIX.get((col,g),cell)
def current(gz,qi):
    g,z=gz; gi=GAN.index(g); jian,po,he,hai,xing=JB[z]; dan,xi=tianmen(g,qi); res=[]
    for i,h in enumerate(ZHI):
        good=[];bad=[]; tm=h in (dan,xi)
        if tm: good.append('登天门')
        if h==jian: good.append('建')
        if h==he: good.append('合')
        if h==po: bad.append('破')
        if h==xing: bad.append('刑')
        if h==hai: bad.append('害')
        if h in WBY[gi]: bad.append('五不遇')
        if XI[gi].endswith(h): good.append('喜神')
        if h in (YANG[gi],YIN[gi]): good.append('天乙')
        if h==LUX[gi]: good.append('禄')
        hu=dao(z,h) in HUANG
        v=('次吉' if bad else '大吉' if good else '吉') if (tm or hu) else ('平' if good and not bad else '凶')
        res.append((h,dao(z,h),v,good,bad,tm))
    return res
# ---- family votes
AT={(k[0],k[1]):v for k,v in B['鳌头'].items()}
AT_JI={'天乙','天官','福星','唐符','国印','禄','福德','日仙','月仙','太阳','贵人'}
def v_xieji(gz,i,cur):
    h,d,v,good,bad,tm=cur[i]; good=[x for x in good if x!='登天门']; hu=d in HUANG
    if hu: return '宜' if not bad else '中'
    return '中' if good and not bad else '忌'
def v_quxian(gz,i,variant='图'):
    c=B['选择(臞仙)'][(gz,ZHI[i])]; d=dao_of(c); h=ZHI[i]
    hu=d in HUANG and not (d=='司命' and h in '酉戌亥子丑')
    bad=[x for x in c['xiong'] if x in ('破','害','天罡','河魁')]
    wb = ('五不遇' in c['xiong']) if variant=='图' else wubuyu_gan(gz[0],i)
    if wb: bad.append('五不遇')
    good=[x for x in c['ji'] if not x.startswith('DAO:')]
    if hu: return '宜' if not bad else '中'
    return '中' if good and not bad else '忌'
def v_aotou(gz,i):
    c=AT[(gz,ZHI[i])]; d=dao_of(c); hu=d in HUANG
    names=set(c['ji'])
    ji=any(n in AT_JI or n.startswith('天乙') or '仙' in n and n in('日仙','月仙') for n in names)
    ji = ji or any(n in ('唐符','国印','五符','福德','日仙','月仙','太阳','天官','福星','天乙','禄') for n in names)
    hard=[x for x in c['xiong'] if x in ('破','五不遇')]; soft=[x for x in c['xiong'] if x in ('刑','害')]
    if hard: return '忌'
    if (hu or ji) and not soft: return '宜'
    if not hu and not ji: return '忌'
    return '中'
def v_zongjing(gz,i,mz,yz):
    g,b=zongjing(gz,i); h=ZHI[i]
    if chong(h,mz): b.append('冲月建(大凶)')
    if chong(h,yz): b.append('冲太岁(大凶)')
    if any('大凶' in x for x in b): return '忌',b
    if b and not g: return '忌',b
    if g and not b: return '宜',b
    return '中',b
def tier(votes,tm,hard):
    y=votes.count('宜'); n=votes.count('忌')
    if tm: return '次吉' if hard else '大吉'
    if n==0 and y>=3: return '大吉'
    if n==0 and y>=1: return '吉'
    if y>n: return '次吉'
    if y==n==0: return '平'
    if n>=3 and y==0: return '大凶'
    return '凶'
cal=json.load(open('cal.json',encoding='utf-8'))
def month_zhi(date):  # 交节当天按新月建（1.1.0）
    return '亥' if date<'2026-12-07' else '子'
TOT=collections.Counter(); CH=collections.Counter(); rows=[]
for c in cal:
    gz=c['gz']; qi=c['qi']; cur=current(gz,qi); mz=month_zhi(c['date']); yz='午'
    line=[]
    for i,h in enumerate(ZHI):
        vx=v_xieji(gz,i,cur); vq=v_quxian(gz,i); va=v_aotou(gz,i); vz,zb=v_zongjing(gz,i,mz,yz)
        tm=cur[i][5]; hard=[x for x in cur[i][4] if x in('破','五不遇')]+[x for x in zb if '冲' in x]
        t=tier([vx,vq,va,vz],tm,hard)
        TOT[(cur[i][2],t)]+=1
        line.append((h,cur[i][1],cur[i][2],t,vx+vq+va+vz,zb))
    rows.append((c['date'],gz,qi,line))
json.dump(rows,open('est_rows.json','w',encoding='utf-8'),ensure_ascii=False)
print('现行→合看 （2026-12 共 372 时辰）')
for k,v in sorted(TOT.items(),key=lambda x:-x[1]): print(k,v)
cc=collections.Counter(); nc=collections.Counter()
for _,_,_,l in rows:
    for x in l: cc[x[2]]+=1; nc[x[3]]+=1
print('现行分布',cc); print('合看分布',nc)
for date,gz,qi,l in rows:
    if date[8:] in ('01','07','16','22','26'):
        print('\n',date,gz,qi)
        for h,d,cv,t,vv,zb in l: print('  %s %s 现行%-2s 合看%-2s 票[协纪 臞仙 鳌头 宗镜]=%s %s'%(h,d,cv,t,vv,'；'.join(zb)))
