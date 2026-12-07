import json, sys, re
S=sys.argv[1]; OUT=sys.argv[2]
Z='子丑寅卯辰巳午未申酉戌亥'; G='甲乙丙丁戊己庚辛壬癸'
L={}
for l in open(S+'/b045.txt',encoding='utf-8'):
    n,t=l.rstrip('\n').split('\t',1); L[int(n)]=t.translate(str.maketrans('徳竒鳯逰','德奇凤游'))
raw=json.load(open(S+'/shensha_raw.json',encoding='utf-8'))
T=raw['table']; ms=list(T)
def seq(start,step,n=12): i=Z.index(start); return [Z[(i+step*k)%12] for k in range(n)]
def season(a,b,c,d): return [a]*3+[b]*3+[c]*3+[d]*3
fix=str.maketrans({'己':'巳','已':'巳','夘':'卯','戍':'戌'})
# ---- 岁神煞（段28–43，按太岁支 子…亥）
sui={}
for n in range(29,45):
    t=L[n]; m=re.match(r'^(\S+?)\s+(.*)$',t)
    if not m: continue
    nm,spec=m[1],m[2]
    v=re.sub(r'[^子丑寅卯辰巳己已午未申酉戌亥]','',spec.split('即')[0].split('岁建')[0].split('占')[0]).translate(fix)
    sui[nm]={'段':n,'原文':spec,'按太岁子至亥':list(v) if len(v)==12 else None}
for nm,st in [('丧门',2),('吊客',-2),('岁墓',-5),('岁宅',5),('病符',-1),('岁虎',-4)]:
    sui[nm]['按太岁子至亥']=seq('子',1) and [Z[(k+st)%12] for k in range(12)]
sui['岁刑']['注']='段30 首格作「卯」，次格作「戌」（应为丑刑戌），第三格「己」作巳'
sui['将军']['注']='段29 歌：亥子丑年酉，三年一移顺行仲神（寅卯辰年子、巳午未年卯、申酉戌年午）'
sui_song={'段':27,'规则':{
 '岁破/大耗':'太岁对冲','小耗/死符':'岁前五辰','病符':'岁后一辰','太阴/吊客':'岁后二辰','白虎(岁虎)':'岁后四辰',
 '丧门':'岁前二辰','官符/畜官':'岁前四辰','力士':'太岁前维（四维）','蚕室':'力士对冲','奏书':'太岁后维','博士':'奏书对冲',
 '五鬼':'子年辰，逆行','黄幡':'太岁三合墓库','豹尾':'黄幡对冲','金神':'随年干，取纳音金位','伏兵/大祸':'三合中神对冲的两旁',
 '将军':'亥子丑年酉，三年一移顺仲神','岁墓':'岁后五位（原注子年见未）','岁宅':'岁前五位','岁德':'即岁君，阴年从阳（巳年见甲之例，原文如此）','岁合':'甲年见己'}}
# ---- 十干神煞（段46–62）
gan={}
for n in range(47,60):
    t=L[n]; nm,spec=t.split(None,1)
    v=re.sub(r'[^子丑寅卯辰巳己已午未申酉戌亥]','',spec.split('日前')[0])
    vv=list(v.translate(fix))
    gan[nm]={'段':n,'原文':spec,'按日干甲至癸':vv if len(vv)==10 else None}
gan['日德']['注']='原文第六、八、十格作「寅、己、已」，依通行日德（甲寅乙申丙巳丁亥戊巳己寅庚申辛巳壬亥癸巳）己／已应作巳'
gan['羊刃']['注']='原注「日前一位」即禄前一位'
gan['三奇']={'段':[60,61,62],'原文':'乙丙丁；甲戊庚；辛壬癸'}
# ---- 十二支神煞（段64–76，按日支 子至亥）
zhi={}
for n in range(65,75):
    t=L[n]; nm,spec=t.split(None,1)
    v=re.sub(r'[^子丑寅卯辰巳己已午未申酉戌亥]','',spec.split('支前')[0].split('即')[0])
    vv=list(v.translate(fix))
    zhi[nm]={'段':n,'原文':spec,'按日支子至亥':vv if len(vv)==12 else None}
zhi['支害']['注']='原文第二格（丑）作「子」，依六害丑午应作午；数据已改'
zhi['支害']['按日支子至亥'][1]='午'
zhi['支冲']['按日支子至亥']=seq('午',1)
zhi['收魂']={'段':74,'原文':'凡墓神为玄武皆是'}
zhi['马倒']={'段':75,'原文':'驿马前一位'}
zhi['十二神煞歌']={'段':76,'原文':'劫杀灾杀岁杀、天杀月杀地杀、亡神将星扳鞍、驿马六厄华盖（按三合局排）'}
# ---- 月神煞（段79–176，正月至十二月；正月=寅月）
over={
 '天巫':('辰顺十二',seq('辰',1)),'雌虎':('酉逆十二（原文与地医同条，表中雌虎实为辰顺）',seq('酉',-1)),'地医':('同雌虎条：酉逆十二',seq('酉',-1)),
 '喝散':('巳夏申秋亥（缺「春」「冬」字）',season('巳','申','亥','寅')),'天煞':('正月丑逆行四季',seq('丑',-3)),
 '小时':('即月建',seq('寅',1)),'血忌':('丑未寅申卯酉辰戌巳亥（原文只十格，缺十一、十二月午、子）',list('丑未寅申卯酉辰戌巳亥午子')),
 '五盗':('卯子酉午（三轮）',list('卯子酉午')*3),'咸池':('同五盗',list('卯子酉午')*3),'火烛':('正月起巳顺数',seq('巳',1)),
 '天机':('正月起丑逆数',seq('丑',-1)),'丧魄':('未辰丑戌周而复始',list('未辰丑戌')*3),
 '飞廉':('巳午未申酉辰亥子丑寅卯（原文只十一格，脱首格；依逐月表补正月戌）',list('戌巳午未申酉辰亥子丑寅卯')),
 '月破':('亥午丑申卯戌巳子未寅酉辰（＝月建之六破；逐月表另用月建对冲）',list('亥午丑申卯戌巳子未寅酉辰')),
 '月合':('辛巳丁乙三轮（「巳」当作「己」，即月德合）',list('辛己丁乙')*3),
 '天德':('丁坤壬辛亥甲癸寅丙乙己庚（亥=乾、寅=艮、己当作巽〔寄巳〕）',list('丁坤壬辛乾甲癸艮丙乙巽庚')),
 '月德':('巳寅亥申三轮（＝丙甲壬庚之寄宫）',list('巳寅亥申')*3),
 '日盗':('甲己子、乙庚亥、丙辛卯、丁壬申、戊癸巳（按日干，不按月）',None),
 '旬盗':('旬前一辰（按旬，不按月）',None),'福星':('按日干，见十干神煞',None),'转煞':('段111 只有名，无排法',None),
}
month={}
for nm,r in raw['rules'].items():
    if nm in ('丑戊',): continue
    if nm in over: spec,v=over[nm]
    else: spec,v=r['原式'],r['正月起']
    v=[x.translate(fix) if len(x)==1 else x for x in v] if v else None
    month[nm]={'段':r['段'],'原文排法':spec,'正月至十二月':v}
for nm in over:
    if nm not in month: month[nm]={'段':None,'原文排法':over[nm][0],'正月至十二月':over[nm][1]}
month['天德']['段']=79; month['雌虎']['段']=109; month['地医']['段']=109
# 逐月表反查
def tablerow(nm): return [''.join(z for z in Z if nm in T[m][z]) or None for m in ms]
for nm,r in month.items():
    row=tablerow(nm); r['逐月表']=row
    v=r['正月至十二月']
    if not any(row): r['核对']='逐月表未列'; continue
    if not v: r['核对']='—'; continue
    JI=dict(zip('甲乙丙丁戊己庚辛壬癸乾坤艮巽','寅辰巳未巳未申戌亥丑亥申寅巳'))
    vz=[JI.get(x,x) for x in v]
    bad=[f'{ms[i]}式{v[i]}表{row[i] or "无"}' for i in range(12) if vz[i] in Z and row[i]!=vz[i]]
    if sum(1 for x in row if x)<=1: r['核对']='逐月表只在一个月列出'; continue
    if nm=='月破': r['核对']='逐月表的月破＝月建对冲（申酉戌…），与本条「月建六破」不同；本条与「月冲」条（申顺十二）分列'; continue
    real=[b for b in bad if not b.startswith('八月') and not b.endswith('表无') and not (row[ms.index(b.split('式')[0])] or '').count(vz[ms.index(b.split('式')[0])])]
    if bad and not real: r['核对']='一致（逐月表有缺漏或八月错行：'+'；'.join(bad)+'）'; continue
    if real: r['核对']='不同：'+'；'.join(bad); continue
    r['核对']='一致' if not bad else ('八月错行外一致' if all(b.startswith('八月') for b in bad) else '；'.join(bad))
# 只见于逐月表的名目
allnames=sorted({x for m in ms for z in Z for x in T[m][z]})
only={nm:tablerow(nm) for nm in allnames if nm not in month}
cross=['受死','往亡','血忌','血支','月厌','天德','月德','天赦','天喜','天医','飞廉','天转','地转','月破','大耗','小耗','天火','四废','月煞','天罡','河魁','劫煞','灾煞','天贼','天盗','死神','死气','月刑','月害','天狱','游祸','归忌']
summary={}
for nm,r in month.items():
    k=r['核对'].split('：')[0].split('（')[0]; summary.setdefault(k,[]).append(nm)
out={'核对汇总':summary,
 '_说明':'《六壬大全》卷一神煞表机读版（台账 B045）。AI 整理，未经人工审定。段号=交付 docx 段落序号（0 起）。月神煞「正月」指寅月（节气月）。巳/己/已、卯/夘、戌/戍 已按上下文规范为巳、卯、戌；原文保留在「原文」字段。逐月表=段178–487 按月逐支列神煞的大表，其中八月表有错行（段365–366 重复一行），八月数据不可靠。',
 '来源':{'文件':'六壬大全.docx','sha256':'35e5ae728e7664d0e71d1de6d00dfbb49609ce0f05cfada79fcf76dfb849d0f1'},
 '岁神煞歌':sui_song,'岁神煞表':sui,'十干神煞':gan,'十二支神煞':zhi,
 '月神煞':month,'仅见于逐月表的名目':only,
 '择日交叉':{k:month[k] for k in cross if k in month},
 '逐月表原样':T,
}
json.dump(out,open(OUT,'w',encoding='utf-8'),ensure_ascii=False,indent=1)
print('month',len(month),'only',len(only))
for k in cross:
    if k in month: print(k, ''.join(month[k]['正月至十二月'] or ['?']) if month[k]['正月至十二月'] else '-', month[k]['核对'])
