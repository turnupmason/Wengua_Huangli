from books import *
import re
X=json.load(open(D+'B007-p269-305.json',encoding='utf-8'))
QI=['雨水','春分','谷雨','小满','夏至','大暑','处暑','秋分','霜降','小雪','冬至','大寒']
JIANG=dict(zip(QI,'亥戌酉申未午巳辰卯寅丑子'))
YANG=dict(zip(GAN,X['天乙贵人']['rows']['阳贵(昼)'])); YIN=dict(zip(GAN,X['天乙贵人']['rows']['阴贵(夜)']))
def f(g,j): return ZHI[(11-ZHI.index(g)+ZHI.index(j))%12]
S={}
# formula all (B050 两时)
S['公式两贵全取(剋择讲义)']={(q,g,f(b,JIANG[q])) for q in QI for g in GAN for b in (YANG[g],YIN[g])}
# 协纪卷七表
t=X['贵登天门时_表']['rows']; s=set()
for col,v in t.items():
    q=col[:2]
    for g,(dan,xi) in zip(GAN,v):
        for z in (dan,xi):
            z=z.replace('?','')
            if z: s.add((q,g,z))
S['协纪卷七表']=s
# 协纪卷三十二
j=json.load(open(D+'B007-j32.json',encoding='utf-8'))['guideng']['sections']; s=set()
for q,sec in j.items():
    for r in sec['rows']: s.add((q,r['day'],r['shi']))
S['协纪卷三十二']=s
# 永吉
b=json.load(open(D+'B078-j04-05.json',encoding='utf-8'))['tables'][16]; s=set()
for r in b['rows']:
    for g,z in zip(GAN,r[3:]):
        if z: s.add((r[0],g,z))
S['永吉']=s
# 诹吉二遁 intro
e=json.load(open(D+'B066-erdun.json',encoding='utf-8'))['parts'][0]['intro']; s=set()
for line in e:
    m=re.match(r'(\S\S)后日躔',line)
    if not m or '：' not in line: continue
    q=m.group(1)
    for g,zs in re.findall(r'(.)日(\S+?)时',line.split('：',1)[1]):
        for z in zs: s.add((q,g,z))
S['诹吉(二遁卷首)']=s
# 鳌头 24山
a=json.load(open(D+'B013-v7-shijia.json',encoding='utf-8'))['guiren_dengtianmen']
PAIR={'乾':'亥','壬':'子','癸':'丑','艮':'寅','甲':'卯','乙':'辰','巽':'巳','丙':'午','丁':'未','坤':'申','庚':'酉','辛':'戌'}
s=set(); s24=set()
for g,row in a['table'].items():
    for k,ch in enumerate(row):
        q=QI[k//2]; s.add((q,g,PAIR.get(ch,ch))); s24.add((q,g,ch,'阳阴'[k%2]))
S['鳌头(24山折支)']=s
# formula 昼夜 filtered = compare
for k,v in S.items(): print(k,len(v))
names=list(S)
print('Jaccard')
for a1 in names: print('%-14s'%a1[:10],' '.join('%5.2f'%(len(S[a1]&S[b1])/len(S[a1]|S[b1])) for b1 in names))
F=S['公式两贵全取(剋择讲义)']
for k in names[1:]:
    print(k,'不合公式:',sorted(S[k]-F)[:12], ' 公式有而未取:',len(F-S[k]))
print('协纪卷七 vs 卷三十二 差:',sorted(S['协纪卷七表']^S['协纪卷三十二']))
print('协纪卷三十二 vs 永吉 差:',sorted(S['协纪卷三十二']^S['永吉']))
print('协纪卷三十二 vs 诹吉 差:',sorted(S['协纪卷三十二']^S['诹吉(二遁卷首)']))
# 鳌头 阳/阴 vs formula
bad=[(q,g,ch,yy) for (q,g,ch,yy) in s24 if PAIR.get(ch,ch)!=f((YANG if yy=='阳' else YIN)[g],JIANG[q])]
print('鳌头 24山 与公式(按协纪阳阴贵) 不合格数',len(bad),'/',len(s24), bad[:10])
bad2=[(q,g,ch,yy) for (q,g,ch,yy) in s24 if PAIR.get(ch,ch)!=f((YIN if yy=='阳' else YANG)[g],JIANG[q])]
print('鳌头 若阳阴互换 不合格数',len(bad2))
