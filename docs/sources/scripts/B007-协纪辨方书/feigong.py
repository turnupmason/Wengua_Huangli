Z='子丑寅卯辰巳午未申酉戌亥'; G='甲乙丙丁戊己庚辛壬癸'
PAL=['中','乾','兑','艮','离','坎','坤','震','巽']
M=['正','二','三','四','五','六','七','八','九','十','十一','十二']
def fly(tz):  # target 支 -> 12 palaces by month (宗镜 60-cycle method)
    t=(Z.index(tz)-2)%12
    return [PAL[((t-k)%60)%9] if t>=k else PAL[((t-k)+60)%9] for k in range(12)]
lu=dict(zip(G,'寅卯巳午巳午申酉亥子'))
for g in '甲乙丙丁戊己庚辛壬癸': print('禄',g,' '.join(fly(lu[g])))
for grp,m in [('申子辰','寅'),('巳酉丑','亥'),('寅午戌','申'),('亥卯未','巳')]: print('马',grp,' '.join(fly(m)))
yang=dict(zip(G,'未申酉亥丑子丑寅卯巳')); yin=dict(zip(G,'丑子亥酉未申未午巳卯'))
for g in G: print('贵',g,' '.join(a+'/'+b for a,b in zip(fly(yang[g]),fly(yin[g]))))
