# check m11.json: structure, 60-甲子 order, header 纳音/日体/建除, 紫白 grids, rule cross-check, diff vs OCR draft
import json, importlib.util
from pathlib import Path
H = Path(__file__).parent
REPO = Path("D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data")
d = json.loads((H / "m11.json").read_text(encoding="utf-8"))
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
bad = []
# 1 structure + order
if list(d["days"]) != JZ: bad.append("days not in 60-甲子 order")
NAYIN = "海中金 炉中火 大林木 路傍土 剑锋金 山头火 涧下水 城头土 白蜡金 杨柳木 井泉水 屋上土 霹雳火 松柏木 长流水 砂石金 山下火 平地木 壁上土 金箔金 覆灯火 天河水 大驿土 钗钏金 桑柘木 大溪水 沙中土 天上火 石榴木 大海水".split()
WX = dict(zip(GAN, "木木火火土土金金水水")); WX.update(dict(zip(ZHI, "水土木木土火火土金金土水")))
SHENG = {"木": "火", "火": "土", "土": "金", "金": "水", "水": "木"}
KE = {"木": "土", "土": "水", "水": "火", "火": "金", "金": "木"}
JC = "建除满平定执破危成收开闭"
pages = set()
for i, gz in enumerate(JZ):
    v = d["days"].get(gz)
    if not v: bad.append(f"{gz} missing"); continue
    pages.add(v["page"])
    for k in ("page", "header", "ji", "xiong"):
        if k not in v: bad.append(f"{gz} no {k}")
    if not (v["yi"] or v["ji_shi"] or v["zhushi_buyi"]): bad.append(f"{gz} no 宜/忌/诸事不宜")
    g, z = WX[gz[0]], WX[gz[1]]
    ti = "专" if g == z else "义" if SHENG[z] == g else "宝" if SHENG[g] == z else "制" if KE[g] == z else "伐"
    exp = gz + NAYIN[i // 2] + ti + JC[(ZHI.index(gz[1]) - 0) % 12] + "日"  # 子月建子
    if v["header"] != exp: bad.append(f"{gz} header {v['header']} != {exp}")
    for k in ("ji", "xiong", "yi", "ji_shi"):
        if len(set(v[k])) != len(v[k]): bad.append(f"{gz} dup in {k}")
    if set(v["yi"]) & set(v["ji_shi"]): bad.append(f"{gz} 宜忌重叠 {set(v['yi']) & set(v['ji_shi'])}")
# 紫白: centers 一白/七赤/四绿 for 11月 孟仲季; printed layout offsets from center
C = "白黑碧绿黄白赤白紫"  # 1..9
OFF = [[6, 2, 1], [4, 0, 5], [8, 7, 3]]
for yr, c in (("孟年", 1), ("仲年", 7), ("季年", 4)):
    grid = d["head"]["zibai"][yr]
    if [len(r) for r in grid] != [3, 3, 3]: bad.append(f"{yr} grid shape")
    for r in range(3):
        for k in range(3):
            if grid[r][k] != C[(c - 1 + OFF[r][k]) % 9]: bad.append(f"{yr} grid {r},{k}")
print("pages", min(pages), max(pages), "| structural violations:", bad or "none")
def norm(v, n):  # printed -> probable correct; 玄武 = 元武
    n = v.get("misprint", {}).get(n, n)
    return "元武" if n == "玄武" else n
# 2 rule cross-check
sp = importlib.util.spec_from_file_location("ys", REPO / "B007-yueshen.py"); ys = importlib.util.module_from_spec(sp); sp.loader.exec_module(ys)
KEEP = {"王日", "官日", "守日", "相日", "民日", "临日", "复日", "重日"}
mism = {}
for gz in JZ:
    r = {n for n in ys.shensha(11, gz) if not n.endswith("日") or n in KEEP}
    v = d["days"][gz]; got = {norm(v, n) for n in v["ji"] + v["xiong"]}
    if r != got: mism[gz] = {"书有推无": sorted(got - r), "推有书无": sorted(r - got)}
print("rule mismatches:", len(mism))
for gz, m in mism.items(): print(" ", gz, m)
# 3 diff vs OCR draft
dr = json.loads((REPO / "B007-yuebiao.json").read_text(encoding="utf-8"))["months"]["11"]["日"]
KM = {"吉神": "ji", "凶神": "xiong", "宜": "yi", "忌": "ji_shi"}
tot = [0, 0]; diffs = {}
for gz in JZ:
    o, v = dr[gz], d["days"][gz]; row = {}
    for kd, kn in KM.items():
        a, b = {x.replace("道途", "道涂") for x in o[kd] or []}, {norm(v, x) for x in v[kn]}
        if o[kd] is None: row[kd] = "draft null"; continue
        if a != b: row[kd] = {"+": sorted(b - a), "-": sorted(a - b)}; tot[0] += len(b - a); tot[1] += len(a - b)
    if bool(o.get("诸事不宜")) != v["zhushi_buyi"]: row["诸事不宜"] = "changed"
    if row: diffs[gz] = row
print("days differing from draft:", len(diffs), "| names added", tot[0], "removed", tot[1])
for gz, r in diffs.items(): print(" ", gz, json.dumps(r, ensure_ascii=False))
