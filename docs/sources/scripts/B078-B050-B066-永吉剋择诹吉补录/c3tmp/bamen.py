G="甲乙丙丁戊己庚辛壬癸"; Z="子丑寅卯辰巳午未申酉戌亥"
gz=[G[i%10]+Z[i%12] for i in range(60)]
CW=["坎","艮","震","巽","离","坤","兑","乾"]  # 顺时针
LS={1:"坎",2:"坤",3:"震",4:"巽",6:"乾",7:"兑",8:"艮",9:"离"}
DOORS="休生伤杜景死惊开"
def ju(i,dongzhi=True):
    g=(i//3)%8
    n=[1,2,3,4,6,7,8,9][g] if dongzhi else [9,8,7,6,4,3,2,1][g]
    s=CW.index(LS[n]); return [CW[(s+k)%8] for k in range(8)]
for dz,name in ((True,"冬至后"),(False,"夏至后")):
    print(f"**{name}管局**\n\n| 日（干支） | "+" | ".join(DOORS)+" |\n|"+"---|"*9)
    for g in range(8):
        days=[gz[i] for i in range(60) if (i//3)%8==g]
        print("| "+"、".join(days)+" | "+" | ".join(ju(g*3,dz))+" |")
    print()
