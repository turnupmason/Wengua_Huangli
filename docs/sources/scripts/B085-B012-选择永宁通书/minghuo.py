import json,sys
G='甲乙丙丁戊己庚辛壬癸';Z='子丑寅卯辰巳午未申酉戌亥'
jz=[G[i%10]+Z[i%12] for i in range(60)]
PAL='中乾兌艮離坎坤震巽'
gui={'甲':'丑未','戊':'丑未','庚':'丑未','乙':'子申','己':'子申','丙':'酉亥','丁':'酉亥','壬':'卯巳','癸':'卯巳','辛':'寅午'}
lu=dict(zip(G,'寅卯巳午巳午申酉亥子'))
start=dict(zip('甲乙丙丁戊己庚辛壬癸','甲丙戊庚壬甲丙戊庚壬'))  # 五鼠遁: 子時(子)起干
def dun(stem,branch):
    s=G.index(start[stem]); b=Z.index(branch)
    return G[(s+b)%10]+branch
def pos(year,x): return PAL[((jz.index(x)-jz.index(year))%60)%9]
def row(year,stem):
    g1,g2=[dun(stem,b) for b in gui[stem]]
    yang=G.index(stem)%2==0
    m_r=dun(stem,'寅' if yang else '巳'); m_l=dun(stem,'申' if yang else '亥')
    l=dun(stem,lu[stem])
    return [pos(year,g1),pos(year,g2),pos(year,m_r),pos(year,m_l),pos(year,l)]
if __name__=='__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    for y in sys.argv[1:]:
        print(y,' '.join(s+':'+''.join(row(y,s)) for s in G))
