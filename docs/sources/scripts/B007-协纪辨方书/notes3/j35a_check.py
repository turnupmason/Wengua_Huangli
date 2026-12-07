# Checks j35a.json (下册 p326-p375, image-verified). Run: python -W ignore j35a_check.py   (prints every violation; exit code 0 always)
import json, os, re

G = "甲乙丙丁戊己庚辛壬癸"
Z = "子丑寅卯辰巳午未申酉戌亥"
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "j35a.json"), encoding="utf-8"))
T = {t["table"]: t for t in D["tables"]}
V = []


def bad(tab, msg):
    V.append(f"[{tab}] {msg}")


CN = {"初": 0, "一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9, "十": 10}


def cnum(s):
    if not s:
        return 0
    if s == "初":
        return 0
    n = 0
    if "十" in s:
        a, _, b = s.partition("十")
        n = (CN[a] if a else 1) * 10 + (CN[b] if b else 0)
    else:
        n = CN[s]
    return n


def clock(s):  # e.g. 卯初三刻七分 -> minutes after midnight
    m = re.fullmatch(r"(.)(初|正)(.*?)刻(?:(.*?)分)?", s)
    h = (Z.index(m[1]) * 2 - 1 + (1 if m[2] == "正" else 0)) % 24
    return h * 60 + cnum(m[3]) * 15 + cnum(m[4])


def ke(s):  # 四十八刻十四分 -> minutes
    m = re.fullmatch(r"(.*?)刻(?:(.*?)分)?", s)
    return cnum(m[1]) * 15 + cnum(m[2])


# 1 推测时刻
t = T["推测时刻（京都节气日出入昼夜时刻，《通书》原表）"]
GONG = "戌酉申未午巳辰卯寅丑子亥"  # 春分 戌宫 = 0°
for r in t["rows"]:
    tag = f"{r['宫']}宫{r['度']}度"
    rise, sset, day, night = clock(r["日出"]), clock(r["日入"]), ke(r["昼"]), ke(r["夜"])
    if rise + sset != 1440:
        bad("推测时刻", f"{tag}: 日出+日入 != 24h ({r['日出']} / {r['日入']})")
    if sset - rise != day:
        bad("推测时刻", f"{tag}: 日入-日出={sset - rise}min != 昼 {r['昼']}={day}min")
    if day + night != 1440:
        bad("推测时刻", f"{tag}: 昼+夜 != 96刻 ({r['昼']} + {r['夜']})")
# mirror symmetry about 夏至 (90°) and 冬至 (270°)
lon = {}
for r in t["rows"]:
    L = GONG.index(r["宫"]) * 30 + r["度"]
    lon.setdefault(L, r)
for L, r in lon.items():
    for M in ((180 - L) % 360, (540 - L) % 360):
        if M in lon and M != L:
            s = lon[M]
            for k in ("日出", "昼", "日入", "夜"):
                if r[k] != s[k]:
                    bad("推测时刻", f"mirror {r['宫']}{r['度']} vs {s['宫']}{s['度']}: {k} {r[k]} != {s[k]}")
# equinox opposite symmetry: day(L) == night(L+180)
for L, r in lon.items():
    s = lon.get((L + 180) % 360)
    if s and r["昼"] != s["夜"]:
        bad("推测时刻", f"opposite {r['宫']}{r['度']} 昼 {r['昼']} != {s['宫']}{s['度']} 夜 {s['夜']}")

# 2 男女九宫
t = T["男女九宫（康熙五十六年奉旨改正本）"]
start = {"上元": (1, 5), "中元": (4, 2), "下元": (7, 8)}
for i, (years, cells) in enumerate(t["rows"].items()):
    ys = [years[k:k + 2] for k in range(0, len(years), 2)]
    for j, y in enumerate(ys):
        if y not in JZ or JZ.index(y) % 9 != i:
            bad("男女九宫", f"row {i} year {y} not ≡{i} mod 9")
    if len(ys) != (7 if i < 6 else 6):
        bad("男女九宫", f"row {i} has {len(ys)} years")
    for c, yuan in zip(cells, ["上元", "中元", "下元"]):
        m0, f0 = start[yuan]
        exp = f"男{'一二三四五六七八九'[(m0 - 1 - i) % 9]}女{'一二三四五六七八九'[(f0 - 1 + i) % 9]}"
        if c != exp:
            bad("男女九宫", f"row {i} {yuan}: {c} != {exp}")

# 3 长星短星 Kaoyuan arithmetic
t = T["长星短星（《历例》日数与《考原》推法）"]
for m, r in t["rows"].items():
    for n in re.findall(r"29-(\d+)=(\d+)", r[3]):
        if 29 - int(n[0]) != int(n[1]):
            bad("长星短星", f"{m}: 29-{n[0]}!={n[1]}")
    if max(r[0]) > 15 or min(r[1]) < 16:
        bad("长星短星", f"{m}: 长星 {r[0]} / 短星 {r[1]} violate 长≤15<短 (邵泰衢/按 principle)")

# 4 嫁娶周堂: rebuild from the figure ring
t = T["嫁娶周堂（逐日推算）"]
ring = t["figure_p342"]["clockwise_from_top"]
for d, (b, s_) in t["rows"].items():
    d = int(d)
    if b != ring[(d - 1) % 8]: bad("嫁娶周堂", f"大月 {d}")
    if d < 30 and s_ != ring[(ring.index("妇") - (d - 1)) % 8]: bad("嫁娶周堂", f"小月 {d}")
assert t["usable_大月"] == [3, 5, 6, 8, 11, 13, 14, 16, 19, 21, 22, 24, 27, 29, 30], t["usable_大月"]
assert t["usable_小月"] == [2, 3, 5, 8, 10, 11, 13, 16, 18, 19, 21, 24, 26, 27, 29], t["usable_小月"]

# 5 五姓修宅 by 考原 rule
t = T["五姓修宅（年；起月与年同）"]
EL = {"宫(土)": "土", "商(金)": "金", "角(木)": "木", "徵(火)": "火", "羽(水)": "水"}
ZE = dict(zip(Z, "水土木木土火火土金金土水"))
SHENG = {"木": "火", "火": "土", "土": "金", "金": "水", "水": "木"}
KE = {"木": "土", "土": "水", "水": "火", "火": "金", "金": "木"}
CS = {"木": "亥", "火": "寅", "土": "申", "金": "巳", "水": "申"}
for name, row in t["rows"].items():
    e = EL[name]
    cs = Z.index(CS[e])
    jue, tai, mu = Z[(cs + 9) % 12], Z[(cs + 10) % 12], Z[(cs + 4 + 4) % 12]
    xiaomu = Z[(Z.index(mu) + 6) % 12]
    for z, cell in zip(Z, row):
        ze = ZE[z]
        exp = []
        if z == jue: exp.append("气绝")
        if z == tai: exp.append("白虎")
        if z == mu: exp.append("大墓")
        if z == xiaomu: exp.append("小墓")
        if not exp or e in ("木", "火"):
            if KE[ze] == e: exp.append("鬼贼")
        if not exp:
            if KE[e] == ze: exp.append("害财")
            elif ze == e: exp.append("大通")
            elif SHENG[ze] == e or SHENG[e] == ze: exp.append("小通")
        if "".join(exp) != cell:
            bad("五姓修宅", f"{name} {z}年: table {cell} vs rule {''.join(exp)}")
    mon = lambda z: (Z.index(z) - 2) % 12 + 1  # 月建 -> month number
    good = sorted(mon(z) for z, c in zip(Z, row) if c in ("大通", "小通"))
    if not set(t["宜月"][name]) <= set(good): bad("五姓修宅", f"{name} 宜月 {t['宜月'][name]} not 通 months {good}")
    if sorted(t["不宜月"][name]) != sorted(mon(z) for z, c in zip(Z, row) if "墓" in c): bad("五姓修宅", f"{name} 不宜月")
    if len([m for m in t["宜月"][name] if row[(m + 1) % 12] == "大通"]) != 2: bad("五姓修宅", f"{name} 宜月 not both 大通 months")


# 6 sexagenary validity in all day lists
def days_in(obj):
    if isinstance(obj, str):
        return [obj] if len(obj) == 2 and obj[0] in G and obj[1] in Z else ([obj] if len(obj) == 2 and obj[0] in G else [])
    if isinstance(obj, list):
        return [d for x in obj for d in days_in(x)]
    if isinstance(obj, dict):
        return [d for x in obj.values() for d in days_in(x)]
    return []


for name, tb in T.items():
    if name.startswith(("推测", "男女", "长星", "嫁娶", "五姓", "年", "月神", "天星", "阳遁", "八九", "奇门", "入棺", "十干")):
        continue
    for d in days_in(tb["rows"]):
        if d not in JZ:
            bad(name, f"invalid 干支 {d}")
    # monthly: 月破 / 建 days and duplicates
    if "外(日)" in tb.get("cols", []):
        for mi, (m, r) in enumerate(tb["rows"].items()):
            allds = r["正"] + r["外"]
            if len(set(allds)) != len(allds):
                bad(name, f"{m}: duplicate day")
            jian = Z[(mi + 2) % 12]
            po = Z[(mi + 8) % 12]
            for d in allds:
                if d[1] == po:
                    bad(name, f"{m}: {d} is 月破 day (info)")
    if "日" in tb["rows"] and isinstance(tb["rows"]["日"], list):
        idx = [JZ.index(d) for d in tb["rows"]["日"] if d in JZ]
        if idx != sorted(idx) or len(set(idx)) != len(idx):
            bad(name, "通用 list not strictly in 60-甲子 order: " + " ".join(tb["rows"]["日"]))

# 7 除服 = 除日
t = T["逐月除服吉日"]
for mi, (m, r) in enumerate(t["rows"].items()):
    for d in r["正"] + r["外"]:
        if d[1] != Z[(mi + 3) % 12]:
            bad("逐月除服", f"{m} {d} not 除日")

# 8 合寿木 木建日: branch = 月建, 纳音木
NY = {JZ[i]: "金火木土金火水土金木水土火木水金火木土金火水土金木水土火木水"[i // 2] for i in range(60)}
for mi, (m, d) in enumerate(T["合寿木木建日（事类总集）"]["rows"].items()):
    if d[1] != Z[(mi + 2) % 12] or NY[d] != "木":
        bad("合寿木", f"{m} {d}: 建? {d[1] == Z[(mi + 2) % 12]} 纳音 {NY[d]}")

# 9 入殓吉时: 60 in order, cells are branches or 日出/日入
t = T["入殓吉时"]
if list(t["rows"]) != JZ:
    bad("入殓吉时", "keys not 60-甲子 order")
for k, v in t["rows"].items():
    if v not in ("日出", "日入") and not all(c in Z for c in v):
        bad("入殓吉时", f"{k}: {v}")

# 10 门光星 strip vs 按 rule
t = T["门光星"]
seq = t["printed_sequence"]
assert len(seq) == 30


def menguang(big):
    out, z = [], Z.index("寅" if big else "卯")
    for d in range(1, 31):
        if d > 1:
            z = (z + 1) % 12
            if d <= 10 and Z[z] == "戌": z = (z + 1) % 12
            if d >= 21 and Z[z] == "辰": z = (z + 1) % 12
        out.append({"寅": "白", "卯": "白", "辰": "白", "申": "白", "酉": "白", "戌": "白", "巳": "丫", "午": "丫", "未": "丫"}.get(Z[z], "人"))
    return out


for d, (b, s) in t["rows"].items():
    d = int(d)
    if menguang(True)[d - 1] != b:
        bad("门光星", f"大月 day {d}: strip {b} vs rule {menguang(True)[d - 1]}")
    if d <= 29 and menguang(False)[d - 1] != s:
        bad("门光星", f"小月 day {d}: strip {s} vs rule {menguang(False)[d - 1]}")

# 11 年干神
t = T["年干神（官星等）"]
LU = dict(zip(G, "寅卯巳午巳午申酉亥子"))
GUAN = {g: G[(G.index(g) + (7 if G.index(g) % 2 == 0 else 5)) % 10] for g in G}  # 正官 = 克我异性
EARTH = {"戊": "辰戌", "己": "丑未"}
LIUHE = dict(zip(Z, "丑子亥戌酉申未午巳辰卯寅"))
ok_rows = dict(t["rows"], **t.get("rows_reconstructed", {}))
for i, g in enumerate(G):
    gs = GUAN[g]
    exp_guan = gs + (EARTH.get(gs) or LU[gs])
    if ok_rows["官星"][i] != exp_guan: bad("年干神", f"官星 {g}: {ok_rows['官星'][i]} vs {exp_guan}")
    if t["rows"]["官星"][i] != exp_guan: bad("年干神", f"官星 {g} printed {t['rows']['官星'][i]!r} (reconstructed {exp_guan})")
    if ok_rows["催官"][i] != "".join(LIUHE[c] for c in exp_guan[1:]): bad("年干神", f"催官 {g}")
    pian = G[(G.index(g) + 6) % 10] if G.index(g) % 2 == 0 else G[(G.index(g) + 6) % 10]
    exp_gui = (EARTH.get(pian, "")[::-1] if pian in EARTH else LU[pian])
    if set(ok_rows["干鬼"][i]) != set(EARTH.get(pian) or LU[pian]): bad("年干神", f"干鬼 {g}: {ok_rows['干鬼'][i]} vs {pian}")
    yr = Z[(Z.index(LU[g]) + 1) % 12]
    if ok_rows["羊刃"][i] != yr: bad("年干神", f"羊刃 {g}")
    if ok_rows["飞刃"][i] != Z[(Z.index(yr) + 6) % 12]: bad("年干神", f"飞刃 {g}")
    if t["rows"]["飞刃"][i] != Z[(Z.index(yr) + 6) % 12]: bad("年干神", f"飞刃 {g} printed {t['rows']['飞刃'][i]!r}")
    shi = G[(G.index(g) + 2) % 10]
    if ok_rows["文昌星"][i] != LU[shi]: bad("年干神", f"文昌 {g}")
t = T["年干神（魁名星等）"]
EL = dict(zip(G, "木木火火土土金金水水"))
BR = {"木": "寅卯", "火": "巳午", "土": "辰戌丑未", "金": "申酉", "水": "亥子"}
SHENGBY = {"木": "水", "火": "木", "土": "火", "金": "土", "水": "金"}
rows = dict(t["rows"], **t.get("rows_reconstructed", {}))
for i, g in enumerate(G):
    if set(rows["魁名星"][i]) != set(BR[EL[g]]): bad("年干神2", f"魁名 {g} {rows['魁名星'][i]}")
    if set(rows["天财星"][i]) != set(BR[SHENGBY[EL[g]]]): bad("年干神2", f"天财 {g} {rows['天财星'][i]}")
    a, b = rows["文魁星"][i]
    if LIUHE[a] != b: bad("年干神2", f"文魁 {g}: {a}{b} not 六合")
    if ZE[a] != SHENG[EL[g]]: bad("年干神2", f"文魁 {g}: {a} not 我生")
# rule rows for 三合 / 纳甲 (independent of the JSON)
SANHE_START = {z: "申巳寅亥"[i % 4] for i, z in enumerate(Z)}  # 申子辰 start 申 ...
def sanhe(k): return [Z[(Z.index(SANHE_START[z]) + k) % 12] for z in Z]
REC = {"年支神（三合起例 上）": dict(zip(T["年支神（三合起例 上）"]["rows"], [sanhe(k) for k in range(5)])),
       "年支神（三合起例 下）": dict(zip(T["年支神（三合起例 下）"]["rows"], [sanhe(k) for k in range(5, 12)]))}
def dun(g, target):  # 五虎遁: months 寅..丑 whose stem is target
    s0 = "丙戊庚壬甲"[G.index(g) % 5]
    return {Z[(2 + m) % 12] for m in range(12) if G[(G.index(s0) + m) % 10] == target}
GUA = dict(zip(G, "乾坤艮兑坎离震巽乾坤"))
REC["年干神（纳甲遁干起例）"] = {
    "天帑星(纳甲)": [GUA[g] for g in G],
    "甲·穿山罗喉": ["".join(sorted(dun(g, "甲"))) for g in G],
    "山家困龙(甲乙之间)": T["年干神（纳甲遁干起例）"]["rows"]["山家困龙(甲乙之间)"],
    "乙·天禁朱雀": ["".join(dun(g, "乙")) for g in G],
    "丙丁·独火": ["".join(dun(g, "丙") | dun(g, "丁")) for g in G],
    "戊己·都天": ["".join(dun(g, "戊") | dun(g, "己")) for g in G],
    "庚辛·天金神": ["".join(dun(g, "庚") | dun(g, "辛")) for g in G],
    "壬癸·水德": ["".join(dun(g, "壬") | dun(g, "癸")) for g in G]}
for name in ("年支神（三合起例 上）", "年支神（三合起例 下）", "年干神（纳甲遁干起例）"):
    t = T[name]
    for k, rec in t.get("rows_reconstructed", {}).items():
        if [set(x) for x in rec] != [set(x) for x in REC[name][k]]: bad(name, f"{k}: rows_reconstructed differs from rule")
    for k, row in t["rows"].items():
        rec = t["rows_reconstructed"].get(k) or REC[name][k]
        diff = [f"{c}:{p or '空'}→{r}" for c, p, r in zip(t["cols"][1:], row, rec) if set(p) != set(r)]
        if diff:
            bad(name, f"{k} printed≠rule: " + " ".join(diff))
t = T["年支神（岁厌起例）"]
for k, (name, row) in enumerate(t["rows"].items()):
    exp = [Z[(k - i) % 12] for i in range(12)]
    diff = [f"{Z[i]}:{p or '空'}→{e}" for i, (p, e) in enumerate(zip(row, exp)) if p != e]
    if diff:
        bad("岁厌起例", f"{name}: " + " ".join(diff))
# 月神
t = T["月神（四时起例）"]["rows"]
for i, (a, b) in enumerate(zip(t["太岁游"], t["净栏煞"])):
    opp = dict(zip("乾坤艮巽", "巽艮坤乾"))
    if opp[a] != b: bad("月神", "净栏煞 not 对冲")
# 天星吉时 = 黄道
t = T["天星吉时"]
offs = {"青龙": 0, "明堂": 1, "金匮": 4, "天德": 5, "玉堂": 7, "司命": 10}
qing = dict(zip(Z, "申戌子寅辰午申戌子寅辰午"))
for k, row in t["rows"].items():
    for z, cell in zip(Z, row[1:]):
        if cell != Z[(Z.index(qing[z]) + offs[row[0]]) % 12]:
            bad("天星吉时", f"{k} {z}")
verse = t["verse"]
if [i for i, c in enumerate(verse) if c in "道远通达遥还"] != [0, 1, 4, 5, 7, 10]:
    bad("天星吉时", "辶 chars not at 黄道 positions")
# row lengths
for name, tb in T.items():
    if not name.startswith(("年", "五姓", "天星")):
        continue
    n = len(tb["cols"]) - 1
    for k, row in tb["rows"].items():
        if len(row) != n:
            bad(name, f"row {k} has {len(row)} cells, expected {n}")

print(f"{len(V)} violations")
for v in V:
    print(" -", v)
