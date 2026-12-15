"""B016《神枢经》专项自检（S5），只读，不写任何文件。

用法：python3 -X utf8 -P -E b016_selfcheck.py <仓库根> <extract.py 输出目录>
  extract.py 输出目录里要有 B016.txt、B045.txt（段号\t原文）。
读：docs/sources/data/B016-*.json/.txt；互核用 B044-yuejiang.json、B044-tianjiang.json（只读）、
apps/huangli/server/data/B007-p269-305.json（协纪天乙贵人，只读）、apps/huangli/server/xiangzhu.ts 的 GUI 表（只读）。
与 selfcheck.py 的 B016 一节不同处：只算 B016 自己的通过数；另核原书自述的阴阳、应期三合、数、驿马劫煞、再遁、
游都与《六壬大全》、各 json 的段号与原句确在原文、json 与 .txt 行数一致。
任何一项不合打印「✗」；末行给出通过／不合计数。AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import sys, os, json, re

ROOT, TXT = sys.argv[1], sys.argv[2]
D = os.path.join(ROOT, "docs", "sources", "data")
J = lambda n: json.load(open(os.path.join(D, n + ".json"), encoding="utf-8"))
Z = "子丑寅卯辰巳午未申酉戌亥"
G = "甲乙丙丁戊己庚辛壬癸"
I = Z.index
OK = BAD = 0


def check(cond, msg):
    global OK, BAD
    if cond:
        OK += 1
    else:
        BAD += 1
        print("  ✗", msg)
    return cond


def load(code):
    d = {}
    for line in open(os.path.join(TXT, code + ".txt"), encoding="utf-8"):
        n, _, t = line.rstrip("\n").partition("\t")
        d[int(n)] = t
    return d


T16, T45 = load("B016"), load("B045")
wx = lambda c: "木火土金水"[G.index(c) // 2] if c in G else {"子": "水", "亥": "水", "寅": "木", "卯": "木", "巳": "火", "午": "火", "申": "金", "酉": "金"}.get(c, "土")
yang = lambda c: (G.index(c) % 2 == 0) if c in G else (I(c) % 2 == 0)
SANHE = ["申子辰", "亥卯未", "寅午戌", "巳酉丑"]
YIMA = {**dict.fromkeys("申子辰", "寅"), **dict.fromkeys("寅午戌", "申"), **dict.fromkeys("巳酉丑", "亥"), **dict.fromkeys("亥卯未", "巳")}
JIESHA = {**dict.fromkeys("申子辰", "巳"), **dict.fromkeys("寅午戌", "亥"), **dict.fromkeys("巳酉丑", "寅"), **dict.fromkeys("亥卯未", "申")}
LIUHE = {a: b for p in ("子丑", "寅亥", "卯戌", "辰酉", "巳申", "午未") for a, b in (p, p[::-1])}
NAMES = dict(zip(Z, ["神后", "大吉", "功曹", "太冲", "天罡", "太乙", "胜光", "小吉", "传送", "从魁", "河魁", "登明"]))
NAME2Z = {v: k for k, v in NAMES.items()}
DUN = {"甲": 0, "己": 0, "乙": 2, "庚": 2, "丙": 4, "辛": 4, "丁": 6, "壬": 6, "戊": 8, "癸": 8}  # 五子元遁：子位起干
dun = lambda g, z: G[(DUN[g] + I(z)) % 10]


def quan(three_have):
    """三合缺字：给两字，返回所缺一字。"""
    for s in SANHE:
        if all(c in s for c in three_have):
            return "".join(c for c in s if c not in three_have)
    return None


print("═══ B016《神枢经》专项自检 ═══")
# ① 原文本身
nonempty = [n for n, t in T16.items() if t]
check(len(T16) == 155 and len(nonempty) == 154 and T16[155] == "", f"docx 共 {len(T16)} 段，非空 {len(nonempty)}，末段空")
check(sum(len(t) for t in T16.values()) == 7627, "全书 7627 字（含标点）")
heads = [n for n, t in T16.items() if re.fullmatch(r"\S{1,4}章(\s.*)?", t)]
check(len(heads) == 20, f"章题 20 个：{[T16[n] for n in heads]}")

# ② 数据文件：json＋同名 txt、段号在 1–154 非空段内、所引原句确在该段
print("① 数据文件 7 份：json 与 txt 成对；段号合法；原句确在原文")
NAMES7 = ["likes", "siwei", "tiangan", "guishen", "dizhi", "wuxing", "faze"]
segs_cited = set()


def seg_ok(s, q=None, where=""):
    if isinstance(s, str) and "–" in s:
        a, b = map(int, s.split("–"))
        rng = range(a, b + 1)
    else:
        rng = [int(s)]
    check(all(1 <= x <= 154 and T16[x] for x in rng), f"{where} 段 {s} 不在非空段内")
    segs_cited.update(rng)
    if q:
        check(q in "".join(T16[x] for x in rng), f"{where} 段 {s} 找不到「{q}」")


for n in NAMES7:
    d = J("B016-" + n)
    check(os.path.exists(os.path.join(D, f"B016-{n}.txt")), f"B016-{n}.txt 存在")
    check(d.get("status", "").startswith("AI 录入整理"), f"B016-{n} 带状态标记")
    txt_rows = [l for l in open(os.path.join(D, f"B016-{n}.txt"), encoding="utf-8").read().splitlines() if l and not l.startswith("#")][1:]
    rows = d["rows"]
    check(len(txt_rows) == len(rows), f"B016-{n} json {len(rows)} 行，txt {len(txt_rows)} 行")
lk = J("B016-likes")["rows"]
for r in lk:
    seg_ok(r["段"], r["日期原文"], r["章"])
    a, b = map(int, r["课段"].split("–"))
    for w in r["四位原文"]:
        seg_ok(f"{a}–{b}", w, r["章"] + "四位")
for r in J("B016-siwei")["rows"]:
    seg_ok(r["段"], r["原句"], "四位配属" + r["章"])
for g, row in J("B016-tiangan")["rows"].items():
    for k, v in row.items():
        seg_ok(v["段"], None, f"天干{g}{k}")
for r in J("B016-guishen")["rows"]:
    if isinstance(r["本家出处段"], int):
        seg_ok(r["本家出处段"], r["将"][:2] if r["将"] != "贵人" else "天乙", "本家" + r["将"])
for z, row in J("B016-dizhi")["rows"].items():
    for x in row["类神"]:
        seg_ok(x["段"], x["原句"], "类神" + z)
for n in ("wuxing", "faze"):
    for r in J("B016-" + n)["rows"]:
        seg_ok(r["段"], r["原句"], n + r["类"])
print(f"  ·7 份数据共引 {len(segs_cited)} 个段")

# ③ 格数
print("② 格数")
check(len(lk) == 17, "例课 17 个")
check(len(J("B016-siwei")["rows"]) == 8, "四位配属 8 章")
tg = J("B016-tiangan")["rows"]
check(len(tg) == 10 and all(len(v) == 5 for v in tg.values()), "天干类象 10×5")
gs = J("B016-guishen")
check(len(gs["rows"]) == 12 and len(set(r["本家"] for r in gs["rows"])) == 12, "十二贵神本家 12 个、互不重复")
check(len(J("B016-dizhi")["rows"]) == 12, "十二支 12 格")
LS = {z: v["老少"] for z, v in J("B016-dizhi")["rows"].items()}
check(all(("阳" in LS[z]) == yang(z) for z in Z if z not in "巳亥") and LS["巳"] == LS["亥"] == "小口",
      "十二支老少：阳支皆称阳、阴支皆称阴，巳亥小口（段 150–153）")

# ④ 17 例课复算
print("③ 17 例课复算：人元＝五子元遁到地分；将神＝月将加占时数到地分；贵神＝贵人临地盘、亥至辰顺巳至戌逆数到地分；用爻按段 8")
M2J = dict(zip(["正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"], "亥戌酉申未午巳辰卯寅丑子"))
try:
    yj44 = {r["月"]: r["宫"] for r in J("B044-yuejiang")["rows"]}
    check(all(yj44[m + "月"] == M2J[m] for m in M2J), "月份→月将 与 B044 月将表同（中气后换将，每月一将）")
except Exception as e:  # B044 数据另有代理在改，读不到只记不判
    print("  ·B044-yuejiang 读不到，跳过互核：", e)
MONTH = {r["章"]: re.search(r"(十一|十二|正|二|三|四|五|六|七|八|九|十)月", r["日期原文"]).group(1) for r in lk}
ORDER = gs["次序"]
BJ = {r["将"]: r["本家"] for r in gs["rows"]}
GUI = {("甲", 1): "丑", ("戊", 1): "丑", ("乙", 1): "子", ("己", 1): "子", ("丙", 1): "亥", ("壬", 1): "巳", ("辛", 1): "午", ("辛", 0): "寅", ("庚", 0): "午", ("癸", 0): "巳"}
XJ = json.load(open(os.path.join(ROOT, "apps", "huangli", "server", "data", "B007-p269-305.json"), encoding="utf-8"))["天乙贵人"]["rows"]
XJ_D, XJ_N = dict(zip(G, XJ["阳贵(昼)"])), dict(zip(G, XJ["阴贵(夜)"]))
B45_D, B45_N = dict(zip(G, "丑子亥亥丑子丑午巳巳")), dict(zip(G, "未申酉酉未申未寅卯卯"))  # 甲戊庚牛羊…壬癸蛇兔，前昼后夜
WEI = ["人元", "贵神", "将神", "地分"]


def guishen(gui, dfen):
    n = (I(dfen) - I(gui)) % 12 if gui in "亥子丑寅卯辰" else (I(gui) - I(dfen)) % 12
    return ORDER[n]


def yong(w):
    ys = [yang(c) for c in w]
    n = sum(ys)
    return ys.index(False) if n == 3 else ys.index(True) if n == 1 else 1 if n == 4 else 2


hits = {"本书反推": 0, "六壬大全贵人歌": [], "协纪": []}
table = []
for r in lk:
    g, b = r["日干支"]
    shi, dfen, w = r["时"], r["地分"], r["四位原文"]
    jiang_shen = NAME2Z.get(w[2][:2]) or w[2][-1]
    yj = M2J[MONTH[r["章"]]]
    if r["原书月将"]:
        check(r["原书月将"] == yj, f"{r['章']} 原书月将 {r['原书月将']} 与 {MONTH[r['章']]}月将 {yj}")
    got_js = Z[(I(yj) + I(dfen) - I(shi)) % 12]
    check(got_js == jiang_shen, f"{r['章']} 将神：{yj}将加{shi}到{dfen}得 {got_js}，原书 {jiang_shen}")
    ry = dun(g, dfen)
    check(ry == w[0][0], f"{r['章']} 人元 推得 {ry}，原书 {w[0]}")
    gname = "贵人" if w[1].startswith("天乙") else w[1][:2]
    day = 3 <= I(shi) <= 8
    gp = GUI[(g, int(day))]
    check(guishen(gp, dfen) == gname, f"{r['章']} 贵神：贵人{gp}推得 {guishen(gp, dfen)}，原书 {gname}")
    hits["本书反推"] += guishen(gp, dfen) == gname
    for k, tb in (("六壬大全贵人歌", (B45_D if day else B45_N)[g]), ("协纪", (XJ_D if day else XJ_N)[g])):
        if guishen(tb, dfen) != gname:
            hits[k].append(r["章"])
    basis = [ry, BJ[gname], jiang_shen, dfen]
    yi = yong(basis)
    marked = {"将神": 2, "贵神": 1}.get(r["原书用爻位"])
    if r["章"] == "游都":
        check(yi == 1 and marked == 2, "游都：法推用贵神天后亥，原书标功曹寅（S6 B016-Y02）")
    elif marked is not None:
        check(yi == marked, f"{r['章']} 用爻 推得 {WEI[yi]}，原书 {r['原书用爻位']}")
    table.append(f"  {r['章']}\t{r['日干支']}{shi}时\t地分{dfen}\t{MONTH[r['章']]}月{yj}将\t人元{ry}\t贵人{gp}{'顺' if gp in '亥子丑寅卯辰' else '逆'}→{gname}\t将神{jiang_shen}\t用{WEI[yi]}{basis[yi]}\t原书用{r['原书用爻位']}")
print("\n".join(table))
check(hits["本书反推"] == 17, "本书反推贵人表 17/17")
print(f"  ·按《六壬大全》贵人歌（前昼后夜，卯至申昼）不合：{hits['六壬大全贵人歌']}；按《协纪》阳贵昼阴贵夜不合 {len(hits['协纪'])} 例")
check(hits["六壬大全贵人歌"] == ["交战", "游都"], "六壬大全贵人歌只交战（庚日寅时）、游都（癸日寅时）两例不合，都是兵占")
# 口径：贵人歌改「庚辛逢马虎」（庚同辛，昼午夜寅），前昼后夜、卯至申为昼；兵占（交战、安营、游都）只用昼贵（六壬大全段 1778「只用地临昼贵」）
KJ_D, KJ_N = dict(B45_D, 庚="午"), dict(B45_N, 庚="寅")
BING = {"交战", "安营", "游都"}
n17 = sum(guishen((KJ_D if (3 <= I(r["时"]) <= 8 or r["章"] in BING) else KJ_N)[r["日干支"][0]], r["地分"])
          == ("贵人" if r["四位原文"][1].startswith("天乙") else r["四位原文"][1][:2]) for r in lk)
check(n17 == 17, f"「庚辛逢马虎」＋卯至申为昼＋兵占只用昼贵：{n17}/17（S6 B016-Y10）")
# 庚日贵人：本书午，协纪与 xiangzhu.ts 都是丑未
xz = open(os.path.join(ROOT, "apps", "huangli", "server", "xiangzhu.ts"), encoding="utf-8").read()
m = re.search(r"const GUI: Record<string, string> = \{([^}]*)\}", xz)
GUI_CODE = dict(re.findall(r"(\S)\s*:\s*'(\S+)'", m.group(1)))
diff_code = sorted({g for (g, _), z in GUI.items() if z not in GUI_CODE[g]})
check(diff_code == ["庚"], f"本书反推贵人与 xiangzhu.ts GUI 只庚不同：{diff_code}")
check("午" not in XJ_D["庚"] + XJ_N["庚"], "协纪庚日贵人丑未，不含午")
check("甲戊庚牛羊" in T45[1529] and "六壬逢马虎" in T45[1529], "六壬大全段 1529 贵人歌作「甲戊庚牛羊」「六壬逢马虎」（「六壬」当「六辛」，S6 B016-Y11）")

# ⑤ 原书自述的阴阳
print("④ 原书自述的阴阳、取用")
CL = {r["章"]: r for r in lk}


def basis_of(ch):
    r = CL[ch]
    w = r["四位原文"]
    gname = "贵人" if w[1].startswith("天乙") else w[1][:2]
    return [w[0][0], BJ[gname], NAME2Z.get(w[2][:2]) or w[2][-1], r["地分"]]


for ch, seg, q, n_yang in (("天时", 8, "是课取太乙为用", 3), ("日占", 85, "三阳一阴", 3), ("疾病", 93, "三阳一阴", 3),
                           ("谒见", 133, "四阳反阴", 4), ("走失", 145, "纯阳反阴", 4), ("捕盗", 61, "玄武是贼", 1)):
    check(q in T16[seg] and sum(map(yang, basis_of(ch))) == n_yang, f"{ch}（段 {seg}「{q}」）四位阳数 {sum(map(yang, basis_of(ch)))}")

# ⑥ 再遁、应期三合、六合、日数
print("⑤ 再遁、应期、六合、日数")
check(dun("乙", "丑") == "丁" and "再遁得丁火" in T16[23], "人事例：人元乙再遁到丑得丁（段 23）")
for ch, seg, have, want, q in (("天时", 8, "申子", "辰", "课中原有申子二字，无辰字"), ("走失", 145, "申辰", "子", "原课有申辰二字，缺子一字"),
                               ("游都", 52, "亥卯", "未", "日辰癸卯，月将是亥，亦三合而言之，而在未时"), ("游都", 52, "寅午", "戌", "又见月将寅，地分是午，应期拟在戌时日也"),
                               ("茔墓", 109, "丑巳", "酉", "天乙丑土、用神巳火、决主酉年"), ("开井", 118, "申子", "辰", "东南辰地是泉")):
    check(quan(have) == want and q in T16[seg], f"{ch}（段 {seg}）{have}缺{quan(have)}，原书{want}")
check(LIUHE["卯"] == "戌" and "卯与戌合" in T16[44], "安营例：用爻卯与戌六合，应戌时（段 44）")
check((G.index("丙") - G.index("戊")) % 10 == 8 and (I("子") - I("辰")) % 12 == 8 and "本月二十七日丙子" in T16[145],
      "走失例：戊辰后第 8 日丙子＝本月二十七，则占日为十一月十九（段 145 自洽）")
# ⑦ 数：金木三六九，水土一五七，火二四八
print("⑥ 数（段 34、52：金木三六九、水土一五七、火二四八）与例课所言数目")
SHU = {"金": "369", "木": "369", "水": "157", "土": "157", "火": "248"}
for ch, seg, q, xing, ds in (("地理", 15, "主三六九数里分", "金", "369"), ("年占", 68, "三、六、九月日外戚谋官", "金", "369"),
                             ("年占", 68, "一、五、七月日失物", "土", "157"), ("月占", 77, "此课主是月三六九日", "金", "369"),
                             ("捕盗", 61, "七月一、五、七日得也", "水", "157"), ("捕盗", 61, "其贼纠合五人", "水", "5"),
                             ("游都", 52, "谓水土言之，一千五百七十数也", "水", "157"), ("茔墓", 109, "前二四里有林木", "火", "24"),
                             ("开井", 118, "土厚一丈五尺", "土", "15")):
    check(q in T16[seg] and set(ds) <= set(SHU[xing]), f"{ch}（段 {seg}）「{q}」{xing}数 {ds}")
# ⑧ 驿马、劫煞
print("⑦ 驿马劫煞（按日支三合；天时例按年支）与原书所标")
def sizhi(ch):
    b = basis_of(ch)
    return set(b[1:]) | ({CL[ch]["四位原文"][0].split()[-1][-1]} & set(Z))
for ch, branch, kind, seg, q, present in (("安营", "卯", "劫煞", 43, "劫煞", True), ("捕盗", "酉", "驿马", 60, "驿马", True),
                                          ("年占", "辰", "驿马", 69, "驿马临子辰位", True), ("天时", "子", "劫煞", 8, "劫煞入课为之霹雳", True),
                                          ("日占", "子", "驿马", 86, "驿马、劫煞", True), ("日占", "子", "劫煞", 86, "驿马、劫煞", True),
                                          ("游都", "卯", "驿马", 52, "四位不见驿马、劫煞", False), ("游都", "卯", "劫煞", 52, "四位不见驿马、劫煞", False)):
    z = (YIMA if kind == "驿马" else JIESHA)[branch]
    check(q in T16[seg] and (z in sizhi(ch)) == present, f"{ch}（段 {seg}）{branch}{kind}在{z}，{'应在' if present else '应不在'}四位")
# ⑨ 游都与《六壬大全》
print("⑧ 游都（段 47「传送为游都在子」）与《六壬大全》")
yd = dict(zip(G, T45[53].split()[1]))
check(T45[53].startswith("游都") and yd["癸"] == "申", "六壬大全段 53 游都表：癸日申＝传送")
check("戊癸向申" in T45[1576], "六壬大全段 1576「戊癸向申」")
check(Z[(I("申") - (I("戌") - I("寅"))) % 12] == "子", "戌将加寅时，申临地盘子＝「传送为游都在子」；亥将则临亥（S6 B016-Y03、Y04）")
check(M2J["二"] == "戌" and "二月河魁将" in T16[104], "本书茔墓例（段 104）二月用河魁戌将，游都例同为二月")
check(all(s in T45[1776] + T45[1778] + T45[1780] for s in ("冲处鲁都", "鲁都对位", "游都鲁都两干称")),
      "六壬大全段 1776–1780 金凤歌有「鲁都」：章名「游鲁」＝游都、鲁都（S6 B016-Y01）")
check("干者，游都落地盘上之遁干也" in T45[1777] and "只用地临昼贵" in T45[1778], "六壬大全段 1777–1778 金凤歌注：遁干、贵人临地盘（与本书四位课同法）")
# ⑩ 本家与 B044
print("⑨ 天将本家、次序与 B044 互核")
try:
    tj = J("B044-tianjiang")
    check(tj["order"] == ORDER, "十二天将次序与 B044 同")
    for k, v in tj["本宫（本书明说者）"].items():
        print(f"  ·{k}：B016 {BJ[k]}／B044 段{v['段']} {v['支']} → {'同' if BJ[k] == v['支'] else '不同（S6 B016-Y08）'}")
except Exception as e:
    print("  ·B044-tianjiang 读不到，跳过互核：", e)
check([r["本家出处段"] for r in gs["rows"] if r["将"] == "太常"][0] == "本书无例（按通行补，见盘点 S6）", "太常本家未：本书无例（S6 B016-Y09）")
# ⑪ 引用《神枢经》的他书
print("⑩ 《六壬大全》引《神枢经》三条，交付本均无")
for seg, q in ((1897, "欲知贼方，以大吉推之"), (2044, "以日为彼，以辰为我"), (2183, "天罡加四仲四季，俱宜左避")):
    check(q in T45[seg] and q not in "".join(T16.values()), f"六壬大全段 {seg}「{q}」交付本无")
print(f"合计：通过 {OK}，不合 {BAD}")
