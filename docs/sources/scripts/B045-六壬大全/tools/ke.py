import sys
Z="子丑寅卯辰巳午未申酉戌亥"; G="甲乙丙丁戊己庚辛壬癸"
JI={'甲':'寅','乙':'辰','丙':'巳','丁':'未','戊':'巳','己':'未','庚':'申','辛':'戌','壬':'亥','癸':'丑'}
GUI={'甲':'丑未','戊':'丑未','庚':'丑未','乙':'子申','己':'子申','丙':'亥酉','丁':'亥酉','壬':'卯巳','癸':'卯巳','辛':'午寅'}
J="贵蛇朱合勾青空白常玄阴后"
def run(day,jiang,shi):
    g,b=day[0],day[1]; d=(Z.index(jiang)-Z.index(shi))%12
    up=lambda x:Z[(Z.index(x)+d)%12]
    k1=up(JI[g]);k2=up(k1);k3=up(b);k4=up(k3)
    night=Z.index(shi) in (9,10,11,0,1,2)
    gp=GUI[g][1 if night else 0]; pos=Z[(Z.index(gp)-d)%12]
    fwd=Z.index(pos) in (11,0,1,2,3,4)
    jm={Z[(Z.index(gp)+(i if fwd else -i))%12]:J[i] for i in range(12)}
    ks=[(k1,g),(k2,k1),(k3,b),(k4,k3)]
    print(day,jiang+'将',shi+'时','课:',' '.join(f"{a}/{c}{jm[a]}" for a,c in ks),'| 贵',gp,'临',pos,'顺' if fwd else '逆','| 天将', ''.join(f"{z}{jm[z]}" for z in Z))
for a in sys.argv[1:]:
    day,jiang,shi=a.split(',');run(day,jiang,shi)
