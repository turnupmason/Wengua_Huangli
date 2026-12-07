# Build p399-415.json from p399-415_data.py and run consistency checks. Run: python -W ignore p399-415_check.py
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importlib import import_module
D = import_module("p399-415_data").Y

GAN = "甲乙丙丁戊己庚辛壬癸"; ZHI = "子丑寅卯辰巳午未申酉戌亥"
LS = dict(坎=1, 坤=2, 震=3, 巽=4, 中=5, 乾=6, 兑=7, 艮=8, 离=9)
SECT = {"壬坎癸": 1, "未坤申": 2, "甲震乙": 3, "辰巽巳": 4, "中": 5, "戌乾亥": 6, "庚兑辛": 7, "丑艮寅": 8, "丙离丁": 9}
MONTHS = ["正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"]
JIE = ["立春", "春分", "立夏", "夏至", "立秋", "秋分", "立冬", "冬至"]
flags = []
def flag(y, row, msg): flags.append(f"{y} {row}: {msg}")
z = lambda c, k: ZHI[(ZHI.index(c) + k) % 12]

years = list(D)
# 1. shapes
for y in years:
    for k, v in D[y]["m"].items():
        assert len(v) == 12, (y, k, len(v))
    for k, v in D[y]["sanqi"].items():
        assert len(v) == 8, (y, k, len(v))
    assert set(D[y]["m"]) == set(D[years[0]]["m"]), y

# 2. rows identical every year
CONST = ["天道", "天德", "天德合", "月德", "月德合", "月空", "月建", "月破", "劫煞", "灾煞", "月煞", "月刑", "月害", "月厌"]
for k in CONST:
    for y in years:
        if D[y]["m"][k] != D[years[0]]["m"][k]:
            flag(y, k, f"differs from 甲子: {D[y]['m'][k]}")
assert D["甲子"]["m"]["月建"] == list("寅卯辰巳午未申酉戌亥子丑")
assert D["甲子"]["m"]["月破"] == [z(c, 6) for c in "寅卯辰巳午未申酉戌亥子丑"]
assert D["甲子"]["m"]["月厌"] == [ZHI[(10 - i) % 12] for i in range(12)]  # 正月起戌逆行

# 3. 月紫白: center star Jan = 8 (子午卯酉) / 5 (辰戌丑未) / 2 (寅申巳亥), descending monthly
pal = lambda star, c: (star - c + 5 - 1) % 9 + 1
INV = {v: k for k, v in LS.items()}
for y in years:
    zh = y[1]
    c0 = 8 if zh in "子午卯酉" else 5 if zh in "辰戌丑未" else 2
    for star, nm in [(1, "一白"), (6, "六白"), (8, "八白"), (9, "九紫")]:
        row = D[y]["m"]["月紫白_" + nm]
        for i, cell in enumerate(row):
            exp = INV[pal(star, (c0 - 1 - i) % 9 + 1)]
            if cell != exp: flag(y, "月紫白_" + nm, f"{MONTHS[i]}月 印「{cell}」，按月紫白推算当为「{exp}」")
# 年三元紫白: 上元甲子一白入中(中宫星1), 中元4, 下元7; 每年逆退一星
for i, y in enumerate(years):
    for yuan, c0 in [("上元", 1), ("中元", 4), ("下元", 7)]:
        c = (c0 - 1 - i) % 9 + 1
        for star, nm in [(1, "一白"), (6, "六白"), (8, "八白"), (9, "九紫")]:
            got = D[y]["ji_text"]["三元紫白"][yuan][nm]; exp = INV[pal(star, c)]
            if got != exp: flag(y, "三元紫白" + yuan + nm, f"印「{got}」，推算「{exp}」")

# 4. one 12-month palace sequence per target 支, shared by 飞天禄/飞天马/阳贵人/阴贵人
F = {}
for y in years:
    t = D[y]["ji_text"]
    for row, key in [("飞天禄", "岁禄"), ("飞天马", "岁马"), ("阳贵人", "阳贵人"), ("阴贵人", "阴贵人")]:
        F.setdefault(t[key], []).append((y, row, D[y]["m"][row]))
for zh, lst in F.items():
    for i in range(12):
        vals = [r[2][i] for r in lst]
        maj = max(set(vals), key=vals.count)
        for (y, row, seq) in lst:
            if seq[i] != maj and vals.count(maj) > 1:
                flag(y, row, f"{MONTHS[i]}月 印「{seq[i]}」，同以{zh}为本的其余各行此格皆为「{maj}」")
FTAB = {zh: lst[0][2] for zh, lst in F.items()}

# 5. 修方凶 flying rows
C = [4, 3, 2, 1, 9, 8, 7, 6, 5, 7, 6, 5]  # observed 12-month cycle of 天官符/地官符/飞大煞
def num(cell):
    return SECT.get(cell)
for y in years:
    for k in ["天官符", "地官符", "飞大煞"]:
        n = [num(c) for c in D[y]["m"][k]]
        bad = [MONTHS[i] for i, c in enumerate(D[y]["m"][k]) if n[i] is None]
        if bad: flag(y, k, f"非标准三山格: {[(MONTHS[i], c) for i, c in enumerate(D[y]['m'][k]) if n[i] is None]}")
        ok = any(all(n[i] is None or n[i] == C[(s + i) % 12] for i in range(12)) for s in range(12))
        if not ok: flag(y, k, f"不合 4-3-2-1-9-8-7-6-5-7-6-5 循环: {n}")
    for k, step in [("大月建", -1), ("小月建", +1)]:
        n = [num(c) for c in D[y]["m"][k]]
        for i in range(12):
            if n[i] is None:
                flag(y, k, f"{MONTHS[i]}月 印「{D[y]['m'][k][i]}」非标准三山格")
        good = [i for i in range(12) if n[i] is not None]
        # majority start value
        starts = [((n[i] - 1 - step * i) % 9) for i in good]
        s0 = max(set(starts), key=starts.count)
        for i in good:
            if (n[i] - 1 - step * i) % 9 != s0:
                flag(y, k, f"{MONTHS[i]}月 印「{D[y]['m'][k][i]}」破逐月{'逆' if step < 0 else '顺'}排")
        D[y].setdefault("_start", {})[k] = s0 + 1
# 大月建 continues across years (descending 9-cycle)
for a, b in zip(years, years[1:]):
    if (D[a]["_start"]["大月建"] - 12 - D[b]["_start"]["大月建"]) % 9:
        flag(b, "大月建", f"正月不接上年十二月")
for y in years:
    n = [LS.get(c) for c in D[y]["m"]["月游火"]]
    if any((n[i] - n[0] - i) % 9 for i in range(12)): flag(y, "月游火", f"不合逐月顺飞: {D[y]['m']['月游火']}")

# 6. 丙丁独火: 丁 = 丙 + 1 宫(洛书数); after 丙中丁乾 comes a lone 中 month; 丙 descends
for y in years:
    row = D[y]["m"]["丙丁独火"]
    for i, c in enumerate(row):
        parts = c.split("/")
        if len(parts) == 2:
            a, b = LS.get(parts[0]), LS.get(parts[1])
            if a is None or b is None or b != a % 9 + 1:
                flag(y, "丙丁独火", f"{MONTHS[i]}月 印「{c}」不合 丁=丙后一宫")
        elif c != "中":
            flag(y, "丙丁独火", f"{MONTHS[i]}月 印「{c}」(格式异常)")
# same-干-pair years should agree (甲己 乙庚 丙辛 丁壬 戊癸) for 干-dependent rows
for k in ["丙丁独火", "阴府太岁", "月克山家"]:
    for y in years:
        for y2 in years:
            if GAN.index(y2[0]) == GAN.index(y[0]) + 5:
                a, b = D[y]["m"][k], D[y2]["m"][k]
                for i in range(12):
                    if a[i] != b[i]: flag(f"{y}/{y2}", k, f"{MONTHS[i]}月 {a[i]} ≠ {b[i]}")

# 7. 三奇: 立春 春分 立夏 冬至 乙丙丁顺排(丙=乙+1)，夏至 立秋 秋分 立冬 逆排
for y in years:
    q = D[y]["sanqi"]
    for j, jie in enumerate(JIE):
        e, b, d = LS[q["乙"][j]], LS[q["丙"][j]], LS[q["丁"][j]]
        st = 1 if jie in ("立春", "春分", "立夏", "冬至") else -1
        if (b - e - st) % 9 or (d - b - st) % 9:
            flag(y, "三奇", f"{jie} 乙{q['乙'][j]} 丙{q['丙'][j]} 丁{q['丁'][j]} 不相连")

# 8. text items by formula
SUIDE = dict(zip(GAN, "甲庚丙壬戊甲庚丙壬戊")); HE = dict(zip(GAN, "己乙辛丁癸己乙辛丁癸"))
LU = dict(zip(GAN, "寅卯巳午巳午申酉亥子"))
YANG = dict(zip(GAN, "未申酉亥丑子丑寅卯巳")); YIN = dict(zip(GAN, "丑子亥酉未申未午巳卯"))
SANHE = lambda c: "申子辰" if c in "申子辰" else "巳酉丑" if c in "巳酉丑" else "寅午戌" if c in "寅午戌" else "亥卯未"
MA = {"申子辰": "寅", "巳酉丑": "亥", "寅午戌": "申", "亥卯未": "巳"}
for y in years:
    g, c = y; t = D[y]["ji_text"]; x = D[y]["xiong_text"]
    exp = {"岁德": SUIDE[g], "岁德合": HE[g], "岁支德": z(c, 5), "岁禄": LU[g], "阳贵人": YANG[g], "阴贵人": YIN[g], "岁马": MA[SANHE(c)]}
    for k, v in exp.items():
        if t[k] != v: flag(y, k, f"印「{t[k]}」，推算「{v}」")
    li = t["四利三元"]
    for k, n in [("太阳", 1), ("太阴", 3), ("龙德", 7), ("福德", 9)]:
        if li[k] != z(c, n): flag(y, k, f"印「{li[k]}」，推算「{z(c, n)}」")
    xf = x["修方凶"]; xs = x["开山凶"]; xl = x["立向凶"]; xa = x["开山立向修方凶"]
    for k, v in [("太岁", c), ("岁破", z(c, 6))]:
        if xa[k] != v: flag(y, k, f"印「{xa[k]}」，推算「{v}」")
    for k, v in [("丧门", z(c, 2)), ("吊客", z(c, -2)), ("白虎", z(c, 8))]:
        if xf[k] != v: flag(y, k, f"印「{xf[k]}」，推算「{v}」")
    if xs["死符"] != z(c, 5): flag(y, "死符", f"印「{xs['死符']}」，推算「{z(c, 5)}」")
    if xl["病符"] != z(c, -1): flag(y, "病符", f"印「{xl['病符']}」，推算「{z(c, -1)}」")
    if xs["六害"] != ZHI[(7 - ZHI.index(c)) % 12]: flag(y, "六害", f"印「{xs['六害']}」")
    sh = SANHE(c)
    exp = {"申子辰": ("巳午未", "子", "辰", "戌", "卯"), "巳酉丑": ("寅卯辰", "酉", "丑", "未", "子"),
           "寅午戌": ("亥子丑", "午", "戌", "辰", "酉"), "亥卯未": ("申酉戌", "卯", "未", "丑", "午")}[sh]
    if xa["三煞"] != exp[0]: flag(y, "三煞", f"印「{xa['三煞']}」")
    if xf["大煞"] != exp[1]: flag(y, "大煞", f"印「{xf['大煞']}」，推算「{exp[1]}」")
    if xf["黄幡"] != exp[2]: flag(y, "黄幡", f"印「{xf['黄幡']}」")
    if xf["豹尾"] != exp[3]: flag(y, "豹尾", f"印「{xf['豹尾']}」")
    if xs["灸退"] != exp[4]: flag(y, "灸退", f"印「{xs['灸退']}」")
    zuo = {"申子辰": "丙丁 壬癸", "巳酉丑": "甲乙 庚辛", "寅午戌": "壬癸 丙丁", "亥卯未": "庚辛 甲乙"}[sh]
    if xa["坐煞向煞"].replace(" ", "") != zuo.replace(" ", ""): flag(y, "坐煞向煞", f"印「{xa['坐煞向煞']}」，推算「{zuo}」")

# build JSON
out = {"source": "刘道超译注《协纪辨方书 择吉术注评》上册 卷十四 年表一（PDF p399-414；p415 为扫描信息页）",
       "range": "p399-415",
       "cell_conventions": {
           "stacked": "格内竖排多字按自上而下连写（如「辰巽巳」为一格三字；月克山家「乾兑」为乾、兑两山）",
           "丙丁独火": "「X/Y」= 上字/下字（按体例上为丙火、下为丁火，丁恒在丙后一宫）；单字「中」= 印在格中部；三段「a/b/c」= 上/中/下（仅用于错位格）",
           "blank": "空格记作 \"\""},
       "month_table_sections": {
           "开山立向修方吉": ["天道", "天德", "天德合", "月德", "月德合", "月空", "阳贵人", "阴贵人", "飞天禄", "飞天马", "月紫白_一白", "月紫白_六白", "月紫白_八白", "月紫白_九紫", "三奇(按八节)"],
           "开山凶": ["月建", "月破", "月克山家", "阴府太岁"],
           "修方凶": ["天官符", "地官符", "小月建", "大月建", "飞大煞", "丙丁独火", "月游火", "劫煞", "灾煞", "月煞", "月刑", "月害", "月厌"]},
       "month_cols": MONTHS, "sanqi_cols": JIE,
       "derived_pattern_flying_table_by_zhi": {"note": "飞天禄、飞天马、阳贵人、阴贵人四行：凡所飞之支相同，12 个月逐格完全相同（与年干、年支无关）。由本册十年归纳", "table": FTAB},
       "years": []}
for y in years:
    d = D[y]
    out["years"].append({"year": y, "pages": d["pages"], "head": d["head"], "ji_text": d["ji_text"], "xiong_text": d["xiong_text"],
                         "month_tables": d["m"], "sanqi": d["sanqi"], "print_notes": d["notes"]})
out["check_flags"] = flags
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "p399-415.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(years), "years OK shape;", len(flags), "flags")
for f in flags: print(" -", f)
