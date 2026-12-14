# B072《簠簋内传》上册 机读数据自检（S5）：格数、干支合法、口诀／规律推算比对、与已收他书同表互核、与现行常量比对
# 用法：python -X utf8 -P -E check.py      只读：docs/sources/data/ 与 apps/huangli/server/yuxiaji.ts（取常量比对，不改）
# AI 录入整理；创始人 2026-12-06 授权默认审定
import json, re, importlib.util
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
DATA = ROOT / "docs/sources/data"
d = json.loads((DATA / "B072-futsuki.json").read_text(encoding="utf-8"))
G, Z = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
M = ["正月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"]
MZ = "寅卯辰巳午未申酉戌亥子丑"  # 节月月建
WX = {**{c: e for c, e in zip(G, "木木火火土土金金水水")}, **{c: e for c, e in zip(Z, "水土木木土火火土金金土水")}}
out, bad = [], []


def ok(name, cond, msg=""):
    (out if cond else bad).append(f"{'✓' if cond else '✗'} {name}{('：' + msg) if msg else ''}")


def zi(i):
    return Z[i % 12]


def row(v):  # 月表 → 12 个值（字符串；列表拼接）
    return ["".join(v[m]) if isinstance(v[m], list) else str(v[m]) for m in M]


def strip(s):  # 「南（午）」→「南」
    return re.sub(r"（.*?）", "", s)


# ---- 1 格数与字合法 ----
cells = 0
ZHI_T = ["天牢神", "九坎日", "血忌日", "五贫日", "八贫日", "灭食日", "受死日", "无翘日", "厌日", "厌对日", "归忌日", "十死一生日", "不弔人日", "忌远行日", "忌夜行日"]
for k in ZHI_T:
    r = row(d[k]["data"]); cells += 12
    ok(f"{k} 12 格且皆地支", len(r) == 12 and all(len(x) == 1 and x in Z for x in r))
for k in ("大祸日", "狼藉日", "灭门日"):
    r = row(d["三个恶日"]["data"][k]); cells += 12
    ok(f"{k} 12 格且皆地支", all(x in Z for x in r))
for k in ("岁德日", "岁德合日", "月德日", "月德合日"):
    r = row(d["七个善日"]["data"][k]); cells += 12
    ok(f"{k} 12 格且皆天干", all(x in G for x in r))
r = row(d["七个善日"]["data"]["母仓日"]); cells += 12
ok("母仓 12 格且皆地支", all(set(x) <= set(Z) for x in r))
r = row(d["复日"]["data"]); cells += 12
ok("复日 12 格且皆两天干", all(len(x) == 2 and set(x) <= set(G) for x in r))
for k in ("赤口日", "赤舌日", "往亡日"):
    cells += 12
    ok(f"{k} 12 格且为整数", [type(d[k]["data"][m]) for m in M] == [int] * 12)
bj = d["八将神"]["data"]; cells += 96
ok("八将神 8 神×12 年且皆地支", len(bj) == 8 and all(len(v) == 12 and set(v) <= set(Z) for v in bj.values()))
for k in ("天德神", "天道神", "月塞"):
    cells += 12; ok(f"{k} 12 格", len(d[k]["data"]) == 12)
gz_lists = d["七个善日"]["data"]["天赦日"].values(), [x for s in d["四季恶日"]["data"].values() for x in s["日"]], d["八专"]["八专间日"] + d["八专"]["八专日（推算）"], [x["起日"] for x in d["天一神"]["data"]], [x["起日"] for x in d["金神每月游行"]["data"]], [x["起日"] for x in d["金神四季游行"]["data"].values()]
for lst in gz_lists:
    lst = list(lst); cells += len(lst)
    ok(f"干支合法 {'、'.join(lst)}", all(x in JZ for x in lst))
print(f"表格格数合计 {cells}")

# ---- 2 规律推算（书内口诀或通行推法）----
y = lambda i: zi(i)
SAN = {0: 8, 4: 8, 8: 8, 2: 2, 6: 2, 10: 2, 5: 5, 9: 5, 1: 5, 11: 11, 3: 11, 7: 11}  # 支→三合局首（申子辰→申 8 等，按局首支序）
JU = lambda i: {0: "水", 4: "水", 8: "水", 2: "火", 6: "火", 10: "火", 5: "金", 9: "金", 1: "金", 11: "木", 3: "木", 7: "木"}[i]
MU = {"水": 4, "火": 10, "金": 1, "木": 7}  # 三合墓：辰戌丑未
XING = "卯戌巳子辰申午丑寅酉未亥"  # 三刑通行表（子刑卯…）
ok("八将·太岁＝年支", bj["太岁"] == list(Z))
ok("八将·岁破＝年支冲", bj["岁破"] == [y(i + 6) for i in range(12)])
ok("八将·太阴＝太岁后二辰", bj["太阴"] == [y(i - 2) for i in range(12)])
ok("八将·大将军（亥子丑酉、寅卯辰子、巳午未卯、申酉戌午）", bj["大将军"] == [{11: "酉", 0: "酉", 1: "酉", 2: "子", 3: "子", 4: "子", 5: "卯", 6: "卯", 7: "卯", 8: "午", 9: "午", 10: "午"}[i] for i in range(12)])
ok("八将·岁刑＝三刑", "".join(bj["岁刑"]) == XING)
ok("八将·黄幡＝三合墓", bj["黄幡"] == [y(MU[JU(i)]) for i in range(12)])
ok("八将·豹尾＝黄幡冲", bj["豹尾"] == [y(MU[JU(i)] + 6) for i in range(12)])
ok("八将·岁杀＝三合墓冲前一辰（申子辰未、寅午戌丑、巳酉丑辰、亥卯未戌）", bj["岁杀"] == [{"水": "未", "火": "丑", "金": "辰", "木": "戌"}[JU(i)] for i in range(12)])
ys = [strip(x) for x in row(d["月塞"]["data"])]
yz = [re.search(r"（(.)）", x).group(1) for x in row(d["月塞"]["data"])]
ok("月塞旁注支＝丑起每月进三辰、每四月退一辰", yz == [y(1 + 3 * k - k // 4) for k in range(12)])
ok("月塞方＝旁注支所在方（北东南西循环）", ys == ["北", "东", "南", "西"] * 3)
sd, sdh, yd, ydh = (row(d["七个善日"]["data"][k]) for k in ("岁德日", "岁德合日", "月德日", "月德合日"))
HE = dict(zip("甲乙丙丁戊己庚辛壬癸", "己庚辛壬癸甲乙丙丁戊"))
ok("岁德合日＝岁德日之干合", [HE[x] for x in sd] == sdh)
ok("月德合日＝月德日之干合", [HE[x] for x in yd] == ydh)
ok("月德日＝三合局阳干（寅午戌丙、亥卯未甲、申子辰壬、巳酉丑庚）", yd == [{"火": "丙", "木": "甲", "水": "壬", "金": "庚"}[JU(Z.index(MZ[k]))] for k in range(12)])
SHENG = {"木": "水", "火": "木", "土": "火", "金": "土", "水": "金"}
season = ["木"] * 3 + ["火"] * 3 + ["金"] * 3 + ["水"] * 3
season = [("土" if k % 3 == 2 else season[k]) for k in range(12)]  # 本书季月整月作土
mc = row(d["七个善日"]["data"]["母仓日"])
ok("母仓＝生月令五行之支（本书季月整月按土→巳午）", [set(x) for x in mc] == [{z for z in Z if WX[z] == SHENG[e]} for e in season])
ok("复日＝月建五行之阳干阴干同五行者（正七甲庚…季月戊己）", row(d["复日"]["data"])[:6] == ["甲庚", "乙辛", "戊己", "丙壬", "丁癸", "戊己"] and row(d["复日"]["data"])[6:] == row(d["复日"]["data"])[:6])
dh = row(d["三个恶日"]["data"]["大祸日"]); mm = row(d["三个恶日"]["data"]["灭门日"])
ok("大祸日＝亥起每月进七辰", dh == [y(11 + 7 * k) for k in range(12)])
ok("灭门日＝巳起每月进七辰", mm == [y(5 + 7 * k) for k in range(12)])
lj = row(d["三个恶日"]["data"]["狼藉日"]); wp = row(d["五贫日"]["data"])
ok("狼藉日＝子起每月进三辰", lj == [y(3 * k) for k in range(12)])
ok("【_s6 第 18 条】五贫日与狼藉日整表相同（两说并存）", wp == lj)
bp = row(d["八贫日"]["data"])
ok("八贫日＝三合局逐月：巳酉丑、申子辰、亥卯未、寅午戌", "".join(bp) == "巳酉丑申子辰亥卯未寅午戌")
ok("受死＝戌辰亥巳……两列各进一辰", row(d["受死日"]["data"]) == [y((10 if k % 2 == 0 else 4) + k // 2) for k in range(12)])
ok("血忌＝丑未寅申……两列各进一辰", row(d["血忌日"]["data"]) == [y((1 if k % 2 == 0 else 7) + k // 2) for k in range(12)])
wq, yr, yd2 = row(d["无翘日"]["data"]), row(d["厌日"]["data"]), row(d["厌对日"]["data"])
ok("厌日＝戌起逆行", yr == [y(10 - k) for k in range(12)])
ok("无翘＝厌后一辰（B008 引天宝历「常居厌后」）", wq == [y(Z.index(x) + 1) for x in yr])
ok("厌对＝厌之冲", yd2 == [y(Z.index(x) + 6) for x in yr])
ok("归忌＝孟丑仲寅季子", "".join(row(d["归忌日"]["data"])) == "丑寅子" * 4)
ok("不弔人＝辰起顺行", row(d["不弔人日"]["data"]) == [y(4 + k) for k in range(12)])
ok("【_s6 第 10 条】十死一生与忌远行整表相同（两说并存）", row(d["十死一生日"]["data"]) == row(d["忌远行日"]["data"]))
ok("十死一生＝酉巳丑（巳酉丑金局逆排）循环", "".join(row(d["十死一生日"]["data"])) == "酉巳丑" * 4)
ok("忌夜行两月一支", row(d["忌夜行日"]["data"])[0::2] == row(d["忌夜行日"]["data"])[1::2])
ck, cs = [d["赤口日"]["data"][m] for m in M], [d["赤舌日"]["data"][m] for m in M]
ok("赤口＝第四番八狱卒：月 m 朔日当第 m 番，八日一周 → 首见日 (4-(m-1)) mod 8", ck == [((4 - k - 1) % 8) + 1 for k in range(12)])
ok("赤舌＝第三番罗刹：月 m 朔日当第 m 番，六日一周 → 首见日 (3-(m-1)) mod 6", cs == [((3 - k - 1) % 6) + 1 for k in range(12)])
bc = d["不成就日"]["data"]
ok("不成就日：每月四日、相隔八日，正七、二八……同", all(all(isinstance(v[i], str) or v[i] + 8 == v[i + 1] or v[i + 1] == "晦日" for i in range(3)) for v in bc.values()) and all(bc[M[k]] == bc[M[k + 6]] for k in range(6)))
ty = d["天一神"]["data"]
pos = JZ.index(ty[0]["起日"]); chain = True
for a, b in zip(ty, ty[1:] + ty[:1]):
    chain &= JZ[(JZ.index(a["起日"]) + a["日数"]) % 60] == b["起日"]
ok("天一神：起日＋日数首尾相接、合计六十日", chain and sum(x["日数"] for x in ty) == 60)


def count(start, n):
    return zi(Z.index(start) + n - 1)


al = d["阿律智神"]
ok("阿律智：口诀数（含本支）推得方位＝表", all(count(z, al["count"][z]) == al["data"][z] for z in Z))
for nm in ("斗贺神", "八岡神"):
    c = {z: n for k, n in d[nm]["count"].items() for z in k}
    ok(f"{nm}：口诀数推得方位＝表", all(count(z, c[z]) == d[nm]["data"][z] for z in Z))
ok("八岡旁注例：子日卯方、午日酉方", d["八岡神"]["data"]["子"] == "卯" and d["八岡神"]["data"]["午"] == "酉")
bz = d["八专"]
span = [JZ[(JZ.index("壬子") + i) % 60] for i in range(12)]
ok("八专：壬子至癸亥十二日去间日四日＝八日", [x for x in span if x not in bz["八专间日"]] == bz["八专日（推算）"])
ok("八专日皆干支同五行（八专本义）", all(WX[x[0]] == WX[x[1]] for x in bz["八专日（推算）"]) and not any(WX[x[0]] == WX[x[1]] for x in bz["八专间日"]))
jy = [x["起日"] for x in d["金神每月游行"]["data"]]
ok("金神每月游行：五寅日起各五日", jy == ["甲寅", "丙寅", "戊寅", "庚寅", "壬寅"])
gl = d["天德神"]["glosses"]
gan_m = {m: v for m, v in d["天德神"]["data"].items() if v in G}
ok("天德旁注：干月注同五行同阴阳之支", all(gl[m] in Z and WX[gl[m]] == WX[v] and Z.index(gl[m]) % 2 == G.index(v) % 2 for m, v in gan_m.items()))

# ---- 3 与已收他书同表互核 ----
spec = importlib.util.spec_from_file_location("ys", DATA / "B007-yueshen.py"); ys = importlib.util.module_from_spec(spec); spec.loader.exec_module(ys)
nb = json.loads((DATA / "B007-nianbiao.json").read_text(encoding="utf-8"))["years"]
mt = nb[0]["month_tables"]
ok("天道＝B007 协纪年表 month_tables 天道", [strip(x) for x in row(d["天道神"]["data"])] == mt["天道"])
ok("天德＝B007 协纪年表 month_tables 天德", row(d["天德神"]["data"]) == mt["天德"])
ok("月德＝B007 月神 月德", yd == ys.M12["月德"]); ok("月德合＝B007 月德合", ydh == ys.M12["月德合"])
ok("九坎＝B007 九坎", row(d["九坎日"]["data"]) == ys.M12["九坎"])
ok("血忌＝B007 血忌", row(d["血忌日"]["data"]) == ys.M12["血忌"])
ok("厌日＝B007 月厌", yr == ys.M12["月厌"]); ok("厌对＝B007 厌对", yd2 == ys.M12["厌对"])
ok("归忌＝B007 归忌", row(d["归忌日"]["data"]) == ys.M12["归忌"])
ok("天恩＝B007 天恩十五日", sorted(JZ[(JZ.index(s) + i) % 60] for s in ("甲子", "己卯", "己酉") for i in range(5)) == sorted(ys.WU["天恩"]))
ok("天赦＝B007 大赦（戊甲为戊申之印误）", list(d["七个善日"]["data"]["天赦日"].values()) == [x.replace("戊甲", "戊申") for x in ys.SEASON["大赦"]])
ok("四季恶日＝B007 八龙七鸟九虎六蛇", [s["日"] for s in d["四季恶日"]["data"].values()] == ys.WU["八龙七鸟九虎六蛇"])
b8 = next(x for x in json.loads((DATA / "B008-yueshen.json").read_text(encoding="utf-8"))["monthly"] if x["name"] == "复日")
ok("复日＝B008 星历考原卷四引《历例》（每月两干）", [set(x) for x in b8["months"]] == [set(x) for x in row(d["复日"]["data"])])
b8m = {x["name"].split("（")[0]: ["".join(v) if isinstance(v, list) else str(v) for v in x["months"]] for x in json.loads((DATA / "B008-yueshen.json").read_text(encoding="utf-8"))["monthly"] if x.get("months")}
for mine, theirs in (("九坎日", "九坎"), ("血忌日", "血忌"), ("厌日", "月厌"), ("厌对日", "厌对"), ("归忌日", "归忌")):
    ok(f"{mine}＝B008 星历考原 {theirs}", row(d[mine]["data"]) == b8m[theirs])
fu = ys.M12["复日"]
ok("【同名异法】复日：B007 每月一干，皆在本书两干之内", all(fu[k] in row(d["复日"]["data"])[k] for k in range(12)), f"B007 {''.join(fu)}")
tl = ys.M12["天牢"]
same = [M[k] for k in range(12) if row(d["天牢神"]["data"])[k] == tl[k]]
print(f"  天牢：本书（吉）{''.join(row(d['天牢神']['data']))}；B007 天牢黑道（凶）{''.join(tl)}；同格 {same or '无'} —— 同名异法")
xb = [set(ys.SEASON["母仓"][q].split("/")[0]) for q in range(4)]
diff = [M[k] for k in range(12) if set(mc[k]) != xb[k // 3]]
ok("【同名异法】母仓：只季月与 B007（土王用事前按本季）不同", diff == ["三月", "六月", "九月", "十二月"], "B007 季月土王用事后才用巳午")
qb = set(ys.WU["八专"]) & set(bz["八专日（推算）"])
print(f"  八专：本书 {''.join(bz['八专日（推算）'])}；B007 {''.join(ys.WU['八专'])}；共有 {sorted(qb)} —— 同名异法")
print(f"  往亡：B007 按日支 {''.join(ys.M12['往亡'])}；本书只用入节后日数 —— 本书即「气往亡」")
JS = {"甲己": "甲", "乙庚": "庚", "丙辛": "丙", "丁壬": "壬", "戊癸": "戊"}
by = lambda g: next(v for k, v in JS.items() if g in k)


def vs_nb(name, mine, theirs):  # 逐年比对；B007 不合之年须在其 print_notes 里已记为印误
    mis = [r["year"] for r in nb if mine(r) != theirs(r)]
    unexplained = [yy for yy in mis if not any(name in t for t in next(r for r in nb if r["year"] == yy).get("print_notes", []))]
    ok(f"{name}＝B007 协纪年表 60 年", not unexplained, (f"B007 印误已记：{'、'.join(mis)}" if mis else "") + (f"；未解释：{unexplained}" if unexplained else ""))


vs_nb("岁德", lambda r: by(r["year"][0]), lambda r: r["ji_text"]["岁德"])
for k in ("太岁", "岁破", "大将军", "岁刑", "黄幡", "豹尾"):
    vs_nb(k, lambda r, k=k: bj[k][Z.index(r["year"][1])], lambda r, k=k: next(g[k] for g in r["xiong_text"].values() if k in g))
tg = d["天官神"]["data"]
ok("天官神＝B007 协纪年表 60 年「天官符」（同位异名）", all(next(v for k, v in tg.items() if r["year"][1] in k) == r["xiong_text"]["修方凶"]["天官符"] for r in nb))
js = d["金神七杀"]["data"]; jy2 = d["金神七杀异说"]["data"]
for gg in js:
    xj = next(set(r["xiong_text"]["修方凶"]["金神"]) for r in nb if r["year"][0] == gg[0])
    a, b = set(js[gg]), set(jy2[gg])
    rel = "三说同" if a == b == xj else ("B007＝正说∪异说" if xj == a | b else ("B007＝正说∩异说" if xj == a & b else "另异"))
    print(f"  金神 {gg}：正说 {''.join(js[gg])}，异说 {''.join(jy2[gg])}，B007 {''.join(sorted(xj, key=Z.index))} → {rel}")
q7 = json.loads((DATA / "B050-q7-jili.json").read_text(encoding="utf-8"))["_std"]
ok("受死＝B050 剋择讲义 受死", row(d["受死日"]["data"]) == q7["受死"])
mie = row(d["灭食日"]["data"]); tw = q7["天瘟"]
ok("【_s6 第 19 条】灭食与 B050 天瘟只七、八月互倒", [M[k] for k in range(12) if mie[k] != tw[k]] == ["七月", "八月"] and (mie[6], mie[7]) == (tw[7], tw[6]), f"灭食 {''.join(mie)}；天瘟 {''.join(tw)}")

# duizhao-720：协纪月表、鳌头逐日 按「月×日干支」逐格比对
dz = json.loads((DATA / "duizhao-720.json").read_text(encoding="utf-8"))["months"]


def book_hit(vals, k, gz):
    v = vals[k]
    return (gz[0] in v) if v[0] in G else (gz[1] in v)


PAIRS = [("月德日", row(d["七个善日"]["data"]["月德日"]), {"xieji": "月德", "aotou": "月德"}), ("月德合日", ydh, {"xieji": "月德合", "aotou": "月德合"}),
         ("母仓日", mc, {"xieji": "母仓", "aotou": "母仓"}), ("天牢神", row(d["天牢神"]["data"]), {"xieji": "天牢", "aotou": "天牢黑道"}),
         ("复日", row(d["复日"]["data"]), {"xieji": "复日", "aotou": "复日"}), ("重日", ["巳亥"] * 12, {"xieji": "重日", "aotou": "重日"}),
         ("九坎日", row(d["九坎日"]["data"]), {"xieji": "九坎"}), ("血忌日", row(d["血忌日"]["data"]), {"xieji": "血忌", "aotou": "血忌"}),
         ("受死日", row(d["受死日"]["data"]), {"aotou": "受死"}), ("厌日", yr, {"xieji": "月厌", "aotou": "月厌"}), ("厌对日", yd2, {"xieji": "厌对", "aotou": "厌对"}),
         ("归忌日", row(d["归忌日"]["data"]), {"xieji": "归忌", "aotou": "归忌"}), ("五贫日", wp, {"aotou": "五贫"}), ("大祸日", dh, {"aotou": "大祸"}),
         ("灭门日", mm, {"aotou": "灭门"})]
print("  逐格互核（720 格＝12 月×60 干支；同＝两书都有或都无）：")
for nm, vals, other in PAIRS:
    msg = []
    for bk, on in other.items():
        a = b = c = 0
        for k in range(12):
            for gz in JZ:
                h1 = book_hit(vals, k, gz); h2 = on in sum(((dz[str(k + 1)][gz].get(bk) or {}).get(t, []) for t in ("jishen", "xiongshen")), [])
                a += h1 and h2; b += h1 and not h2; c += h2 and not h1
        msg.append(f"{'协纪' if bk == 'xieji' else '鳌头'}「{on}」共有 {a}、本书独有 {b}、他书独有 {c}")
    print(f"    {nm}：" + "；".join(msg))

# ---- 3b 疑误表（S6）完整性 ----
s6 = d["_s6"]
ok(f"_s6 {len(s6)} 条编号连续、每条有结论", [x["n"] for x in s6] == list(range(1, len(s6) + 1)) and all(x["conclusion"] for x in s6))
ok("_s6 无「照录／待核／待人工」空白", not any(re.search("照录|待核|待人工", x["conclusion"]) for x in s6))
ok("全 JSON 无旧键 _doubtful 引用", "_doubtful" not in json.dumps(d, ensure_ascii=False))

# ---- 4 与现行常量比对（只读 apps/huangli/server/yuxiaji.ts）----
src = (ROOT / "apps/huangli/server/yuxiaji.ts").read_text(encoding="utf-8")
const = lambda n: re.search(rf"const {n} = '([^']+)'", src).group(1)
ok("血忌＝现行 XUEJI", "".join(row(d["血忌日"]["data"])) == const("XUEJI"))
ok("受死＝现行 SHOUSI", "".join(row(d["受死日"]["data"])) == const("SHOUSI"))
ok("厌日＝现行 YUEYAN（月厌）", "".join(yr) == const("YUEYAN"))
ok("归忌＝现行 GUIJI 三月一轮", "".join(row(d["归忌日"]["data"])) == const("GUIJI") * 4)
qw = [int(x) for x in re.search(r"const QI_WANG = \[([^\]]+)\]", src).group(1).split(",")]
ok("往亡（入节后第 n 日）＝现行 QI_WANG（气往亡，1.27.0）", [d["往亡日"]["data"][m] for m in M] == qw)
td = dict(re.findall(r"(\S): '(\S)'", re.search(r"const TIANDE: Record<string, string> = \{([^}]+)\}", src).group(1)))
cmp = [(m, d["天德神"]["data"][m], td[MZ[k]]) for k, m in enumerate(M)]
dif = [f"{m}本书{a}（{gl[m]}）现行{b}" for m, a, b in cmp if a != b]
ok("天德干月＝现行 TIANDE；卦月本书作卦（两支），现行取一支", all(a == b for m, a, b in cmp if a in G) and all(b in gl[m] for m, a, b in cmp if a not in G), "；".join(dif))

print()
print("\n".join(out))
print("\n".join(bad))
print(f"\n合计 {len(out) + len(bad)} 项：通过 {len(out)}，不合 {len(bad)}")
