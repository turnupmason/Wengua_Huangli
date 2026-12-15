# 简易三传引擎（核《六壬大全》课例用）：贼克、比用、遥克、昴星、返吟有克；涉害只标「涉害?」并列候选；别责/八专、伏吟、返吟无克只标名。
# 用法：python3 -X utf8 -P -E sc.py 日,将,时 …（例：sc.py 丁丑,申,未）
# shortcut: 涉害深浅、别责、八专取传未实现，遇到只标记；要逐盘出三传时再补。
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
Z="子丑寅卯辰巳午未申酉戌亥"; G="甲乙丙丁戊己庚辛壬癸"
JI={'甲':'寅','乙':'辰','丙':'巳','丁':'未','戊':'巳','己':'未','庚':'申','辛':'戌','壬':'亥','癸':'丑'}
WX={**{c:w for c,w in zip(G,'木木火火土土金金水水')}, **dict(zip(Z,'水土木木土火火土金金土水'))}
KE={'木':'土','土':'水','水':'火','火':'金','金':'木'}
YANGZ=set('子寅辰午申戌'); YANGG=set('甲丙戊庚壬')
def off(jiang,shi): return (Z.index(jiang)-Z.index(shi))%12
def sike(day,o):
    g,b=day[0],day[1]; up=lambda x:Z[(Z.index(x)+o)%12]
    k1=up(JI[g]);k2=up(k1);k3=up(b);k4=up(k3)
    return [(k1,g),(k2,k1),(k3,b),(k4,k3)]
def sanchuan(day,o):
    g,b=day[0],day[1]; up=lambda x:Z[(Z.index(x)+o)%12]
    ks=sike(day,o)
    if o==0: return ks,'伏吟',None
    zei=[a for a,c in ks if KE[WX[c]]==WX[a]]; ke_=[a for a,c in ks if KE[WX[a]]==WX[c]]
    cand=list(dict.fromkeys(zei or ke_)); how='贼' if zei else '克'
    if o==6:
        if not cand: return ks,'返吟无克',None
        how='返吟'+how
    if not cand:
        cand=list(dict.fromkeys([a for a,c in ks if KE[WX[a]]==WX[g]])) or list(dict.fromkeys([a for a,c in ks if KE[WX[g]]==WX[a]])); how='遥'
    if len(cand)>1:
        yang=g in YANGG; bi=[a for a in cand if (a in YANGZ)==yang]
        if len(bi)==1: cand=bi; how+='比'
        else: return ks,how+'涉害?',cand
    if not cand:
        if len({(a,JI.get(c,c)) for a,c in ks})<4: return ks,'别责/八专',None  # 干按寄宫比，四课不备
        if g in YANGG: u=up('酉'); c2=up(b); c3=up(JI[g])          # 阳日：酉上神，中支上，末干上
        else: u=Z[(Z.index('酉')-o)%12]; c2=up(JI[g]); c3=up(b)     # 阴日：天盘酉下神，中干上，末支上
        return ks,'昴星',[u,c2,c3]
    u=cand[0]; return ks,how,[u,up(u),up(up(u))]
if __name__=='__main__':
    for a in sys.argv[1:]:
        d,j,s=a.split(','); print(a, sanchuan(d,off(j,s)))
