# 检查 notes3/m12.json：六十甲子顺序与字段、纳音/日体/建除推算、紫白九宫、与 B007-yueshen.shensha 互校、与 OCR 草稿差异
import json, importlib.util, sys
sys.stdout.reconfigure(encoding="utf-8")
S = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad/"
R = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/"
d = json.load(open(S + "notes3/m12.json", encoding="utf-8"))
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
bad = []
# 1 顺序与字段
if list(d["days"]) != JZ: bad.append("days 不是六十甲子顺序")
for gz, v in d["days"].items():
    for k in ("page", "header", "ji", "xiong"):
        if not v.get(k): bad.append(f"{gz} 缺 {k}")
    if not (v["yi"] or v["ji_shi"] or v["zhushi_buyi"]): bad.append(f"{gz} 无宜忌")
    if v["zhushi_buyi"] and (v["yi"] or v["ji_shi"]): bad.append(f"{gz} 诸事不宜却有宜忌")
# 页码单调、每页 3 日
pages = [v["page"] for v in d["days"].values()]
if pages != sorted(pages) or any(pages.count(p) != 3 for p in set(pages)): bad.append(f"页码分布异常 {pages}")
# 标题：纳音、日体、建除（十二月建丑）
NY = "海中金 炉中火 大林木 路傍土 剑锋金 山头火 涧下水 城头土 白蜡金 杨柳木 井泉水 屋上土 霹雳火 松柏木 长流水 砂石金 山下火 平地木 壁上土 金箔金 覆灯火 天河水 大驿土 钗钏金 桑柘木 大溪水 沙中土 天上火 石榴木 大海水".split()
WX = dict(zip(GAN, "木木火火土土金金水水")); WX.update(dict(zip(ZHI, "水土木木土火火土金金土水")))
SHENG = {"木": "火", "火": "土", "土": "金", "金": "水", "水": "木"}
KE = {"木": "土", "土": "水", "水": "火", "火": "金", "金": "木"}
JC = "建除满平定执破危成收开闭"
def tiyi(g, z):
    a, b = WX[g], WX[z]
    return "专" if a == b else "义" if SHENG[b] == a else "宝" if SHENG[a] == b else "制" if KE[a] == b else "伐"
for i, gz in enumerate(JZ):
    h = d["days"][gz]["header"]
    exp = gz + NY[i // 2] + tiyi(*gz) + JC[(ZHI.index(gz[1]) - 1) % 12] + "日"
    if h != exp: bad.append(f"标题 {gz}: 印「{h}」 推「{exp}」")
# 紫白：中宫 孟9 仲6 季3；排法与卷首他月同（上=西? 照本页：中左=c+4 中右=c+5 上中=c+2 下中=c+7 左上=c+6 右上=c+1 左下=c+8 右下=c+3）
NAME = dict(zip(range(1, 10), "白黑碧绿黄白赤白紫"))
for yr, c in (("孟年", 9), ("仲年", 6), ("季年", 3)):
    f = lambda k: NAME[(c + k - 1) % 9 + 1]
    exp = [[f(6), f(2), f(1)], [f(4), f(0), f(5)], [f(8), f(7), f(3)]]
    if d["head"]["zibai"][yr] != exp: bad.append(f"紫白 {yr} {d['head']['zibai'][yr]} != {exp}")
print("== 结构/标题/紫白 问题 ==")
print("\n".join(bad) or "无")
# 2 与推算互校
spec = importlib.util.spec_from_file_location("ys", R + "B007-yueshen.py"); ys = importlib.util.module_from_spec(spec); spec.loader.exec_module(ys)
KEEP = {"王日", "官日", "守日", "相日", "民日", "临日", "复日", "重日"}
print("\n== 与 shensha(12, gz) 不合（书=图上所印） ==")
nm = 0
for gz, v in d["days"].items():
    calc = {n for n in ys.shensha(12, gz) if not n.endswith("日") or n in KEEP}
    book = set(v["ji"]) | set(v["xiong"])
    a, b = sorted(book - calc), sorted(calc - book)
    if a or b:
        nm += 1; print(f"{gz} p{v['page']}  书有算无 {a}  算有书无 {b}")
print("不合日数", nm)
# 3 与 OCR 草稿比较（先把全书一贯的字形/断项归一：碨→硙、涂→途、开仓库+出货财→开仓库出货财）
dr = json.load(open(R + "B007-yuebiao.json", encoding="utf-8"))["months"]["12"]["日"]
def norm(lst):
    lst = lst or []  # 草稿己未、庚申忌为 null（取自 B066）
    out, i = [], 0
    while i < len(lst):
        x = lst[i].replace("碨", "硙").replace("道涂", "道途")
        if x == "开仓库" and i + 1 < len(lst) and lst[i + 1] == "出货财": x = "开仓库出货财"; i += 1
        out.append(x); i += 1
    return out
print("\n== 与 OCR 草稿差异（归一后；+ 图有草稿无，- 草稿有图无） ==")
tot = {"days": 0, "add": 0, "rem": 0}
for gz, v in d["days"].items():
    o = dr.get(gz)
    if o is None: print(f"{gz}: 草稿缺此日"); tot["days"] += 1; continue
    line = [] if "缺此日" not in o.get("来源", "") else ["[草稿此日取自 B066，忌缺]"]
    for k, ok in (("ji", "吉神"), ("xiong", "凶神"), ("yi", "宜"), ("ji_shi", "忌")):
        A, B = norm(v[k]), norm(o[ok])
        add = [x for x in A if x not in B]; rem = [x for x in B if x not in A]
        if A != B and not add and not rem: line.append(f"{k}:次序/重出不同")
        if add or rem: line.append(f"{k} +{add} -{rem}"); tot["add"] += len(add); tot["rem"] += len(rem)
    if bool(o.get("诸事不宜")) != v["zhushi_buyi"]: line.append(f"诸事不宜 草稿{o.get('诸事不宜')}→图{v['zhushi_buyi']}")
    exp_h = gz + o["纳音"] + o["日体"] + o["建除"] + "日"
    if exp_h != v["header"]: line.append(f"标题 草稿「{exp_h}」 图「{v['header']}」")
    if line: tot["days"] += 1; print(gz, " | ".join(line))
print("合计", tot)
