# Self-check for y17.json (卷十七 甲午—癸卯). Reports violations; never edits the data.
# Run: python -W ignore y17_check.py
import json, os, sys
H = os.path.dirname(os.path.abspath(__file__))
REF = json.load(open("D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-p399-415.json", encoding="utf-8"))
Y = json.load(open(os.path.join(H, "y17.json"), encoding="utf-8"))["years"]
G, Z = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
COMMON = ["天道", "天德", "天德合", "月德", "月德合", "月空", "月建", "月破", "劫煞", "灾煞", "月煞", "月刑", "月害", "月厌"]
REF0 = REF["years"][0]["month_tables"]
PAT = REF["derived_pattern_flying_table_by_zhi"]["table"]
REFY = {y["year"]: y for y in REF["years"]}
STD = set()
for a, p, b in ["丑艮寅", "庚兑辛", "戌乾亥", "辰巽巳", "甲震乙", "未坤申", "壬坎癸", "丙离丁"]:
    STD.add(a + p + b)
STD.add("中")
NEXT = {"中": "乾", "乾": "兑", "兑": "艮", "艮": "离", "离": "坎", "坎": "坤", "坤": "震", "震": "巽", "巽": "中"}  # 丁 = 丙后一宫（九宫逆数 6→7→8…）
bad = []
def flag(m): bad.append(m)

# 1. ten years in 60-甲子 order starting 甲午
names = [y["year"] for y in Y]
start = JZ.index("甲午")
if names != JZ[start:start + 10]:
    flag(f"年序不符: {names}")

for y in Y:
    gz = y["year"]; g, z = gz[0], gz[1]
    mt, j, x = y["month_tables"], y["ji_text"], y["xiong_text"]
    # 2. row lengths
    for k, v in mt.items():
        if len(v) != 12: flag(f"{gz} {k}: {len(v)} 格")
    for k, v in y["sanqi"].items():
        if len(v) != 8: flag(f"{gz} 三奇{k}: {len(v)} 节")
    # 3. rows identical every year == 卷十四
    for k in COMMON:
        if mt[k] != REF0[k]:
            d = [f"{i+1}月 {a or '空'}≠{b or '空'}" for i, (a, b) in enumerate(zip(mt[k], REF0[k])) if a != b]
            flag(f"{gz} {k} 与卷十四不同: {'；'.join(d)}")
    # 4. flying rows vs pattern by 支
    for row, zhi in [("阳贵人", j["阳贵人"]), ("阴贵人", j["阴贵人"]), ("飞天禄", j["岁禄"]), ("飞天马", j["岁马"])]:
        if zhi in PAT:
            d = [f"{i+1}月 印{a}≠{b}" for i, (a, b) in enumerate(zip(mt[row], PAT[zhi])) if a != b]
            if d: flag(f"{gz} {row}(本{zhi}): {'；'.join(d)}")
        else:
            others = [(yy["year"], r) for yy in Y for r, zz in [("阳贵人", yy["ji_text"]["阳贵人"]), ("阴贵人", yy["ji_text"]["阴贵人"]),
                      ("飞天禄", yy["ji_text"]["岁禄"]), ("飞天马", yy["ji_text"]["岁马"])] if zz == zhi and (yy["year"], r) != (gz, row)]
            for oy, orow in others:
                o = next(t for t in Y if t["year"] == oy)["month_tables"][orow]
                d = [f"{i+1}月 {a}≠{b}" for i, (a, b) in enumerate(zip(mt[row], o)) if a != b]
                if d: flag(f"{gz} {row}(本{zhi}，卷十四无此支) 与 {oy}{orow} 不同: {'；'.join(d)}")
    # 5. same-branch / same-stem rows vs 卷十四 year sharing that branch / stem-pair
    same_z = [r for r in REF["years"] if r["year"][1] == z]
    for r in same_z:
        for k in ["天官符", "地官符", "小月建", "大月建", "飞大煞", "月游火", "月紫白_一白", "月紫白_六白", "月紫白_八白", "月紫白_九紫"]:
            d = [f"{i+1}月 印{a or '空'}／{r['year']}{b or '空'}" for i, (a, b) in enumerate(zip(mt[k], r["month_tables"][k])) if a != b]
            if d: flag(f"{gz} {k} 与卷十四同支年 {r['year']} 不同: {'；'.join(d)}")
    same_g = [r for r in REF["years"] if G.index(r["year"][0]) % 5 == G.index(g) % 5]
    for r in same_g:
        for k in ["月克山家", "阴府太岁", "丙丁独火"]:
            d = [f"{i+1}月 印{a or '空'}／{r['year']}{b or '空'}" for i, (a, b) in enumerate(zip(mt[k], r["month_tables"][k])) if a != b]
            if d: flag(f"{gz} {k} 与卷十四同干组年 {r['year']} 不同: {'；'.join(d)}")
    # 6. stacked-cell shape
    for k in ["天官符", "地官符", "小月建", "大月建", "飞大煞"]:
        nonstd = [(i + 1, c) for i, c in enumerate(mt[k]) if c not in STD]
        if nonstd: flag(f"{gz} {k} 非标准三山格: {nonstd}")
    for i, c in enumerate(mt["丙丁独火"]):
        if "/" in c:
            a, b = c.split("/")[:2]
            if c.count("/") != 1 or NEXT.get(a) != b: flag(f"{gz} 丙丁独火 {i+1}月 「{c}」 不合 丁=丙后一宫")
        elif c != "中":
            flag(f"{gz} 丙丁独火 {i+1}月 「{c}」 格式异常")
    # 7. 三奇: 丙(N)=乙(N-1), 丁(N)=丙(N-1) chain; 乙==丙 flagged
    if y["sanqi"]["乙"] == y["sanqi"]["丙"]: flag(f"{gz} 三奇 乙行与丙行完全相同")
    k = names.index(gz)
    if k:
        p = Y[k - 1]["sanqi"]
        if y["sanqi"]["丙"] != p["乙"]: flag(f"{gz} 三奇 丙行 ≠ 上年 {Y[k-1]['year']} 乙行")
        if y["sanqi"]["丁"] != p["丙"]: flag(f"{gz} 三奇 丁行 ≠ 上年 {Y[k-1]['year']} 丙行")
    # 8. text items derivable from 干支
    SUIDE = dict(zip(G, "甲庚丙壬戊甲庚丙壬戊")); HE = dict(zip("甲庚丙壬戊", "己乙辛丁癸"))
    LU = dict(zip(G, "寅卯巳午巳午申酉亥子")); SAN = {0: "巳午未", 1: "寅卯辰", 2: "亥子丑", 3: "申酉戌"}
    MA = {0: "寅", 1: "亥", 2: "申", 3: "巳"}
    zi = Z.index(z)
    exp = {"岁德": SUIDE[g], "岁德合": HE[SUIDE[g]], "岁支德": Z[(zi + 5) % 12], "岁禄": LU[g], "岁马": MA[zi % 4]}
    for kk, v in exp.items():
        if j[kk] != v: flag(f"{gz} {kk} 印「{j[kk]}」，推算「{v}」")
    a = x["开山立向修方凶"]
    if a["太岁"] != z: flag(f"{gz} 太岁 印{a['太岁']}")
    if a["岁破"] != Z[(zi + 6) % 12]: flag(f"{gz} 岁破 印{a['岁破']}")
    if a["三煞"] != SAN[zi % 4]: flag(f"{gz} 三煞 印「{a['三煞']}」，推算「{SAN[zi % 4]}」")
    for part, kk in [("修方凶", "蚕命"), ("修方凶", "大煞")]:
        v = x[part][kk]
        if len(v) != 1 or v not in Z + "乾坤艮巽": flag(f"{gz} {kk} 印「{v}」非方位字")
    if any(c not in G + Z + "乾坤艮巽坎离震兑山二十四并无克冬至后" for c in x["开山凶"]["年克山家"]):
        flag(f"{gz} 年克山家 印「{x['开山凶']['年克山家']}」含非方位字")

    # 9. 三元紫白 (洛书数): 六白=一白+5、八白=+7、九紫=+8；中元一白=上元-3、下元=上元-6；逐年上元一白+1
    LS = dict(zip("坎坤震巽中乾兑艮离", range(1, 10))); NUM = {v: k for k, v in LS.items()}
    sb = j["三元紫白"]; u = LS[sb["上元"]["一白"]]
    for n, (yuan, off) in enumerate([("上元", 0), ("中元", -3), ("下元", -6)]):
        b = (u + off - 1) % 9 + 1
        for star, add in [("一白", 0), ("六白", 5), ("八白", 7), ("九紫", 8)]:
            e = NUM[(b + add - 1) % 9 + 1]
            if sb[yuan][star] != e: flag(f"{gz} 三元紫白 {yuan}{star} 印{sb[yuan][star]}，推算{e}")
    if k:
        pu = LS[Y[k - 1]["ji_text"]["三元紫白"]["上元"]["一白"]]
        if u != pu % 9 + 1: flag(f"{gz} 上元一白 未按逐年 +1")
    # 10. 四利三元: 太阳=支+1、太阴=支+3、龙德=支+7、福德=支+9
    for kk, add in [("太阳", 1), ("太阴", 3), ("龙德", 7), ("福德", 9)]:
        if j["四利三元"][kk] != Z[(zi + add) % 12]: flag(f"{gz} {kk} 印{j['四利三元'][kk]}，推算{Z[(zi + add) % 12]}")

print(f"{len(Y)} 年；{sum(len(y['month_tables']) for y in Y)} 行月表；{len(bad)} 条提示")
for b in bad:
    print(" -", b)
