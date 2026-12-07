# Check y18.json (卷十八 年表五). Reports violations; does not fix.  python -W ignore y18_check.py
import json, os, sys
sys.stdout.reconfigure(encoding="utf-8")
H = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(H, "y18.json"), encoding="utf-8"))
ref = json.load(open(r"D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-p399-415.json", encoding="utf-8"))
G, Z = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
NUM = {1: "坎", 2: "坤", 3: "震", 4: "巽", 5: "中", 6: "乾", 7: "兑", 8: "艮", 9: "离"}
PAL = {v: k for k, v in NUM.items()}
flags = []
def f(y, msg): flags.append(f"{y} {msg}")

ys = d["years"]
want = JZ[40:50]
if [y["year"] for y in ys] != want: f("*", f"years {[y['year'] for y in ys]} != {want}")
ref0 = ref["years"][0]["month_tables"]
pat = ref["derived_pattern_flying_table_by_zhi"]["table"]
SAME = ["天道", "天德", "天德合", "月德", "月德合", "月空", "月建", "月破", "劫煞", "灾煞", "月煞", "月刑", "月害", "月厌"]
GUI = {"甲": "未丑", "戊": "丑未", "庚": "丑未", "乙": "申子", "己": "子申", "丙": "酉亥", "丁": "亥酉", "辛": "寅午", "壬": "卯巳", "癸": "巳卯"}
LU = dict(zip(G, "寅卯巳午巳午申酉亥子"))
MA = {z: "寅亥申巳"[i % 4] for i, z in enumerate("申子辰亥卯未寅午戌巳酉丑") for _ in [0]}
MA = {}
for grp, m in (("申子辰", "寅"), ("亥卯未", "巳"), ("寅午戌", "申"), ("巳酉丑", "亥")):
    for z in grp: MA[z] = m
DE = dict(zip(G, "甲庚丙壬戊甲庚丙壬戊")); DEHE = dict(zip(G, "己乙辛丁癸己乙辛丁癸"))
SANSHA = {}
for grp, s in (("申子辰", "巳午未"), ("亥卯未", "申酉戌"), ("寅午戌", "亥子丑"), ("巳酉丑", "寅卯辰")):
    for z in grp: SANSHA[z] = s
TRIPLE = {"壬坎癸", "丑艮寅", "甲震乙", "辰巽巳", "丙离丁", "未坤申", "庚兑辛", "戌乾亥", "中"}

for n, y in enumerate(ys):
    yr, gz = y["year"], y["year"]; g, z = gz[0], gz[1]; idx = JZ.index(gz)
    mt, ji, xi = y["month_tables"], y["ji_text"], y["xiong_text"]
    for k, v in mt.items():
        if len(v) != 12: f(yr, f"{k}: {len(v)} cells")
    for k in SAME:
        if mt[k] != ref0[k]: f(yr, f"{k} != 卷十四 {[(i+1, a, b) for i, (a, b) in enumerate(zip(mt[k], ref0[k])) if a != b]}")
    for k, zz in (("阳贵人", GUI[g][0]), ("阴贵人", GUI[g][1]), ("飞天禄", LU[g]), ("飞天马", MA[z])):
        if ji[k if k[0] != "飞" else ("岁禄" if k == "飞天禄" else "岁马")] != zz and k[0] != "飞":
            f(yr, f"文字 {k} 印「{ji[k]}」，推算「{zz}」")
        if zz in pat and mt[k] != pat[zz]:
            f(yr, f"{k}({zz}) vs 卷十四 pattern: {[(i+1, a, b) for i, (a, b) in enumerate(zip(mt[k], pat[zz])) if a != b]}")
    if ji["岁禄"] != LU[g]: f(yr, f"文字 岁禄 印「{ji['岁禄']}」，推算「{LU[g]}」")
    if ji["岁马"] != MA[z]: f(yr, f"文字 岁马 印「{ji['岁马']}」，推算「{MA[z]}」")
    if ji["岁德"] != DE[g]: f(yr, f"文字 岁德 印「{ji['岁德']}」，推算「{DE[g]}」")
    if ji["岁德合"] != DEHE[g]: f(yr, f"文字 岁德合 印「{ji['岁德合']}」，推算「{DEHE[g]}」")
    o = xi["开山立向修方凶"]
    if o["太岁"] != z: f(yr, f"太岁 {o['太岁']}")
    if o["岁破"] != Z[(Z.index(z) + 6) % 12]: f(yr, f"岁破 {o['岁破']}")
    xf = xi["修方凶"]
    if xf["地官符"] != Z[(Z.index(z) + 4) % 12]: f(yr, f"文字 地官符 印「{xf['地官符']}」，推算「{Z[(Z.index(z) + 4) % 12]}」(太岁+4)")
    if xf["五鬼"] != Z[(4 - idx) % 12]: f(yr, f"文字 五鬼 印「{xf['五鬼']}」，推算「{Z[(4 - idx) % 12]}」(甲子辰起逐年退一)")
    if o["三煞"] != SANSHA[z]: f(yr, f"三煞 印「{o['三煞']}」推算「{SANSHA[z]}」")
    # 年三元紫白：上元甲子一白入中，逐年逆行；中元四绿、下元七赤入中
    for yuan, c0 in (("上元", 1), ("中元", 4), ("下元", 7)):
        c = (c0 - idx - 1) % 9 + 1
        for star in ("一白", "六白", "八白", "九紫"):
            s = int({"一白": 1, "六白": 6, "八白": 8, "九紫": 9}[star]); exp = NUM[(s - c + 5 - 1) % 9 + 1]
            if ji["三元紫白"][yuan][star] != exp: f(yr, f"三元紫白 {yuan}{star} 印「{ji['三元紫白'][yuan][star]}」推算「{exp}」")
    # 月紫白：子午卯酉年正月八白入中，辰戌丑未五黄，寅申巳亥二黑；逐月逆行
    c0 = {0: 8, 1: 5, 2: 2}[Z.index(z) % 3]
    for star, s in (("一白", 1), ("六白", 6), ("八白", 8), ("九紫", 9)):
        exp = [NUM[(s - ((c0 - k - 1) % 9 + 1) + 5 - 1) % 9 + 1] for k in range(12)]
        if mt["月紫白_" + star] != exp:
            f(yr, f"月紫白_{star} {[(i+1, a, b) for i, (a, b) in enumerate(zip(mt['月紫白_'+star], exp)) if a != b]}")
    # 修方凶三山格
    for k in ("天官符", "地官符", "小月建", "大月建", "飞大煞"):
        bad = [(i + 1, c) for i, c in enumerate(mt[k]) if c not in TRIPLE]
        if bad: f(yr, f"{k} 非标准三山格: {bad}")
    # 丙丁独火：丁宫数 = 丙宫数 + 1（洛书数，9 后接 1）
    for i, c in enumerate(mt["丙丁独火"]):
        if "/" not in c or c.endswith("/"): continue
        a, b = c.split("/")
        if a in PAL and b in PAL and PAL[b] != PAL[a] % 9 + 1: f(yr, f"丙丁独火 {i+1}月 {c} 不合 丁=丙宫数+1")
    for i, c in enumerate(mt["丙丁独火"]):
        if any(ch not in PAL and ch != "/" for ch in c): f(yr, f"丙丁独火 {i+1}月 非宫名「{c}」")
    # 三奇：乙丙丁 three consecutive palaces? flag if 乙==丙 rows identical
    if y["sanqi"]["乙"] == y["sanqi"]["丙"]: f(yr, "三奇 乙行与丙行完全相同")
    for k, v in y["sanqi"].items():
        if len(v) != 8: f(yr, f"三奇 {k} {len(v)} cells")

# 同干组（甲己、乙庚、丙辛、丁壬、戊癸）阴府太岁应相同
for a in range(5):
    A, B = ys[a], ys[a + 5]
    if A["month_tables"]["阴府太岁"] != B["month_tables"]["阴府太岁"]:
        f(f"{A['year']}/{B['year']}", "阴府太岁 同干组不同")
    for k in ("丙丁独火", "月克山家"):
        diff = [(i + 1, x, y2) for i, (x, y2) in enumerate(zip(A["month_tables"][k], B["month_tables"][k])) if x != y2]
        if diff: f(f"{A['year']}/{B['year']}", f"{k} 同干组不同 {diff}")
print(f"{len(flags)} flags")
for x in flags: print(" -", x)
