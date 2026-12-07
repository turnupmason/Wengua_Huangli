import json,re
d=json.load(open(r"D:/Wengua_Huangli/.claude/worktrees/book-bulu-zashu-571670/docs/sources/data/B013-v6-months.json",encoding='utf-8'))
M=d['months']
def has(x,name,exact=True): return any((n==name if exact else name in n) for n in x['xiong'])
print('== 四廢/正四廢 by season')
SIFEI=['庚申辛酉','壬子癸亥','甲寅乙卯','丙午丁巳']; PANG=['庚辛','壬癸','甲乙','丙丁']
for i,m in enumerate(M):
    s=i//3
    zheng=[g for g,x in m['byGanzhi'].items() if has(x,'正四廢')]
    si=[g for g,x in m['byGanzhi'].items() if has(x,'四廢')]
    print(m['month'],'正四廢:',zheng,'| 四廢 gan:',''.join(sorted(set(g[0] for g in si))),'expect 傍',PANG[s],'| 正expect',SIFEI[s], '| 四廢 on 正 days:',[g for g in si if g in SIFEI[s]])
print('== 十惡大敗')
for i,m in enumerate(M):
    for g,x in m['byGanzhi'].items():
        for n in x['xiong']:
            if '十惡' in n: print(m['month'],g,n)
print('== 楊公忌 / 長短星 / 月忌 (lunar day)')
YG={1:[13],2:[11],3:[9],4:[7],5:[5],6:[2,3],7:[1,29],8:[27],9:[25],10:[23],11:[21],12:[19]}
LS={1:[7,21],2:[4,19],3:[1,16],4:[9,25],5:[15,25],6:[10,20],7:[8,22],8:[2,5,18,19],9:[3,4,16,17],10:[1,14],11:[12,22],12:[9,25]}
order=list(M[0]['byLunarDay'].keys())
for i,m in enumerate(M):
    yg=[order.index(k)+1 for k,v in m['byLunarDay'].items() if any('公忌' in n for n in v)]
    ls=[order.index(k)+1 for k,v in m['byLunarDay'].items() if any(n in('長星','短星') or '短星' in n or '長星' in n for n in v)]
    yj=[order.index(k)+1 for k,v in m['byLunarDay'].items() if '月忌' in v]
    long_=[order.index(k)+1 for k,v in m['byLunarDay'].items() if any('長星' in n for n in v)]
    short=[order.index(k)+1 for k,v in m['byLunarDay'].items() if any('短星' in n for n in v)]
    print(m['month'],'楊公',yg,'rule',YG[i+1],'OK' if yg==YG[i+1] else 'DIFF','| 長',long_,'短',short,'rule',LS[i+1],'OK' if sorted(set(ls))==LS[i+1] else 'DIFF','| 月忌',yj)
print('== 重喪 (by 干)')
ZS='甲乙戊丙丁己庚辛戊壬癸己'
for i,m in enumerate(M):
    got=sorted(set(g[0] for g,x in m['byGanzhi'].items() if has(x,'重喪')))
    print(m['month'],''.join(got),'rule',ZS[i],'OK' if got==[ZS[i]] else 'DIFF',[g for g,x in m['byGanzhi'].items() if has(x,'重喪')])
print('== 陰錯/陽錯')
YANG=['甲寅','乙卯','甲辰','丁巳','丙午','丁未','庚申','辛酉','庚戌','癸亥','壬子','癸丑']
YIN=['庚戌','辛酉','庚申','丁未','丙午','丁巳','甲辰','乙卯','甲寅','癸丑','壬子','癸亥']
for i,m in enumerate(M):
    a=[g for g,x in m['byGanzhi'].items() if any('陽錯' in n for n in x['xiong'])]
    b=[g for g,x in m['byGanzhi'].items() if any('陰錯' in n for n in x['xiong'])]
    print(m['month'],'陽錯',a,'rule',YANG[i],'| 陰錯',b,'rule',YIN[i])
print('== 火星')
HX=[set('乙丑 甲戌 癸未 壬辰 辛丑 庚戌 己未'.split()),set('甲子 癸酉 壬午 辛卯 庚子 己酉 戊午'.split()),set('壬申 辛巳 庚寅 己亥 戊申 丁巳'.split())]
for i,m in enumerate(M):
    got=set(g for g,x in m['byGanzhi'].items() if has(x,'火星'))
    e=HX[i%3]
    print(m['month'],'OK' if got==e else 'DIFF','extra',sorted(got-e),'missing',sorted(e-got))
