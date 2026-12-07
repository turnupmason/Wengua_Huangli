# checks for m08.json: python -W ignore m08_check.py  (reports, does not fix)
import json, importlib.util, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
N = 8
D = Path(__file__).parent
REPO = Path("D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data")
J = json.loads((D / f"m{N:02d}.json").read_text(encoding="utf8"))
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
bad = 0
def rep(*a):
    global bad; bad += 1; print("  !", *a)

print("1. structure / 60-甲子 order")
if list(J["days"]) != JIAZI: rep("order", list(J["days"]))
for gz, d in J["days"].items():
    for k in ("page", "header", "ji", "xiong"):
        if not d.get(k): rep(gz, "missing", k)
    if not d["header"].startswith(gz) or not d["header"].endswith("日"): rep(gz, "header", d["header"])
    if d["zhushi_buyi"] == bool(d["yi"] or d["ji_shi"]): rep(gz, "zhushi_buyi vs yi/ji_shi")
    if not (d["yi"] or d["ji_shi"] or d["zhushi_buyi"]): rep(gz, "no yi/ji_shi")
    for lst in ("ji", "xiong", "yi", "ji_shi"):
        if len(set(d[lst])) != len(d[lst]): rep(gz, "dup in", lst)
    if set(d["yi"]) & set(d["ji_shi"]): rep(gz, "宜忌重出", set(d["yi"]) & set(d["ji_shi"]), "(note: " + "; ".join(d.get("note", [])) + ")")
pages = [d["page"] for d in J["days"].values()]
if pages != sorted(pages) or pages[0] != 94 or pages[-1] != 113: rep("pages", pages)
# 建除 cycle: 酉月 建酉, so 建除 index = (zhi - 酉) % 12
JC = "建除满平定执破危成收开闭"
for gz, d in J["days"].items():
    want = JC[(ZHI.index(gz[1]) - ZHI.index("酉")) % 12]
    if d["header"][-2] != want: rep(gz, "建除", d["header"][-2], "want", want)

print("1b. 紫白九宫 (洛书顺飞，印本格 = 洛书逆转 90°)")
STAR = "白黑碧绿黄白赤白紫"  # 1..9
for yr, c in (("孟年", 2), ("仲年", 8), ("季年", 5)):
    ctr = (c - (N - 1) - 1) % 9 + 1
    f = lambda k: STAR[(ctr + k - 1) % 9]
    L = [[f(-1), f(4), f(-3)], [f(-2), f(0), f(2)], [f(3), f(-4), f(1)]]
    ccw = [[L[r][2 - c2] for r in range(3)] for c2 in range(3)]
    if ccw != J["head"]["zibai"][yr]: rep(yr, J["head"]["zibai"][yr], "want", ccw)

print("2. rule cross-check vs B007-yueshen.shensha")
spec = importlib.util.spec_from_file_location("ys", REPO / "B007-yueshen.py"); ys = importlib.util.module_from_spec(spec); spec.loader.exec_module(ys)
KEEP = {"王日", "官日", "守日", "相日", "民日", "临日", "复日", "重日"}
mism = {}
for gz, d in J["days"].items():
    calc = {"玄武" if n == "元武" else n for n in ys.shensha(N, gz) if not n.endswith("日") or n in KEEP}  # 印本作玄武
    if N in (2, 5, 8, 11): calc.discard("天德")  # 四仲月天德在卦位，不入日
    have = set(d["ji"]) | set(d["xiong"])
    if calc != have:
        mism[gz] = {"书有推无": sorted(have - calc), "推有书无": sorted(calc - have)}
        print("  ", gz, mism[gz])
print("   mismatched days:", len(mism))

print("3. diff vs OCR draft (B007-yuebiao.json)")
draft = json.loads((REPO / "B007-yuebiao.json").read_text(encoding="utf8"))["months"][str(N)]["日"]
NORM = {"元武": "玄武", "平治道途": "平治道涂"}
tot = {"added": 0, "removed": 0}; changed = 0
for gz, d in J["days"].items():
    o = draft[gz]; line = []
    if d["header"] != gz + o["纳音"] + o["日体"] + o["建除"] + "日": line.append(f"header {gz+o['纳音']+o['日体']+o['建除']}日→{d['header']}")
    for mine, theirs in (("ji", "吉神"), ("xiong", "凶神"), ("yi", "宜"), ("ji_shi", "忌")):
        old = [NORM.get(x, x) for x in (o[theirs] or [])]
        a = [x for x in d[mine] if x not in old]; r = [x for x in old if x not in d[mine]]
        if o.get("诸事不宜") != d["zhushi_buyi"]: line.append("诸事不宜 flag")
        if a or r:
            tot["added"] += len(a); tot["removed"] += len(r)
            line.append(f"{theirs} +{a} -{r}")
    if line:
        changed += 1; print("  ", gz, f"[{o['来源']}]", "; ".join(line))
print("   days changed:", changed, tot, "(after normalising 元武→玄武, 平治道途→平治道涂)")
print("   normalisation-only counts:", sum(x == "元武" for o in draft.values() for x in o["凶神"]), "元武;",
      sum(x == "平治道途" for o in draft.values() for k in ("宜", "忌") for x in (o[k] or [])), "平治道途")
print("violations:", bad)
