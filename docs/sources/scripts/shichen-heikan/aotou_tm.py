from books import *
X=json.load(open(D+'B007-p269-305.json',encoding='utf-8'))
QI=['雨水','春分','谷雨','小满','夏至','大暑','处暑','秋分','霜降','小雪','冬至','大寒']
JIANG=dict(zip(QI,'亥戌酉申未午巳辰卯寅丑子'))
YANG=dict(zip(GAN,X['天乙贵人']['rows']['阳贵(昼)'])); YIN=dict(zip(GAN,X['天乙贵人']['rows']['阴贵(夜)']))
def f(g,j): return ZHI[(11-ZHI.index(g)+ZHI.index(j))%12]
a=json.load(open(D+'B013-v7-shijia.json',encoding='utf-8'))['guiren_dengtianmen']
for name,PAIR in [('后支',{'乾':'亥','壬':'子','癸':'丑','艮':'寅','甲':'卯','乙':'辰','巽':'巳','丙':'午','丁':'未','坤':'申','庚':'酉','辛':'戌'}),('前支',{'乾':'戌','壬':'亥','癸':'子','艮':'丑','甲':'寅','乙':'卯','巽':'辰','丙':'巳','丁':'午','坤':'未','庚':'申','辛':'酉'})]:
  for swap in (0,1):
    ok=0;tot=0;bad=collections.Counter()
    for g,row in a['table'].items():
        for k,ch in enumerate(row):
            q=QI[k//2]; yy=k%2
            gui=(YANG if (yy==0)^swap else YIN)[g]
            tot+=1
            if PAIR[ch]==f(gui,JIANG[q]): ok+=1
            else: bad[g]+=1
    print(name,'swap' if swap else '', ok,'/',tot, dict(bad))
