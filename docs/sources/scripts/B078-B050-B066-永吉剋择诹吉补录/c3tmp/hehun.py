G="甲乙丙丁戊己庚辛壬癸"; Z="子丑寅卯辰巳午未申酉戌亥"
gz=[G[i%10]+Z[i%12] for i in range(60)]
FWD=["中","乾","兑","艮","离","坎","坤","震","巽"]
REV=["中","巽","震","坤","坎","离","艮","兑","乾"]
NAME={("艮","坤"):"山地剥",("艮","震"):"山雷颐",("艮","巽"):"山风蛊",("艮","乾"):"山天大畜",("艮","兑"):"山泽损",("艮","艮"):"艮为山",("艮","离"):"山火贲",("艮","坎"):"山水蒙",
("坤","艮"):"地山谦",("坤","兑"):"地泽临",("坤","乾"):"地天泰",("坤","离"):"地火明夷",("坤","巽"):"地风升",("坤","震"):"地雷复",("坤","坤"):"坤为地",("坤","坎"):"地水师"}
def gua(fi,diff):  # fi=女干支序 0..59; diff=男出生年-女出生年（男小为正）
    yang = fi%2==0
    k = diff % 24
    p = (FWD if yang else REV)[k%9]
    if p=="中": p = "坤" if (fi+diff)%2==0 else "离"
    up = "艮" if yang else "坤"
    return NAME[(up,p)]
# 校验书中四例
assert gua(24,-12)=="艮为山"   # 戊子女 丙子男
assert gua(25,-11)=="地水师"   # 己丑女 戊寅男
assert gua(24,-6)=="山地剥"    # 戊子女 壬午男
assert gua(47,-6)=="地火明夷"  # 辛亥女 乙巳男
out=[]
for yang in (True,False):
    diffs=list(range(-9,4))
    hdr=[gua(0 if yang else 1,d) for d in diffs]
    out.append("| 女命 | "+" | ".join(f"{d:+d}" for d in diffs)+" |")
    out.append("|"+"---|"*14)
    out.append("| 合卦 | "+" | ".join(hdr)+" |")
    for fi in range(0 if yang else 1,60,2):
        row=[]
        for d in diffs:
            assert gua(fi,d)==hdr[diffs.index(d)]
            row.append(gz[(fi+d)%60])
        out.append(f"| {gz[fi]} | "+" | ".join(row)+" |")
    out.append("")
print("\n".join(out))
