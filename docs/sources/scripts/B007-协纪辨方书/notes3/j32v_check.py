# Check j32v.json: shape, 60-甲子 order, 五鼠遁 hours, every cell vs 卷七 起例, 贵登 formula, 四大吉时 天将. Reports, never fixes.
import json, sys, os
sys.stdout.reconfigure(encoding="utf-8")
H = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(H, "j32v.json"), encoding="utf-8"))
G = "甲乙丙丁戊己庚辛壬癸"; Z = "子丑寅卯辰巳午未申酉戌亥"
zi = Z.index; bad = []
days = [G[i % 10] + Z[i % 12] for i in range(60)]
assert list(d["shichen"]) == days, "day order"
TY = dict(zip(G, ["未丑", "申子", "酉亥", "亥酉", "丑未", "子申", "丑未", "寅午", "卯巳", "巳卯"]))
TG = dict(zip(G, ["酉", "申", "子", "亥", "卯", "寅", "午", "巳", "丑未", "辰戌"]))
FX = dict(zip(G, ["寅", "丑亥", "子戌", "酉", "申", "未", "午", "巳", "辰", "卯"]))
LU = dict(zip(G, "寅卯巳午巳午申酉亥子"))
XI = dict(zip(G, "寅戌申午辰寅戌申午辰"))
WB = dict(zip(G, ["午", "巳", "辰", "卯", "寅", "丑亥", "子戌", "酉", "申", "未"]))
LK = dict(zip(G, ["申酉", "午未", "辰巳", "寅卯", "子丑戌亥"] * 2))
MA = {**{b: "寅" for b in "申子辰"}, **{b: "申" for b in "寅午戌"}, **{b: "亥" for b in "巳酉丑"}, **{b: "巳" for b in "亥卯未"}}
HE = dict(zip(Z, "丑子亥戌酉申未午巳辰卯寅"))
HAI = dict(zip(Z, "未午巳辰卯寅丑子亥戌酉申"))
XING = dict(zip(Z, "卯戌巳子辰申午丑寅酉未亥"))
DAO = "青龙 明堂 天刑 朱雀 金匮 宝光 白虎 玉堂 天牢 玄武 司命 勾陈".split()
QL = dict(zip(Z, "申戌子寅辰午申戌子寅辰午"))
HUANG = {"青龙", "明堂", "金匮", "宝光", "玉堂", "司命"}
n_cells = n_ok = 0
for i, day in enumerate(days):
    rows = d["shichen"][day]
    if len(rows) != 12: bad.append(f"{day}: {len(rows)} rows")
    g, b = day[0], day[1]
    start = "甲丙戊庚壬"[G.index(g) % 5]
    xk = (zi(b) - G.index(g)) % 12  # 旬首支 index
    kong = Z[(xk + 10) % 12] + Z[(xk + 11) % 12]
    for j, r in enumerate(rows):
        h = Z[j]
        hour = G[(G.index(start) + j) % 10] + h
        if r["hour"] != hour or r["shi"] != h + "时": bad.append(f"{day}{h}: hour {r['hour']}≠{hour}")
        exp = set()
        for name, hit in [("天乙贵人", h in TY[g]), ("天官贵人", h in TG[g]), ("福星贵人", h in FX[g]), ("日禄", h == LU[g]),
                          ("喜神", h == XI[g]), ("日马", h == MA[b]), ("日建", h == b), ("日合", h == HE[b]),
                          ("五不遇", h in WB[g]), ("路空", h in LK[g]), ("日破", zi(h) == (zi(b) + 6) % 12),
                          ("日害", h == HAI[b]), ("日刑", h == XING[b]), ("旬空", h in kong)]:
            if hit: exp.add(name)
        exp.add(DAO[(j - zi(QL[b])) % 12])
        got = set(r["ji"] + r["xiong"])
        n_cells += 1
        if got == exp: n_ok += 1
        elif not r.get("source"):
            bad.append(f"六十日 {day}{h}时 印「{r['printed']}」 缺{sorted(exp - got)} 多{sorted(got - exp)}" + (" [flag]" if r.get("flag") else " [未 flag!]"))
        elif got != exp: bad.append(f"重建格不合起例 {day}{h}")
        for n in r["ji"]:
            if n in DAO and n not in HUANG: bad.append(f"{day}{h}: {n} in ji")
        for n in r["xiong"]:
            if n in HUANG: bad.append(f"{day}{h}: {n} in xiong")
print(f"六十日: {n_cells} 格, 合起例 {n_ok}")
# 贵登天门: 时 = 月将 + (亥 − 贵人); 贵人支须是该干的阳/阴贵
YANG = dict(zip(G, "未申酉亥丑子丑寅卯巳")); YIN = dict(zip(G, "丑子亥酉未申未午巳卯"))
nr = 0
for k, s in d["guideng"]["sections"].items():
    J = s["jiang"]
    for r in s["rows"]:
        nr += 1
        yy, gb = r["gui"][0:2], r["gui"][2]
        if r["jiang_jia"] != f"月将{J}加{r['shi']}": bad.append(f"贵登 {k}{r['day']}{r['shi']}: {r['jiang_jia']}")
        if Z[(zi(J) + 11 - zi(gb)) % 12] != r["shi"]: bad.append(f"贵登 {k}{r['day']}{r['shi']}时 公式不合: {r['gui']}")
        want = YANG[r["day"]] if yy == "阳贵" else YIN[r["day"]]
        if gb != want: bad.append(f"贵登 {k}{r['day']}{r['shi']}时 印「{r['gui']}」: {r['day']}{yy}应为{want}")
print(f"贵登天门: {nr} 行")
# 四大吉时: 天将 at hour = 月将加时后乘月将之将; accept 阳贵 or 阴贵 derivation, report neither
JIANG = "天乙 腾蛇 朱雀 六合 勾陈 青龙 天空 白虎 太常 玄武 太阴 天后".split()
HR = {"甲": "卯", "丙": "午", "庚": "酉", "壬": "子", "艮": "寅", "巽": "巳", "坤": "申", "乾": "亥", "癸": "丑", "乙": "辰", "丁": "未", "辛": "戌"}
USE = {"甲丙庚壬": "雨水小满处暑小雪", "艮巽坤乾": "春分夏至秋分冬至", "癸乙丁辛": "谷雨大暑霜降大寒"}
J2 = {k: s["jiang"] for k, s in d["guideng"]["sections"].items()}
def tj(J, h, gb):
    p = (zi(gb) - zi(J) + zi(h)) % 12
    k = (zi(h) - p) % 12 if Z[p] in "亥子丑寅卯辰" else (p - zi(h)) % 12
    return JIANG[k]
nc = 0
for k, s in d["sida"]["sections"].items():
    if k not in USE[s["use"]]: bad.append(f"四大 {k} 用{s['use']} 不合孟仲季")
    if len(s["rows"]) != 9: bad.append(f"四大 {k}: {len(s['rows'])} 行")
    for dg, cells in s["rows"].items():
        g = dg[0]
        if len(cells) != 4 or [c[0] for c in cells] != list(s["use"]): bad.append(f"四大 {k}{dg}: 列 {cells}")
        for c in cells:
            nc += 1
            h = HR[c[0]]; ya, yi = tj(J2[k], h, YANG[g]), tj(J2[k], h, YIN[g])
            if c[1:] not in (ya, yi): bad.append(f"四大 {k}{dg}{c[0]}: 印{c[1:]} 阳贵得{ya} 阴贵得{yi}")
print(f"四大吉时: {nc} 格")
print(f"不合 {len(bad)} 处:"); print("\n".join(bad))
