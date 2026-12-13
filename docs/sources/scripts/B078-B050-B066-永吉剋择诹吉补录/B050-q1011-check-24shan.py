# B050 q1011 自检：《剋择讲义》第十、十一期（书页 633–720）二十四山总局与六十年表。
# 读 docs/sources/data/B050-24shan.json，先套 B050-q1011-jiaozheng.json 的改正（只在内存里），再核：
#  ① 结构：六十甲子齐、每年二十四山齐、每格两行各四字；诸杀值里不夹整理记录（「#」）。
#  ② 年表定位：太岁、岁破、官符、八座、劫灾杀、坐杀、向杀、年空、巡山罗睺、穿山罗睺、剑锋等出现的山必须落在归纳位置
#     （例外只许 jiaozheng.printed_as_is 列明的原印之误）。
#  ③ 山页与年表互证：剑锋杀年、巡山／坐山罗睺年、白虎方年。
#  ④ 山运纳音与《协纪》年表年克山家（apps/huangli/server/data/B007-kaishan.json）逐格互证：应 1440 格全合。
# 用法：python -I B050-q1011-check-24shan.py   （在仓库任意位置运行；不改任何文件）
import json, os, re, sys, copy
sys.stdout.reconfigure(encoding="utf-8")
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", ".."))
D = json.load(open(os.path.join(ROOT, "docs/sources/data/B050-24shan.json"), encoding="utf-8"))
J = json.load(open(os.path.join(ROOT, "docs/sources/data/B050-q1011-jiaozheng.json"), encoding="utf-8"))
K = json.load(open(os.path.join(ROOT, "apps/huangli/server/data/B007-kaishan.json"), encoding="utf-8"))["years"]
G, Z = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
SHAN = "壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥"
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
bad = []

# ---- 套改正（核 recorded 与现值相同，已改过的也认）
d = copy.deepcopy(D); SH = {s["shan"]: s for s in d["shan"]}; Y = d["years"]
for c in J["corrections"]:
    k = c["kind"]
    if k == "years":
        cur = Y[c["year"]][c["shan"]][c["line"]]
        if cur not in (c["recorded"], c["fix"]): bad.append(f"{c['id']} 现值「{cur}」既非 recorded 也非 fix")
        Y[c["year"]][c["shan"]][c["line"]] = c["fix"]
    elif k == "sha":
        s = SH[c["shan"]]["sha"]; cur = s[c["key"]]
        if cur.startswith(c["recorded_prefix"]): s[c["key"]] = c["fix_prefix"] + cur[len(c["recorded_prefix"]):]
        elif not cur.startswith(c["fix_prefix"]): bad.append(f"{c['id']} 现值「{cur[:12]}」对不上")
        if "add" in c: s.setdefault(c["add"]["key"], c["add"]["value"])
    elif k == "shanyun":
        for sh in c["shan"]:
            rows = SH[sh]["shanyun"]
            for old, new in c["rows"]:
                if old in rows: rows[rows.index(old)] = new
                elif new not in rows: bad.append(f"{c['id']} {sh}山 山运「{old}」对不上")
    elif k == "move_note":
        for sh in c["shan"]:
            for key, v in SH[sh]["sha"].items():
                if "#" in v:
                    SH[sh]["sha"][key] = re.split(r"(\\n|\n)#", v)[0]
                    SH[sh]["notes"].append(v[len(SH[sh]["sha"][key]):].replace("\\n", "\n").strip())

# ---- ① 结构
assert sorted(Y) == sorted(JZ), "六十甲子不齐"
for y in JZ:
    assert sorted(Y[y]) == sorted(SHAN), f"{y} 二十四山不齐"
    for s, cell in Y[y].items():
        if not (len(cell) == 2 and all(len(x) == 4 for x in cell)): bad.append(f"格式 {y}{s} {cell}")
for s in d["shan"]:
    for k, v in s["sha"].items():
        if "#" in v: bad.append(f"诸杀值夹整理记录 {s['shan']}山 {k}")

# ---- ② 年表定位
def has(y, s, w): return any(x[:2] == w or x[2:] == w for x in Y[y][s])
def where(y, w): return {s for s in SHAN if has(y, s, w)}
n = lambda y: Z.index(y[1]); B = lambda i: Z[i % 12]
GRP = ["申子辰", "巳酉丑", "寅午戌", "亥卯未"]
grp = lambda y: next(g for g in GRP if y[1] in g)
SAN = dict(zip(GRP, ["丙巳午未丁", "甲寅卯辰乙", "壬亥子丑癸", "庚申酉戌辛"]))
OPP = dict(zip(SHAN, SHAN[12:] + SHAN[:12]))
WEI = set("艮巽坤乾")
RULES = {
    "太岁": lambda y: {y[1]}, "岁破": lambda y: {B(n(y) + 6)}, "丧门": lambda y: {B(n(y) + 2)}, "死符": lambda y: {B(n(y) + 5)},
    "白虎": lambda y: {B(n(y) + 8)}, "八座": lambda y: {B(n(y) + 9)}, "天狗": lambda y: {B(n(y) + 10)}, "病符": lambda y: {B(n(y) + 11)},
    "官符": lambda y: {dict(zip(GRP, "亥申巳寅"))[grp(y)], B(n(y) + 4)},  # 本表每年两官符：三合临官、岁前四
    "劫杀": lambda y: {dict(zip(GRP, "巳寅亥申"))[grp(y)]} | WEI, "灾杀": lambda y: {dict(zip(GRP, "午卯子酉"))[grp(y)]},
    "坐杀": lambda y: set(SAN[grp(y)]) | WEI, "三杀": lambda y: set(SAN[grp(y)]) | WEI,
    "向杀": lambda y: {OPP[s] for s in SAN[grp(y)]} | WEI,
    "年空": lambda y: {s for s in SHAN if s in dict(zip("子丑寅卯辰巳午未申酉戌亥", ["乙辛", "艮坤", "壬丙", "癸丁", "巽乾", "甲庚"] * 2))[y[1]]},
    "巡山": lambda y: {dict(zip(Z, "癸艮甲乙巽丙丁坤庚辛乾壬"))[y[1]]},
    "穿山": lambda y: set(dict(zip(G, ["戌", "申", "午", "辰", "子寅"] * 2))[y[0]]),
    "金神": lambda y: set(dict(zip(G, ["午未申酉", "辰巳", "子丑寅卯午未", "寅卯戌亥", "子丑申酉"] * 2))[y[0]]) | set(SHAN) - set(Z),
}
# 原印之误（jiaozheng.printed_as_is）：(年, 山, 词)
EXC = {("庚申", "申", "八座"), ("己丑", "戌", "官符"), ("庚戌", "亥", "官符"), ("甲子", "壬", "年空")}
hits = 0
for w, f in RULES.items():
    for y in JZ:
        for s in where(y, w) - f(y):
            if (y, s, w) not in EXC: bad.append(f"定位 {w}：{y}年 {s}山 {'／'.join(Y[y][s])}")
        hits += len(where(y, w))
for y, s, w in EXC:
    if not has(y, s, w): bad.append(f"例外表多余：{y}{s}{w}")

# ---- ③ 山页与年表互证
def page_year(v):  # 「午年 子月」「丑年」「辰年 卯月」→ 年支
    m = re.match(r"([子丑寅卯辰巳午未申酉戌亥]+)年", v.split("（")[0]); return m.group(1) if m else ""
for sh, s in SH.items():
    for key, w in (("剑锋杀", "剑锋"), ("巡山罗睺", "巡山"), ("白虎方", "白虎")):
        v = s["sha"].get(key, ""); py = page_year(v)
        if not py: continue
        ty = {y[1] for y in JZ if has(y, sh, w)}
        if ty - set(py): bad.append(f"互证 {sh}山 {key}「{v[:8]}」，年表见于 {''.join(sorted(ty))} 年")

# ---- ④ 山运纳音 × 协纪年克山家
NY = "金金火火木木土土金金火火水水土土金金木木水水土土火火木木水水金金火火木木土土金金火火水水土土金金木木水水土土火火木木水水"
KE = {"木": "土", "土": "水", "水": "火", "火": "金", "金": "木"}
GUA = {"坎": "子", "离": "午", "震": "卯", "兑": "酉"}
ok = tot = 0
zhi_hou = []  # 现行冬至后仍并计本年年克、而按本书冬至后山运已换的格
for y in JZ:
    nk = KE[NY[JZ.index(y)]]
    nian = {GUA.get(c, c) for c in K[y]["年克山家"]}; dz = {GUA.get(c, c) for c in K[y]["冬至后年克山家"]}
    for sh, s in SH.items():
        row = next(r for r in s["shanyun"] if y[0] in r.split()[0])
        if "立春后遁" in row:  # 丁酉乾亥：立春至冬至用立春后遁；冬至后用本行冬至后遁（＝次年立春后遁）
            lc = re.search(r"立春后遁..(.)", row).group(1); dzh = re.search(r"冬至后遁..(.)", row).group(1)
            pairs = [((nk == lc), sh in nian), ((nk == dzh), sh in dz)]
            if sh in nian and nk != dzh: zhi_hou.append(f"{y}{sh}")
        else:
            pairs = [((nk == row[-1]), sh in nian)]
        for a, b in pairs:
            tot += 1; ok += a == b
            if a != b: bad.append(f"年克 {y}年 {sh}山 山运「{row}」与协纪{'有' if b else '无'}年克不合")

print(f"丁酉乾亥冬至后：现行仍计本年年克而本书山运已换 {len(zhi_hou)} 格：{' '.join(zhi_hou)}")
print(f"改正 {len(J['corrections'])} 条已套；年表 1440 格结构过；定位核 {hits} 处（例外 {len(EXC)}）；山运×协纪年克 {ok}/{tot} 合")
for b in bad: print("  不合：", b)
sys.exit(1 if bad else 0)
