# y16_check.py — checks for y16.json (卷十六 年表三). Reports violations; never edits the data.
# run: python -W ignore y16_check.py
import json, os, sys
sys.stdout.reconfigure(encoding="utf-8")
HERE = os.path.dirname(os.path.abspath(__file__))
REF = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-p399-415.json"
d = json.load(open(os.path.join(HERE, "y16.json"), encoding="utf-8"))
ref = json.load(open(REF, encoding="utf-8"))
R14 = {y["year"]: y for y in ref["years"]}
PAT = ref["derived_pattern_flying_table_by_zhi"]["table"]
G, Z = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
LS = {"坎": 1, "坤": 2, "震": 3, "巽": 4, "中": 5, "乾": 6, "兑": 7, "艮": 8, "离": 9}
INV = {v: k for k, v in LS.items()}
TRI = {"坎": "壬坎癸", "坤": "未坤申", "震": "甲震乙", "巽": "辰巽巳", "乾": "戌乾亥", "兑": "庚兑辛", "艮": "丑艮寅", "离": "丙离丁"}
flags = []
def F(msg): flags.append(msg)

ys = d["years"]
# 1. ten consecutive years 甲申..癸巳
names = [y["year"] for y in ys]
if names != JZ[20:30]: F(f"年序不对: {names}")

STD = ["天道", "天德", "天德合", "月德", "月德合", "月空", "月建", "月破", "劫煞", "灾煞", "月煞", "月刑", "月害", "月厌"]
GUI = {"甲": "未丑", "乙": "申子", "丙": "酉亥", "丁": "亥酉", "戊": "丑未", "己": "子申", "庚": "丑未", "辛": "寅午", "壬": "卯巳", "癸": "巳卯"}
LU = dict(zip(G, "寅卯巳午巳午申酉亥子"))
MA = {**dict.fromkeys("申子辰", "寅"), **dict.fromkeys("寅午戌", "申"), **dict.fromkeys("巳酉丑", "亥"), **dict.fromkeys("亥卯未", "巳")}
SANHE = {**dict.fromkeys("申子辰", "申子辰"), **dict.fromkeys("寅午戌", "寅午戌"), **dict.fromkeys("巳酉丑", "巳酉丑"), **dict.fromkeys("亥卯未", "亥卯未")}
GANHE = {"甲": "甲子", "己": "甲子", "乙": "乙丑", "庚": "乙丑", "丙": "丙寅", "辛": "丙寅", "丁": "丁卯", "壬": "丁卯", "戊": "戊辰", "癸": "戊辰"}
SH14 = {"申子辰": "甲子", "巳酉丑": "乙丑", "寅午戌": "丙寅", "亥卯未": "丁卯"}  # 卷十四 year of same 三合
def zi(z, k): return Z[(Z.index(z) + k) % 12]
def pal(star, c):  # palace of `star` when star `c` is in the centre (洛书顺飞 中乾兑艮离坎坤震巽)
    return INV[(4 + (star - c) % 9) % 9 + 1]
assert pal(1, 8) == "兑" and pal(6, 2) == "离" and pal(9, 5) == "离" and pal(8, 9) == "巽"

for y in ys:
    yr, g, z = y["year"], y["year"][0], y["year"][1]
    mt, ji, xi = y["month_tables"], y["ji_text"], y["xiong_text"]
    # 2. lengths
    for k, r in mt.items():
        if len(r) != 12: F(f"{yr} {k}: {len(r)} 格")
    for s, r in y["sanqi"].items():
        if len(r) != 8: F(f"{yr} 三奇{s}: {len(r)} 格")
    # 3. rows identical every year
    for k in STD:
        if mt[k] != R14["甲子"]["month_tables"][k]:
            diff = [(ref["month_cols"][i], a, b) for i, (a, b) in enumerate(zip(mt[k], R14["甲子"]["month_tables"][k])) if a != b]
            F(f"{yr} {k} 与卷十四不同（印/应）: {diff}")
    # 4. flying rows vs pattern; and text values by rule
    yang, yin = GUI[g]
    for k, zz in (("阳贵人", yang), ("阴贵人", yin), ("飞天禄", LU[g]), ("飞天马", MA[z])):
        exp = PAT[zz]
        if mt[k] != exp:
            F(f"{yr} {k}（{zz}）与飞宫式不同: " + str([(ref['month_cols'][i], a, b) for i, (a, b) in enumerate(zip(mt[k], exp)) if a != b]))
    exp_text = {"阳贵人": yang, "阴贵人": yin, "岁禄": LU[g], "岁马": MA[z], "岁支德": zi(z, 5),
                "岁德": "甲庚丙壬戊甲庚丙壬戊"[G.index(g)], "岁德合": "己乙辛丁癸己乙辛丁癸"[G.index(g)]}
    for k, v in exp_text.items():
        if ji[k] != v: F(f"{yr} 文字 {k} 印「{ji[k]}」，推算「{v}」")
    ex = {"太岁": z, "岁破": zi(z, 6)}
    for k, v in ex.items():
        if xi["开山立向修方凶"][k] != v: F(f"{yr} {k} 印「{xi['开山立向修方凶'][k]}」，推算「{v}」")
    sh = SANHE[z]
    exp_x = {"天官符": {"申子辰": "亥", "巳酉丑": "申", "寅午戌": "巳", "亥卯未": "寅"}[sh], "地官符": zi(z, 4),
             "大煞": {"申子辰": "子", "巳酉丑": "酉", "寅午戌": "午", "亥卯未": "卯"}[sh],
             "丧门": zi(z, 2), "吊客": zi(z, -2), "白虎": zi(z, 8), "黄幡": sh[2], "豹尾": zi(sh[2], 6)}
    for k, v in exp_x.items():
        if xi["修方凶"][k] != v: F(f"{yr} {k} 印「{xi['修方凶'][k]}」，推算「{v}」")
    if xi["开山凶"]["六害"] != "未午巳辰卯寅丑子亥戌酉申"[Z.index(z)]: F(f"{yr} 六害 印「{xi['开山凶']['六害']}」")
    if xi["开山凶"]["死符"] != zi(z, 5): F(f"{yr} 死符 印「{xi['开山凶']['死符']}」")
    if xi["立向凶"]["病符"] != zi(z, -1): F(f"{yr} 病符 印「{xi['立向凶']['病符']}」")
    # 5. 月紫白: 子午卯酉年正月八白入中, 辰戌丑未五黄, 寅申巳亥二黑; 每月中宫星减一
    c0 = {0: 8, 1: 5, 2: 2}[Z.index(z) % 3]
    for star, key in ((1, "一白"), (6, "六白"), (8, "八白"), (9, "九紫")):
        exp = []
        for m in range(12):
            c = (c0 - 1 - m) % 9 + 1
            exp.append(pal(star, c))
        r = mt["月紫白_" + key]
        if r != exp: F(f"{yr} 月紫白_{key} 与推算不同: " + str([(ref['month_cols'][i], a, b) for i, (a, b) in enumerate(zip(r, exp)) if a != b]))
    # 6. 三元紫白: 上元甲子一白入中、中元四绿、下元七赤，逐年逆退一
    n = JZ.index(yr)
    for yuan, c1 in (("上元", 1), ("中元", 4), ("下元", 7)):
        c = (c1 - 1 - n) % 9 + 1
        for star, key in ((1, "一白"), (6, "六白"), (8, "八白"), (9, "九紫")):
            pp = pal(star, c)
            if ji["三元紫白"][yuan][key] != pp: F(f"{yr} 三元紫白 {yuan}{key} 印「{ji['三元紫白'][yuan][key]}」，推算「{pp}」")
    # 7. 三奇: three palaces consecutive; 顺 for 立春 春分 立夏 冬至, 逆 for others
    for j, jie in enumerate(ref["sanqi_cols"]):
        a, b, c = (y["sanqi"][s][j] for s in "乙丙丁")
        if not all(x in LS for x in (a, b, c)): F(f"{yr} 三奇 {jie}: 非宫名 {a}{b}{c}"); continue
        st = 1 if jie in ("立春", "春分", "立夏", "冬至") else -1
        if (LS[b] - LS[a]) % 9 != st % 9 or (LS[c] - LS[b]) % 9 != st % 9:
            F(f"{yr} 三奇 {jie}: 乙{a} 丙{b} 丁{c} 不相连")
    # 8. three-line cells
    for k in ("天官符", "地官符", "小月建", "大月建", "飞大煞"):
        for i, c in enumerate(mt[k]):
            if c == "中": continue
            p = c.split("/")
            if len(p) != 3 or TRI.get(p[1]) != "".join(p): F(f"{yr} {k} {ref['month_cols'][i]}月 非标准格「{c}」")
    # 9. 丙丁独火: 丁 = 丙 后一宫
    for i, c in enumerate(mt["丙丁独火"]):
        if c == "中": continue
        p = c.split("/")
        if len(p) != 2 or p[0] not in LS or p[1] not in LS or (LS[p[1]] - LS[p[0]]) % 9 != 1:
            F(f"{yr} 丙丁独火 {ref['month_cols'][i]}月「{c}」不合 丁=丙后一宫")
    # 10. 干合 rows vs 卷十四 same-干合 year
    y14 = R14[GANHE[g]]
    for k in ("阴府太岁", "月克山家", "丙丁独火"):
        if mt[k] != y14["month_tables"][k]:
            F(f"{yr} {k} 与卷十四同干合年{GANHE[g]}不同: " + str([(ref['month_cols'][i], a, b) for i, (a, b) in enumerate(zip(mt[k], y14['month_tables'][k])) if a != b]))
    # 11. 三合 rows vs 卷十四 same-三合 year (天官符); other 3-line rows: any 卷十四 year identical?
    t14 = R14[SH14[sh]]["month_tables"]["天官符"]
    if [c.replace("/", "") for c in mt["天官符"]] != t14:
        F(f"{yr} 天官符 与卷十四同三合年{SH14[sh]}不同")
    # palace sequences: 官符/飞大煞 follow the 12-cycle 巽震坤坎离艮兑乾中兑乾中; 小月建 & 月游火 顺飞; 大月建 逆飞
    def mid(c): return "中" if c == "中" else (c.split("/")[1] if c.count("/") == 2 else c)
    CYC = "巽震坤坎离艮兑乾中兑乾中"
    for k in ("天官符", "地官符", "飞大煞"):
        s = "".join(mid(c) or "□" for c in mt[k])
        if s not in CYC * 3: F(f"{yr} {k} 宫序不在「巽震坤坎离艮兑乾中兑乾中」循环内: {s}")
    for k, st in (("小月建", 1), ("大月建", -1), ("月游火", 1)):
        s = [mid(c) for c in mt[k]]
        bad = [ref["month_cols"][i + 1] for i in range(11) if not (s[i] in LS and s[i + 1] in LS and (LS[s[i + 1]] - LS[s[i]]) % 9 == st % 9)]
        if bad: F(f"{yr} {k} 九宫{'顺' if st > 0 else '逆'}飞断于: {bad}")
    # text items by rule
    ex4 = {"太阳": zi(z, 1), "太阴": zi(z, 3), "龙德": zi(z, 7), "福德": zi(z, 9)}
    for k, v in ex4.items():
        if ji["四利三元"][k] != v: F(f"{yr} 四利三元 {k} 印「{ji['四利三元'][k]}」，推算「{v}」")
    sha = {"申子辰": "巳午未", "寅午戌": "亥子丑", "巳酉丑": "寅卯辰", "亥卯未": "申酉戌"}[sh]
    if xi["开山立向修方凶"]["三煞"] != sha: F(f"{yr} 三煞 印「{xi['开山立向修方凶']['三煞']}」，推算「{sha}」")
    zs = {"寅卯辰": ("艮", "坤"), "巳午未": ("巽", "乾"), "申酉戌": ("坤", "艮"), "亥子丑": ("乾", "巽")}
    seas = next(s for s in zs if z in s)
    if (ji["奏书"], ji["博士"]) != zs[seas]: F(f"{yr} 奏书/博士 印 {ji['奏书']}/{ji['博士']}，推算 {zs[seas]}")
    NAJIA = {"乾甲", "坤乙", "艮丙", "兑丁巳丑", "震庚亥未", "巽辛", "离壬寅戌", "坎癸申辰"}
    for k, v in ji["盖山黄道"].items():
        if v not in NAJIA: F(f"{yr} 盖山黄道 {k}「{v}」不是纳甲一组")
    if len(set(ji["盖山黄道"].values())) != 4: F(f"{yr} 盖山黄道 四星有重复")
    PAIRS = {"壬子", "癸丑", "艮寅", "甲卯", "乙辰", "巽巳", "丙午", "丁未", "坤申", "庚酉", "辛戌", "乾亥"}
    for k in ("三合前方", "三合后方"):
        for t in ji["通天窍"][k].split():
            if t not in PAIRS: F(f"{yr} 通天窍 {k}「{t}」非二十四山相邻对")
    zm = [v for k, v in ji["走马六壬"].items() if k != "十二吉山宜"]
    if any(t not in PAIRS for t in zm) or len(set(zm)) != 6: F(f"{yr} 走马六壬 值异常: {zm}")
    if ji["走马六壬"]["十二吉山宜"] != ji["通天窍"]["十二吉山宜"]: F(f"{yr} 两处「十二吉山宜」不同")
    # 12. 乙行=丙行
    if y["sanqi"]["乙"] == y["sanqi"]["丙"]: F(f"{yr} 三奇 乙行与丙行完全相同")

# 13. 三奇 cross-year: 次年丙行=上年乙行?
prev = ys[0]  # 上一年癸未在卷十五，未据图核，不跨卷比
for y in ys[1:]:
    if y["sanqi"]["丙"] != prev["sanqi"]["乙"] or y["sanqi"]["丁"] != prev["sanqi"]["丙"]:
        same = y["sanqi"]["丙"] == prev["sanqi"]["丙"] and y["sanqi"]["丁"] == prev["sanqi"]["丁"]
        F(f"{prev['year']}→{y['year']} 三奇 丙丁未按「次年丙＝上年乙」递移" + ("（丙丁两行与上年全同）" if same else ""))
    prev = y

# 14. 大月建 逐年首尾相接（上年十二月逆退一宫 = 次年正月）；月游火 三年一组两年相同（卷十四: 甲子=乙丑, 丁卯=戊辰…）
def mid0(c): return "中" if c == "中" else c.split("/")[1]
prev = mid0(ys[0]["month_tables"]["大月建"][-1])  # 不跨卷（癸未在卷十五）
for y in ys[1:]:
    a = mid0(y["month_tables"]["大月建"][0])
    if (LS[prev] - LS[a]) % 9 != 1: F(f"{y['year']} 大月建 正月{a} 与上年十二月{prev} 不相接")
    prev = mid0(y["month_tables"]["大月建"][-1])
for i, y in enumerate(ys):
    n = JZ.index(y["year"])
    if n % 3 == 0 and i + 1 < len(ys):  # 乙酉=丙戌、戊子=己丑、辛卯=壬辰
        nx = ys[i + 1]
        if y["month_tables"]["月游火"] != nx["month_tables"]["月游火"]:
            F(f"{y['year']}/{nx['year']} 月游火 不同（按三年一组当同）")

print(f"checked {len(ys)} years; {len(flags)} flags")
for f in flags: print(" -", f)
json.dump(flags, open(os.path.join(HERE, "y16_check_flags.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
d["check_flags"] = flags  # same top-level key as 卷十四 file; cell data untouched
json.dump(d, open(os.path.join(HERE, "y16.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
