# 京房八宫 + 纳甲 + 六亲 + 世应身；输出 Markdown 表
TRI={"乾":(1,1,1),"兑":(1,1,0),"离":(1,0,1),"震":(1,0,0),"巽":(0,1,1),"坎":(0,1,0),"艮":(0,0,1),"坤":(0,0,0)}  # 自下而上
INV={v:k for k,v in TRI.items()}
WX={"乾":"金","兑":"金","离":"火","震":"木","巽":"木","坎":"水","艮":"土","坤":"土"}
# 纳甲：内三爻(初二三)、外三爻(四五上)
NJ={"乾":("甲子寅辰","壬午申戌"),"坎":("戊寅辰午","戊申戌子"),"艮":("丙辰午申","丙戌子寅"),"震":("庚子寅辰","庚午申戌"),
    "巽":("辛丑亥酉","辛未巳卯"),"离":("己卯丑亥","己酉未巳"),"坤":("乙未巳卯","癸丑亥酉"),"兑":("丁巳卯丑","丁亥酉未")}
def nj(t,outer):
    s=NJ[t][1 if outer else 0]; g=s[0]; return [g+z for z in s[1:]]
ZWX=dict(zip("子丑寅卯辰巳午未申酉戌亥","水土木木土火火土金金土水"))
SHENG={"木":"火","火":"土","土":"金","金":"水","水":"木"}
KE={"木":"土","土":"水","水":"火","火":"金","金":"木"}
def liuqin(me,o):
    if o==me: return "兄弟"
    if SHENG[o]==me: return "父母"
    if SHENG[me]==o: return "子孙"
    if KE[o]==me: return "官鬼"
    return "妻财"
NAME={}
XIANG={"乾":"天","兑":"泽","离":"火","震":"雷","巽":"风","坎":"水","艮":"山","坤":"地"}
def gname(up,lo):
    return NAME.get((up,lo))
PAL=["乾","坎","艮","震","巽","离","坤","兑"]
NAMES="""乾为天 天风姤 天山遁 天地否 风地观 山地剥 火地晋 火天大有
坎为水 水泽节 水雷屯 水火既济 泽火革 雷火丰 地火明夷 地水师
艮为山 山火贲 山天大畜 山泽损 火泽睽 天泽履 风泽中孚 风山渐
震为雷 雷地豫 雷水解 雷风恒 地风升 水风井 泽风大过 泽雷随
巽为风 风天小畜 风火家人 风雷益 天雷无妄 火雷噬嗑 山雷颐 山风蛊
离为火 火山旅 火风鼎 火水未济 山水蒙 风水涣 天水讼 天火同人
坤为地 地雷复 地泽临 地天泰 雷天大壮 泽天夬 水天需 水地比
兑为泽 泽水困 泽地萃 泽山咸 水山蹇 地山谦 雷山小过 雷泽归妹""".split("\n")
SHI=[6,1,2,3,4,5,4,3]
SHEN={"子":1,"午":1,"丑":2,"未":2,"寅":3,"申":3,"卯":4,"酉":4,"辰":5,"戌":5,"巳":6,"亥":6}
def gen():
    out={}
    for pi,p in enumerate(PAL):
        b=list(TRI[p])+list(TRI[p])  # 6 爻 自下而上
        seq=[]
        cur=b[:]
        seq.append(cur[:])
        for i in range(5):  # 变初..五爻
            cur[i]^=1; seq.append(cur[:])
        g7=cur[:]; g7[3]^=1; seq.append(g7[:])   # 游魂：四爻复
        g8=g7[:]; g8[0]^=1;g8[1]^=1;g8[2]^=1; seq.append(g8)  # 归魂：内卦复本宫
        names=NAMES[pi].split()
        for j,h in enumerate(seq):
            lo=INV[tuple(h[:3])]; up=INV[tuple(h[3:])]
            z=nj(lo,False)+nj(up,True)
            me=WX[p]
            lq=[liuqin(me,ZWX[x[1]]) for x in z]
            s=SHI[j]; y=(s+3-1)%6+1
            shen=SHEN[z[s-1][1]]
            out[names[j]]=dict(pal=p,idx=j+1,up=up,lo=lo,z=z,lq=lq,shi=s,ying=y,shen=shen,yao=h)
    return out
if __name__=="__main__":
    import sys
    G=gen()
    print("| 宫·序 | 卦 | 上爻 | 五爻 | 四爻 | 三爻 | 二爻 | 初爻 |")
    print("|---|---|---|---|---|---|---|---|")
    for pi,p in enumerate(PAL):
        for n in NAMES[pi].split():
            d=G[n]; cells=[]
            for k in range(6,0,-1):
                tag=[]
                if d["shi"]==k: tag.append("世")
                if d["ying"]==k: tag.append("应")
                if d["shen"]==k: tag.append("身")
                yy="—" if d["yao"][k-1] else "- -"
                cells.append(f"{d['z'][k-1]}{d['lq'][k-1]}"+("·"+"".join(tag) if tag else ""))
            print(f"| {p}{WX[p]}·{d['idx']} | {n} | "+" | ".join(cells)+" |")
