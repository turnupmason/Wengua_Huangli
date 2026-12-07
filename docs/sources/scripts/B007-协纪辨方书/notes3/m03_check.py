# 检查 m03.json：60 甲子次序与字段、纳音/日体/建除、紫白九宫、月神推算对照、与 OCR 稿差异
import json, importlib.util
from pathlib import Path
H = Path(__file__).parent
REPO = Path("D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data")
M = json.loads((H / "m03.json").read_text(encoding="utf-8"))
N = M["month"]
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
bad = []

# 1. 次序与字段
if list(M["days"]) != JZ:
    bad.append("六十甲子次序不符")
for gz, d in M["days"].items():
    for k in ("page", "header", "ji", "xiong"):
        if k not in d:
            bad.append(f"{gz} 缺 {k}")
    if not d["zhushi_buyi"] and not (d["yi"] or d["ji_shi"]):
        bad.append(f"{gz} 无宜忌亦非诸事不宜")
    if d["zhushi_buyi"] and (d["yi"] or d["ji_shi"]):
        bad.append(f"{gz} 诸事不宜却有宜忌")
    if not d["header"].startswith(gz):
        bad.append(f"{gz} 标题不以干支起：{d['header']}")

# 2. 纳音、日体、建除
NY = "海中金 炉中火 大林木 路傍土 剑锋金 山头火 涧下水 城头土 白蜡金 杨柳木 井泉水 屋上土 霹雳火 松柏木 长流水 砂石金 山下火 平地木 壁上土 金箔金 覆灯火 天河水 大驿土 钗钏金 桑柘木 大溪水 沙中土 天上火 石榴木 大海水".split()
WX = {**dict.fromkeys("甲乙寅卯", "木"), **dict.fromkeys("丙丁巳午", "火"), **dict.fromkeys("戊己辰戌丑未", "土"),
      **dict.fromkeys("庚辛申酉", "金"), **dict.fromkeys("壬癸亥子", "水")}
SHENG = {"木": "火", "火": "土", "土": "金", "金": "水", "水": "木"}
KE = {"木": "土", "土": "水", "水": "火", "火": "金", "金": "木"}
JC = "建除满平定执破危成收开闭"
jian = ZHI.index("寅") + N - 1  # 月建支
for i, (gz, d) in enumerate(M["days"].items()):
    h = d["header"][2:]
    ny, ti, jc, tail = h[:3], h[3], h[4], h[5:]
    if ny != NY[i // 2]:
        bad.append(f"{gz} 纳音 {ny}≠{NY[i // 2]}")
    a, b = WX[gz[0]], WX[gz[1]]
    want = "专" if a == b else "宝" if SHENG[a] == b else "义" if SHENG[b] == a else "制" if KE[a] == b else "伐"
    if ti != want:
        bad.append(f"{gz} 日体 {ti}≠{want}")
    wj = JC[(ZHI.index(gz[1]) - jian) % 12]
    if jc != wj:
        bad.append(f"{gz} 建除 {jc}≠{wj}")
    if tail != "日":
        bad.append(f"{gz} 标题末字「{tail}」（应为日）")

# 3. 紫白九宫：月表格式 = 洛书（南上）逆时针转 90°；中宫：孟年三月九紫、仲年六白、季年三碧
NAME = {1: "白", 2: "黑", 3: "碧", 4: "绿", 5: "黄", 6: "白", 7: "赤", 8: "白", 9: "紫"}
LUO = [[4, 9, 2], [3, 5, 7], [8, 1, 6]]
def grid(c):
    g = [[(v - 5 + c - 1) % 9 + 1 for v in r] for r in LUO]
    return [[NAME[g[r][2 - k]] for r in range(3)] for k in range(3)]  # 行 k = 洛书第 (3-k) 列自上而下
CEN = {"孟年": (2 - (N - 1) - 1) % 9 + 1, "仲年": (8 - (N - 1) - 1) % 9 + 1, "季年": (5 - (N - 1) - 1) % 9 + 1}
for k, c in CEN.items():
    if M["head"]["zibai"][k] != grid(c):
        bad.append(f"紫白 {k} 与中宫 {c} 推排不合：图 {M['head']['zibai'][k]} 推 {grid(c)}")

# 4. 月神推算对照（印误字先按常名归一再比）
TYPO = {"四想": "四相", "天匮": "天医", "时队": "时阴", "劫熬": "劫煞"}
KEEP = {"王日", "官日", "守日", "相日", "民日", "临日", "复日", "重日"}
spec = importlib.util.spec_from_file_location("ys", REPO / "B007-yueshen.py")
ys = importlib.util.module_from_spec(spec); spec.loader.exec_module(ys)
mism = {}
for gz, d in M["days"].items():
    book = {TYPO.get(x, x) for x in d["ji"] + d["xiong"]}
    calc = {x for x in ys.shensha(N, gz) if not x.endswith("日") or x in KEEP}
    if book != calc:
        mism[gz] = {"书有算无": sorted(book - calc), "算有书无": sorted(calc - book)}

# 5. 与 OCR 稿差异
D = json.loads((REPO / "B007-yuebiao.json").read_text(encoding="utf-8"))["months"][str(N)]["日"]
diff = {}
for gz, d in M["days"].items():
    o = D[gz]; r = {}
    for key, ok in (("ji", "吉神"), ("xiong", "凶神"), ("yi", "宜"), ("ji_shi", "忌")):
        old, new = o.get(ok) or [], d[key]
        add, rem = [x for x in new if x not in old], [x for x in old if x not in new]
        if add or rem:
            r[key] = {"增": add, "删": rem}
        elif old != new:
            r[key] = {"次序": True}
    if bool(o.get("诸事不宜")) != d["zhushi_buyi"]:
        r["诸事不宜"] = [bool(o.get("诸事不宜")), d["zhushi_buyi"]]
    if r:
        diff[gz] = r

print("结构/推排问题:", len(bad)); [print("  ", x) for x in bad]
print("月神推算不合:", len(mism))
for gz, v in mism.items():
    print("  ", gz, json.dumps(v, ensure_ascii=False))
print("与 OCR 稿不同的日:", len(diff), " 名目增删计:",
      sum(len(x.get("增", [])) + len(x.get("删", [])) for r in diff.values() for x in r.values() if isinstance(x, dict)))
for gz, r in diff.items():
    print("  ", gz, json.dumps(r, ensure_ascii=False))
