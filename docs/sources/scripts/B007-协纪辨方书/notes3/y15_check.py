# Check y15.json (卷十五 年表二). Reports violations; never edits data.  python -W ignore y15_check.py
import json, os, sys
D = os.path.dirname(os.path.abspath(__file__))
REF = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-p399-415.json"
d = json.load(open(os.path.join(D, "y15.json"), encoding="utf-8"))
ref = json.load(open(REF, encoding="utf-8"))
G, Z = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
NUM = {"坎": 1, "坤": 2, "震": 3, "巽": 4, "中": 5, "乾": 6, "兑": 7, "艮": 8, "离": 9}
PAL = {v: k for k, v in NUM.items()}
TRI = {"壬/坎/癸", "丑/艮/寅", "甲/震/乙", "辰/巽/巳", "丙/离/丁", "未/坤/申", "庚/兑/辛", "戌/乾/亥", "中"}
FIXED = ["天道", "天德", "天德合", "月德", "月德合", "月空", "月建", "月破", "劫煞", "灾煞", "月煞", "月刑", "月害", "月厌"]
flags = []
def F(msg): flags.append(msg)
def z(i): return Z[i % 12]

# 1. ten years in 60-甲子 order 甲戌..癸未
want = [G[(10 + i) % 10] + Z[(10 + i) % 12] for i in range(10)]
got = [y["year"] for y in d["years"]]
if got != want: F(f"年序 {got} != {want}")

ref0 = ref["years"][0]["month_tables"]
pat = ref["derived_pattern_flying_table_by_zhi"]["table"]
refby = {y["year"][0]: y for y in ref["years"]}  # 卷十四 year with the same 天干
YANG = dict(zip(G, "未申酉亥丑子丑寅卯巳")); YIN = dict(zip(G, "丑子亥酉未申未午巳卯"))
DE = dict(zip(G, "甲庚丙壬戊甲庚丙壬戊")); DEH = dict(zip(G, "己乙辛丁癸己乙辛丁癸"))
LU = dict(zip(G, "寅卯巳午巳午申酉亥子"))
JIN = dict(zip(G, ["午未申酉", "辰巳", "寅卯午未子丑", "寅卯戌亥", "申酉子丑"] * 2))
SANHE = {0: "申子辰", 1: "巳酉丑", 2: "寅午戌", 3: "亥卯未"}  # by 支 % 4
MA = {0: "寅", 1: "亥", 2: "申", 3: "巳"}; SHA = {0: "巳午未", 1: "寅卯辰", 2: "亥子丑", 3: "申酉戌"}
MU = {0: "辰", 1: "丑", 2: "戌", 3: "未"}; JIANG = {0: "子", 1: "酉", 2: "午", 3: "卯"}
XING = dict(zip(Z, "卯戌巳子辰申午丑寅酉未亥")); HAI = dict(zip(Z, "未午巳辰卯寅丑子亥戌酉申"))
SEASON = lambda zi: ((zi - 2) % 12) // 3  # 0 寅卯辰 1 巳午未 2 申酉戌 3 亥子丑
ZOU = {0: "艮", 1: "巽", 2: "坤", 3: "乾"}
LISHI = {0: "巽", 1: "坤", 2: "乾", 3: "艮"}; OPP = {"巽": "乾", "乾": "巽", "坤": "艮", "艮": "坤"}

for y in d["years"]:
    g, zz = y["year"]; gi, zi = G.index(g), Z.index(zz); tag = y["year"]
    mt, ji, xi = y["month_tables"], y["ji_text"], y["xiong_text"]
    # 2. row lengths
    for k, v in mt.items():
        if len(v) != 12: F(f"{tag} {k}: {len(v)} 格")
    for k in "乙丙丁":
        if len(y["sanqi"].get(k, [])) != 8: F(f"{tag} 三奇{k}: 非 8 格")
    # 3. rows identical every year = 卷十四
    for k in FIXED:
        diff = [(i + 1, a, b) for i, (a, b) in enumerate(zip(mt[k], ref0[k])) if a != b]
        if diff: F(f"{tag} {k} ≠卷十四: " + "，".join(f"{m}月 印「{a}」应「{b}」" for m, a, b in diff))
    # 4. flying 贵人/禄/马 vs pattern by 支
    for k, src in (("阳贵人", ji["阳贵人"]), ("阴贵人", ji["阴贵人"]), ("飞天禄", ji["岁禄"]), ("飞天马", ji["岁马"])):
        if src not in pat: F(f"{tag} {k}: 年项「{src}」无归纳表可比"); continue
        diff = [(i + 1, a, b) for i, (a, b) in enumerate(zip(mt[k], pat[src])) if a != b]
        if diff: F(f"{tag} {k}(以{src}为本): " + "，".join(f"{m}月 印「{a}」应「{b}」" for m, a, b in diff))
    # 5. 月紫白: star offsets within a month, 一白 +1 per month
    for m in range(12):
        c = {s: mt["月紫白_" + s][m] for s in ("一白", "六白", "八白", "九紫")}
        if any(v not in NUM for v in c.values()): F(f"{tag} 月紫白 {m+1}月 非单宫字 {c}"); continue
        p = NUM[c["一白"]]
        for s, off in (("六白", 5), ("八白", 7), ("九紫", 8)):
            if NUM[c[s]] != (p - 1 + off) % 9 + 1: F(f"{tag} 月紫白_{s} {m+1}月 印「{c[s]}」，按一白{c['一白']}当为「{PAL[(p-1+off)%9+1]}」")
        if m and mt["月紫白_一白"][m - 1] in NUM and NUM[c["一白"]] != NUM[mt["月紫白_一白"][m - 1]] % 9 + 1:
            F(f"{tag} 月紫白_一白 {m+1}月 不接上月")
    # 6. 三元紫白
    for yuan, c in ji["三元紫白"].items():
        p = NUM[c["一白"]]
        for s, off in (("六白", 5), ("八白", 7), ("九紫", 8)):
            if NUM.get(c[s]) != (p - 1 + off) % 9 + 1: F(f"{tag} 三元紫白 {yuan}{s} 印「{c[s]}」，按一白{c['一白']}当为「{PAL[(p-1+off)%9+1]}」")
    # 7. 月游火 +1 宫 per month
    r = mt["月游火"]
    for m in range(1, 12):
        if r[m] in NUM and r[m - 1] in NUM and NUM[r[m]] != NUM[r[m - 1]] % 9 + 1: F(f"{tag} 月游火 {m+1}月「{r[m]}」不接上月「{r[m-1]}」")
    if "" in r: F(f"{tag} 月游火 有空格 {r}")
    # 8. 丙丁独火 丁 = 丙 + 1 宫
    for m, c in enumerate(mt["丙丁独火"]):
        if "/" in c:
            a, b = c.split("/")
            if a not in NUM or b not in NUM or NUM[b] != NUM[a] % 9 + 1: F(f"{tag} 丙丁独火 {m+1}月 印「{c}」不合 丁=丙后一宫")
        elif c != "中": F(f"{tag} 丙丁独火 {m+1}月 印「{c}」")
    # 9. 三行格 well-formed
    for k in ("天官符", "地官符", "小月建", "大月建", "飞大煞"):
        bad = [(i + 1, c) for i, c in enumerate(mt[k]) if c not in TRI]
        if bad: F(f"{tag} {k} 非标准三山格: " + " ".join(f"{m}月「{c}」" for m, c in bad))
    # 10. 阴府太岁 = 卷十四同干之年（宫集合）
    ry = refby[g]
    diff = [(i + 1, a, b) for i, (a, b) in enumerate(zip(mt["阴府太岁"], ry["month_tables"]["阴府太岁"])) if set(a) != set(b)]
    if diff: F(f"{tag} 阴府太岁 ≠卷十四{ry['year']}: " + "，".join(f"{m}月 印「{a}」彼「{b}」" for m, a, b in diff))
    # 11. 三奇 乙丙丁 三宫相连
    for i in range(8):
        a, b, c = (y["sanqi"][k][i] for k in "乙丙丁")
        if not all(x in NUM for x in (a, b, c)): F(f"{tag} 三奇 {d['sanqi_cols'][i]} 乙{a} 丙{b} 丁{c} 有非单宫字"); continue
        s1, s2 = (NUM[b] - NUM[a]) % 9, (NUM[c] - NUM[b]) % 9
        if not (s1 == s2 and s1 in (1, 8)): F(f"{tag} 三奇 {d['sanqi_cols'][i]} 乙{a} 丙{b} 丁{c} 不相连")
    # 12. year items by formula
    q, s = zi % 4, SEASON(zi)
    exp = {("ji", "岁德"): DE[g], ("ji", "岁德合"): DEH[g], ("ji", "岁支德"): z(zi + 5), ("ji", "阳贵人"): YANG[g],
           ("ji", "阴贵人"): YIN[g], ("ji", "岁禄"): LU[g], ("ji", "岁马"): MA[q], ("ji", "奏书"): ZOU[s],
           ("ji", "博士"): OPP[ZOU[s]]}
    for (_, k), v in exp.items():
        if ji[k] != v: F(f"{tag} {k} 印「{ji[k]}」，推算「{v}」")
    k1, k2, k4 = xi["开山立向修方凶"], xi["开山凶"], xi["修方凶"]
    exp2 = [(k1, "太岁", zz), (k1, "岁破", z(zi + 6)), (k1, "三煞", SHA[q]), (k2, "六害", HAI[zz]), (k2, "死符", z(zi + 5)),
            (xi["立向凶"], "病符", z(zi - 1)), (k4, "大煞", JIANG[q]), (k4, "大将军", "子卯午酉"[s]),
            (k4, "力士", LISHI[s]), (k4, "蚕室", OPP[LISHI[s]]), (k4, "岁刑", XING[zz]), (k4, "黄幡", MU[q]), (k4, "豹尾", z(Z.index(MU[q]) + 6)),
            (k4, "丧门", z(zi + 2)), (k4, "吊客", z(zi - 2)), (k4, "白虎", z(zi + 8)), (k4, "金神", JIN[g])]
    for grp, k, v in exp2:
        if grp.get(k) != v: F(f"{tag} {k} 印「{grp.get(k)}」，推算「{v}」")

print(f"years={len(d['years'])} flags={len(flags)}")
for f in flags: print(" -", f)

# record flags in the JSON (data untouched), as in B007-p399-415.json
if "--write" in sys.argv:
    d["check_flags"] = flags
    json.dump(d, open(os.path.join(D, "y15.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
