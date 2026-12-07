# 校验 m06.json：60 日次序与字段、建除/日体/纳音、与 B007-yueshen.py 推算比对、与 OCR 草稿差异计数
import json, importlib.util
REPO = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/"
d = json.load(open("m06.json", encoding="utf-8"))
G, Z = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
bad = []
assert list(d["days"]) == JZ, "60 甲子次序不合"
JC = "建除满平定执破危成收开闭"; NY = "海中金炉中火大林木路傍土剑锋金山头火涧下水城头土白蜡金杨柳木泉中水屋上土霹雳火松柏木长流水砂石金山下火平地木壁上土金箔金覆灯火天河水大驿土钗钏金桑柘木大溪水沙中土天上火石榴木大海水"
WX = dict(zip(G, "木木火火土土金金水水")); WZ = dict(zip(Z, "水土木木土火火土金金土水"))
SHENG = {"木": "火", "火": "土", "土": "金", "金": "水", "水": "木"}; KE = {"木": "土", "土": "水", "水": "火", "火": "金", "金": "木"}
for i, gz in enumerate(JZ):
    v = d["days"][gz]; h = v["header"]
    for k in ("page", "header", "ji", "xiong"):
        if k not in v: bad.append(f"{gz} 缺 {k}")
    if not (v["yi"] or v["ji_shi"] or v["zhushi_buyi"]): bad.append(f"{gz} 无宜忌")
    if v["zhushi_buyi"] and (v["yi"] or v["ji_shi"]): bad.append(f"{gz} 诸事不宜却有宜忌")
    if not h.startswith(gz) or not h.endswith("日"): bad.append(f"{gz} 表头 {h}")
    ny = NY[(i // 2) * 3:(i // 2) * 3 + 3]
    if h[2:5] != ny: bad.append(f"{gz} 纳音 印「{h[2:5]}」 常例「{ny}」")
    jc = JC[(Z.index(gz[1]) - Z.index("未")) % 12]  # 未月建未
    if h[-2] != jc: bad.append(f"{gz} 建除 印「{h[-2]}」 推「{jc}」")
    a, b = WX[gz[0]], WZ[gz[1]]  # 日体：支生干义、干生支宝、干克支制、支克干伐、同专
    t = "专" if a == b else "义" if SHENG[b] == a else "宝" if SHENG[a] == b else "制" if KE[a] == b else "伐"
    if h[-3] != t: bad.append(f"{gz} 日体 印「{h[-3]}」 推「{t}」")
pp = [v["page"] for v in d["days"].values()]
if pp != sorted(pp) or pp[0] < 48 or pp[-1] > 69: bad.append("页码不单调或越界")
for k, g in d["head"]["zibai"].items():
    if len(g) != 3 or any(len(r) != 3 for r in g): bad.append(f"紫白 {k} 行列数")
# 月九星：中宫应为 孟六白、仲三碧、季九紫
for k, c in (("孟年", "白"), ("仲年", "碧"), ("季年", "紫")):
    if d["head"]["zibai"][k][1][1] != c: bad.append(f"紫白 {k} 中宫 {d['head']['zibai'][k][1][1]}≠{c}")
print("结构问题：", bad or "无")

sp = importlib.util.spec_from_file_location("ys", REPO + "B007-yueshen.py"); ys = importlib.util.module_from_spec(sp); sp.loader.exec_module(ys)
KEEP = {"王日", "官日", "守日", "相日", "民日", "临日", "复日", "重日"}
ALIAS = {"玄武": "元武"}  # 印本用「玄武」，推算脚本沿四库避讳作「元武」，同一神
print("\n与推算不合（书＝图上所印）：")
n = 0
for gz in JZ:
    v = d["days"][gz]
    calc = {x for x in ys.shensha(6, gz) if not x.endswith("日") or x in KEEP}
    book = {ALIAS.get(x, x) for x in v["ji"] + v["xiong"]}
    if calc != book:
        n += 1; print(f"  {gz} p{v['page']}  书有算无 {sorted(book - calc)}  算有书无 {sorted(calc - book)}")
    dup = set(v["ji"]) & set(v["xiong"])
    if dup: print(f"  {gz} 吉凶两栏重出 {dup}")
print("  合计", n, "日")

dr = json.load(open(REPO + "B007-yuebiao.json", encoding="utf-8"))["months"]["6"]["日"]
print("\n与 OCR 草稿差异（+图有稿无 / -稿有图无）：")
tot = 0
for gz in JZ:
    v, o = d["days"][gz], dr.get(gz, {})
    diff = []
    for k, ok in (("ji", "吉神"), ("xiong", "凶神"), ("yi", "宜"), ("ji_shi", "忌")):
        a, b = v[k], o.get(ok, [])
        add, rem = [x for x in a if x not in b], [x for x in b if x not in a]
        if add or rem: diff.append(f"{k}: +{add} -{rem}")
    if bool(o.get("诸事不宜")) != v["zhushi_buyi"]: diff.append("诸事不宜不同")
    ny = o.get("纳音", "") + o.get("日体", "") + o.get("建除", "")
    if v["header"][2:-1] != ny: diff.append(f"表头 稿「{ny}」 图「{v['header'][2:-1]}」")
    if diff: tot += 1; print(f"  {gz}: " + "；".join(diff))
print("  有差异日数", tot)
