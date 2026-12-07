# python -W ignore y14_check.py  — 校验 notes3/y14.json（孙本卷十四 年表一）；只报告，不改数据
import json, os
H = os.path.dirname(os.path.abspath(__file__))
R = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-p399-415.json"
d = json.load(open(os.path.join(H, "y14.json"), encoding="utf8")); liu = json.load(open(R, encoding="utf8"))
G, Z = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
LS = {"坎": 1, "坤": 2, "震": 3, "巽": 4, "中": 5, "乾": 6, "兑": 7, "艮": 8, "离": 9}
INV = {v: k for k, v in LS.items()}
n9 = lambda x: (x - 1) % 9 + 1
bad = []
def flag(y, msg): bad.append(f"{y}: {msg}")
ys = d["years"]
# 1 ten years, 60-甲子 order
if len(ys) != 10: flag("-", f"年数 {len(ys)} ≠ 10")
for i, y in enumerate(ys):
    if y["year"] != G[i % 10] + Z[i % 12]: flag(y["year"], f"干支次序第{i+1}个应为 {G[i%10]+Z[i%12]}")
FIXED = ["天道", "天德", "天德合", "月德", "月德合", "月空", "月建", "月破", "劫煞", "灾煞", "月煞", "月刑", "月害", "月厌"]
ref = liu["years"][0]["month_tables"]; pat = liu["derived_pattern_flying_table_by_zhi"]["table"]
GROUP = {"中", "壬坎癸", "丑艮寅", "甲震乙", "辰巽巳", "丙离丁", "未坤申", "庚兑辛", "戌乾亥"}
DUHUO = ["中/乾", "中", "巽/中", "震/巽", "坤/震", "坎/坤", "离/坎", "艮/离", "兑/艮", "乾/兑"]
NAYIN = "金金火火木木土土金金火火水水土土金金木木水水土土火火木木水水金金火火木木土土金金火火水水土土金金木木水水土土火火木木水水"
WX = dict(zip(G, "木木火火土土金金水水")); WXZ = dict(zip(Z, "水土木木土火火土金金土水"))
for i, y in enumerate(ys):
    yn, gan, zhi = y["year"], y["year"][0], y["year"][1]; zi = Z.index(zhi)
    exp_head = f"太岁{yn}，干{WX[gan]}支{WXZ[zhi]}，纳音属{NAYIN[i]}。"
    if y["head"] != exp_head: flag(yn, f"标题 印「{y['head']}」 推算「{exp_head}」")
    M = y["month_tables"]
    for k, v in M.items():
        if len(v) != 12: flag(yn, f"{k} 行 {len(v)} 格")
    for k in FIXED:
        for m in range(12):
            if M[k][m] != ref[k][m]: flag(yn, f"{k} {m+1}月 印「{M[k][m]}」 ≠ 卷十四通例「{ref[k][m]}」")
    J = y["ji_text"]
    for row, key in (("阳贵人", "阳贵人"), ("阴贵人", "阴贵人"), ("飞天禄", "岁禄"), ("飞天马", "岁马")):
        p = pat.get(J[key])
        if p:
            for m in range(12):
                if M[row][m] != p[m]: flag(yn, f"{row}（飞{J[key]}）{m+1}月 印「{M[row][m]}」 ≠ 归纳表「{p[m]}」")
        else: flag(yn, f"{row}（飞{J[key]}）归纳表无此支，未比")
    # 月紫白: 逐月 +1，六白=一白+5，八白=+7，九紫=+8
    for m in range(12):
        try:
            a = LS[M["月紫白_一白"][m]]
            for row, off in (("月紫白_六白", 5), ("月紫白_八白", 7), ("月紫白_九紫", 8)):
                if M[row][m] != INV[n9(a + off)]: flag(yn, f"{row} {m+1}月 印「{M[row][m]}」 推算「{INV[n9(a+off)]}」")
            if m and LS.get(M["月紫白_一白"][m - 1]) and n9(LS[M["月紫白_一白"][m - 1]] + 1) != a: flag(yn, f"月紫白_一白 {m+1}月 不接上月")
        except KeyError: flag(yn, f"月紫白 {m+1}月 有非九宫字 {[M[r][m] for r in ('月紫白_一白','月紫白_六白','月紫白_八白','月紫白_九紫')]}")
    # 月游火 逐月 +1
    for m in range(1, 12):
        a, b = LS.get(M["月游火"][m - 1]), LS.get(M["月游火"][m])
        if not a or not b or n9(a + 1) != b: flag(yn, f"月游火 {m}→{m+1}月 「{M['月游火'][m-1]}」→「{M['月游火'][m]}」不合 +1")
    # 丙丁独火: 连续窗口
    row = M["丙丁独火"]
    if row[0] in DUHUO:
        s = DUHUO.index(row[0])
        for m in range(12):
            e = DUHUO[(s + m) % 10]
            if row[m] != e: flag(yn, f"丙丁独火 {m+1}月 印「{row[m]}」 依序当「{e}」")
    else: flag(yn, f"丙丁独火 正月「{row[0]}」不在序列")
    # 三山格
    for k in ("天官符", "地官符", "小月建", "大月建", "飞大煞"):
        for m in range(12):
            if M[k][m] not in GROUP: flag(yn, f"{k} {m+1}月 印「{M[k][m]}」非标准三山格")
    # 三奇: 立春/春分/立夏/冬至 顺（+1），夏至/立秋/秋分/立冬 逆（-1）
    Q = y["sanqi"]
    for j, jie in enumerate(liu["sanqi_cols"]):
        st = 1 if jie in ("立春", "春分", "立夏", "冬至") else -1
        a, b, c = (LS.get(Q[g][j]) for g in "乙丙丁")
        if None in (a, b, c) or n9(a + st) != b or n9(b + st) != c: flag(yn, f"三奇 {jie} 乙{Q['乙'][j]} 丙{Q['丙'][j]} 丁{Q['丁'][j]} 不相连")
    if i:
        if Q["丙"] != ys[i - 1]["sanqi"]["乙"]: flag(yn, "三奇 丙行 ≠ 上年乙行")
        if Q["丁"] != ys[i - 1]["sanqi"]["丙"]: flag(yn, "三奇 丁行 ≠ 上年丙行")
    # 年紫白: 上中下元 一白所在宫
    for yuan, c0 in (("上元", 1), ("中元", 4), ("下元", 7)):
        c = n9(c0 - i); z = J["三元紫白"][yuan]
        for star, sv in (("一白", 1), ("六白", 6), ("八白", 8), ("九紫", 9)):
            e = INV[n9(5 + sv - c)]
            if z[star] != e: flag(yn, f"三元紫白 {yuan}{star} 印「{z[star]}」 推算「{e}」")
    # 年神（按干支推）
    X = y["xiong_text"]; zz = lambda k: Z[(zi + k) % 12]
    exp = {("ji", "岁德"): "甲庚丙壬戊甲庚丙壬戊"[G.index(gan)], ("ji", "岁德合"): "己乙辛丁癸己乙辛丁癸"[G.index(gan)],
           ("ji", "岁支德"): zz(5), ("ji", "阳贵人"): "未申酉亥丑子丑寅卯巳"[G.index(gan)], ("ji", "阴贵人"): "丑子亥酉未申未午巳卯"[G.index(gan)],
           ("ji", "岁禄"): "寅卯巳午巳午申酉亥子"[G.index(gan)], ("ji", "岁马"): "寅亥申巳"[zi % 4],
           ("开山立向修方凶", "太岁"): zhi, ("开山立向修方凶", "岁破"): zz(6), ("开山凶", "死符"): zz(5), ("立向凶", "病符"): zz(-1),
           ("修方凶", "丧门"): zz(2), ("修方凶", "吊客"): zz(-2), ("修方凶", "白虎"): zz(8), ("修方凶", "地官符"): zz(4),
           ("修方凶", "天官符"): "亥申巳寅"[zi % 4], ("修方凶", "大煞"): "子酉午卯"[zi % 4], ("修方凶", "黄幡"): "辰丑戌未"[zi % 4],
           ("修方凶", "豹尾"): "戌未辰丑"[zi % 4], ("修方凶", "蚕命"): "申申亥亥亥寅寅寅巳巳巳申"[zi], ("修方凶", "飞廉"): "申酉戌巳午未寅卯辰亥子丑"[zi]}
    for (sec, k), e in exp.items():
        got = J.get(k) if sec == "ji" else X[sec].get(k)
        if got != e: flag(yn, f"{k} 印「{got}」 推算「{e}」")
    four = J["四利三元"]
    for k, off in (("太阳", 1), ("太阴", 3), ("龙德", 7), ("福德", 9)):
        if four[k] != zz(off): flag(yn, f"四利 {k} 印「{four[k]}」 推算「{zz(off)}」")
    PAIRS = {"壬子", "癸丑", "艮寅", "甲卯", "乙辰", "巽巳", "丙午", "丁未", "坤申", "庚酉", "辛戌", "乾亥"}
    for k, v in J["走马六壬"].items():
        if k != "十二吉山宜" and v not in PAIRS: flag(yn, f"走马六壬 {k} 印「{v}」非二十四山相邻对")
    for k in ("十二吉山宜",):
        for src in ("通天窍", "走马六壬"):
            s = J[src][k].replace("年月日时", "")
            if len(s) != 6: flag(yn, f"{src} 十二吉山宜 印「{J[src][k]}」字数不为 6")
    for k, v in J["盖山黄道"].items():
        if v not in {"震庚亥未", "兑丁巳丑", "离壬寅戌", "坎癸申辰", "乾甲", "坤乙", "艮丙", "巽辛"}: flag(yn, f"盖山黄道 {k} 印「{v}」不成纳甲组")

# 大月建 九宫逆排且逐年首尾相接；小月建 九宫顺排
PAL = {"中": 5, "壬坎癸": 1, "丑艮寅": 8, "甲震乙": 3, "辰巽巳": 4, "丙离丁": 9, "未坤申": 2, "庚兑辛": 7, "戌乾亥": 6}
seq = [(y["year"], m, y["month_tables"]["大月建"][m]) for y in ys for m in range(12)]
for (y0, m0, a), (y1, m1, b) in zip(seq, seq[1:]):
    if a in PAL and b in PAL and n9(PAL[a] - 1) != PAL[b]: flag(y1, f"大月建 {m1+1}月「{b}」不接上格「{a}」（逆排）")
for y in ys:
    r = y["month_tables"]["小月建"]
    for m in range(1, 12):
        if r[m-1] in PAL and r[m] in PAL and n9(PAL[r[m-1]] + 1) != PAL[r[m]]: flag(y["year"], f"小月建 {m+1}月「{r[m]}」不接上月「{r[m-1]}」（顺排）")
# 阴府太岁、月克山家：年干相合（甲己、乙庚、丙辛、丁壬、戊癸）两年当全同
for i in range(5):
    a, b = ys[i], ys[i + 5]
    for k in ("阴府太岁", "月克山家"):
        for m in range(12):
            if a["month_tables"][k][m] != b["month_tables"][k][m]: flag(f"{a['year']}/{b['year']}", f"{k} {m+1}月「{a['month_tables'][k][m]}」≠「{b['month_tables'][k][m]}」")
print(f"{len(bad)} 处与规则不合（多为印本误字，见 y14.md）：")
for b in bad: print(" -", b)
