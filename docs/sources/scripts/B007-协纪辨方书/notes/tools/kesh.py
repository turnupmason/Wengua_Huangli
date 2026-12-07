G="甲乙丙丁戊己庚辛壬癸";Z="子丑寅卯辰巳午未申酉戌亥"
NY="金金火火木木土土金金火火水水土土金金木木水水土土火火木木水水金金火火木木土土金金火火水水土土金金木木水水土土火火木木水水"
jz=[G[i%10]+Z[i%12] for i in range(60)]
ny=lambda gz: NY[jz.index(gz)]
KE={"木":"金","火":"水","土":"木","金":"火","水":"土"}  # 运 -> 克之者
def gz_of(g_idx_start,z): # 五子元遁 from 甲己->甲子
    zi=Z.index(z); return G[(g_idx_start+zi)%10]+z
ZIQ={0:0,1:2,2:4,3:6,4:8}  # 年干%5 -> 子 起干
mu={"水土山":"辰","火山":"戌","木山":"未","金山":"丑"}
def yun(yg,shan,after=False):
    k=G.index(yg)%5
    if after and shan=="金山": k=(k+1)%5
    return gz_of(ZIQ[k],mu[shan])
yin=lambda yg: {0:2,1:4,2:6,3:8,4:0}[G.index(yg)%5] # 正月寅 干
if __name__=="__main__":
  for shan in mu:
    print(shan)
    for k,yg in enumerate("甲乙丙丁戊"):
        y=yun(yg,shan); e=KE[ny(y)]
        yrs=[g for g in jz if G.index(g[0])%5==k and ny(g)==e]
        ms=[]
        for m in range(12):
            mg=G[(yin(yg)+m)%10]+Z[(2+m)%12]
            if ny(mg)==e: ms.append(m+1)
        line=f" {yg}{G[k+5]}年 运{y}{ny(y)} 克者{e} 年克:{yrs} 月克:{ms}"
        if shan=="金山":
            y2=yun(yg,shan,True); e2=KE[ny(y2)]
            yrs2=[g for g in jz if G.index(g[0])%5==k and ny(g)==e2]
            ms2=[m+1 for m in (10,11) if ny(G[(yin(yg)+m)%10]+Z[(2+m)%12])==e2]
            line+=f" | 冬至后运{y2}{ny(y2)} 克者{e2} 年:{yrs2} 子丑月:{ms2}"
        print(line)
