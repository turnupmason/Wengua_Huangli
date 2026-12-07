# python -W ignore m10_check.py : checks m10.json (十月, 卷二十九)
import json, importlib.util, os
REPO = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/"
D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "m10.json"), encoding="utf8"))
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
NAYIN = "海中金 炉中火 大林木 路傍土 剑锋金 山头火 涧下水 城头土 白蜡金 杨柳木 泉中水 屋上土 霹雳火 松柏木 长流水 砂石金 山下火 平地木 壁上土 金箔金 覆灯火 天河水 大驿土 钗钏金 桑柘木 大溪水 沙中土 天上火 石榴木 大海水".split()
JC = "建除满平定执破危成收开闭"
bad = []
# 1. structure, order, headers
assert list(D["days"]) == JZ, "days not in 六十甲子 order"
pages = [d["page"] for d in D["days"].values()]
assert pages == sorted(pages) and pages[0] == 138 and pages[-1] == 157
for i, (gz, d) in enumerate(D["days"].items()):
    for k in ("page", "header", "ji", "xiong"):
        if not d.get(k) and k != "ji": bad.append(f"{gz} missing {k}")
    if not (d["yi"] or d["ji_shi"] or d["zhushi_buyi"]): bad.append(f"{gz} no 宜/忌/诸事不宜")
    exp = gz + NAYIN[i // 2] + "?" + JC[(ZHI.index(gz[1]) - ZHI.index("亥")) % 12] + "日"
    h = d["header"]
    if len(h) != len(exp) or any(a != b and b != "?" for a, b in zip(h, exp)):
        bad.append(f"{gz} header {h} != expected pattern {exp}")
    if h[5] not in "宝义制专伐" if len(h) == 8 else True: bad.append(f"{gz} 日体 cell {h}")
for k, g in D["head"]["zibai"].items():
    assert len(g) == 3 and all(len(r) == 3 for r in g), k
print("1. structure: 60 days in order;", "header/structure issues:", *bad, sep="\n   ") if bad else print("1. structure OK")
# 2. rule cross-check
s = importlib.util.spec_from_file_location("ys", REPO + "B007-yueshen.py"); ys = importlib.util.module_from_spec(s); s.loader.exec_module(ys)
KEEP = {"王日", "官日", "守日", "相日", "民日", "临日", "复日", "重日"}
ALIAS = {"玄武": "元武", "傲水龙": "触水龙", "大财": "大败", "鸣次": "鸣吠", "阴神": "除神", "圣": "圣心"}  # 印本异写/印误 → 推算名
print("2. rule mismatches (book vs shensha(10,gz)); aliases applied:", ALIAS)
n = 0
for gz, d in D["days"].items():
    calc = {x for x in ys.shensha(10, gz) if not x.endswith("日") or x in KEEP}
    book = {ALIAS.get(x, x) for x in d["ji"] + d["xiong"]}
    if book != calc:
        n += 1; print(f"   {gz} p{d['page']}: book-only {sorted(book - calc)}  calc-only {sorted(calc - book)}")
print(f"   {n} days differ")
# 3. vs OCR draft
Y = json.load(open(REPO + "B007-yuebiao.json", encoding="utf8"))["months"]["10"]["日"]
F = {"ji": "吉神", "xiong": "凶神", "yi": "宜", "ji_shi": "忌"}
tot = {"added": 0, "removed": 0}; changed_days = 0
print("3. differences vs OCR draft (B007-yuebiao.json months[10]):")
for gz, d in D["days"].items():
    o = Y.get(gz); msgs = []
    if o is None: print(f"   {gz}: missing in draft"); continue
    for f, of in F.items():
        a, b = d[f], (o[of] or [])
        add = [x for x in a if x not in b]; rem = [x for x in b if x not in a]
        if add or rem: msgs.append(f"{of} +{add} -{rem}"); tot["added"] += len(add); tot["removed"] += len(rem)
    if bool(o["诸事不宜"]) != d["zhushi_buyi"]: msgs.append("诸事不宜 differs")
    if msgs: changed_days += 1; print(f"   {gz}: " + "; ".join(msgs))
print(f"   days changed: {changed_days}; names added {tot['added']}, removed {tot['removed']}")
