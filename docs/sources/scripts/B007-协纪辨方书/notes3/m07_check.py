# Check m07.json: structure, 60-甲子 order, pages, 紫白 grids, rule cross-check vs B007-yueshen.shensha, diff vs OCR draft.
import json, importlib.util
SC = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad/notes3/"
RD = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/"
N = 7
m = json.load(open(SC + "m07.json", encoding="utf-8"))
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
bad = []
# 1. structure / order
if list(m["days"]) != JZ: bad.append("days not in 六十甲子 order")
for i, gz in enumerate(JZ):
    v = m["days"][gz]
    if not v["header"].startswith(gz) or not v["header"].endswith("日"): bad.append(f"{gz} header {v['header']}")
    if not (v["ji"] and v["xiong"]): bad.append(f"{gz} empty ji/xiong")
    if v["zhushi_buyi"] == bool(v["yi"] or v["ji_shi"]): bad.append(f"{gz} zhushi_buyi vs yi/ji_shi inconsistent")
    if v["page"] != 72 + i // 3: bad.append(f"{gz} page {v['page']}")
    for k in ("ji", "xiong", "yi", "ji_shi"):
        if len(set(v[k])) != len(v[k]): bad.append(f"{gz} dup in {k}")
# 建除 cycle: 七月建申 → 申日建
JC = "建除满平定执破危成收开闭"
for gz in JZ:
    want = JC[(ZHI.index(gz[1]) - ZHI.index("申")) % 12]
    if m["days"][gz]["header"][-2] != want: bad.append(f"{gz} 建除 printed {m['days'][gz]['header'][-2]} expected {want}")
# 紫白: printed grid = 南上九宫 rotated 90° CCW; 七月 孟年五黄、仲年二黑、季年八白入中
COL = "白黑碧绿黄白赤白紫"
def grid(c):
    f = lambda k: COL[(c - 1 + k) % 9]          # 飞星顺飞：中 c，乾+1 兑+2 艮+3 离+4 坎+5 坤+6 震+7 巽+8
    se, s, sw, e, w, ne, n_, nw = f(8), f(4), f(6), f(7), f(2), f(3), f(5), f(1)
    return [[sw, w, nw], [s, f(0), n_], [se, e, ne]]
for k, c in (("孟年", 5), ("仲年", 2), ("季年", 8)):
    if m["head"]["zibai"][k] != grid(c): bad.append(f"紫白 {k} {m['head']['zibai'][k]} != {grid(c)}")
for k, g in m["head"]["zibai"].items():
    if len(g) != 3 or any(len(r) != 3 for r in g): bad.append(f"紫白 {k} shape")
print("STRUCTURE:", "OK" if not bad else bad)
# 2. rule cross-check
spec = importlib.util.spec_from_file_location("ys", RD + "B007-yueshen.py"); ys = importlib.util.module_from_spec(spec); spec.loader.exec_module(ys)
KEEP = {"王日", "官日", "守日", "相日", "民日", "临日", "复日", "重日"}
MIS = {"七符": "土符", "同德合": "月德合"}   # 印误 → 当作
print("RULE MISMATCHES (book-only / rule-only):")
for gz in JZ:
    v = m["days"][gz]
    book = {MIS.get(x, x) for x in v["ji"] + v["xiong"]}
    rule = {x for x in ys.shensha(N, gz) if not x.endswith("日") or x in KEEP}
    a, b = sorted(book - rule), sorted(rule - book)
    if a or b: print(" ", gz, "书有算无", a, "算有书无", b)
# 3. diff vs OCR draft
d = json.load(open(RD + "B007-yuebiao.json", encoding="utf-8"))["months"][str(N)]["日"]
print("DIFF VS OCR DRAFT (added / removed per list):")
tot = 0
for gz in JZ:
    v, o = m["days"][gz], d[gz]
    for k, ok in (("ji", "吉神"), ("xiong", "凶神"), ("yi", "宜"), ("ji_shi", "忌")):
        old = o[ok] or []
        add, rem = [x for x in v[k] if x not in old], [x for x in old if x not in v[k]]
        if add or rem or (not add and not rem and v[k] != old):
            tot += 1; print(" ", gz, k, "+", add, "-", rem, "(order only)" if not add and not rem else "")
print("changed lists:", tot)
