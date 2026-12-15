"""B044《大六壬指南》、B016《神枢经》机读数据自检（S5）。

用法：python -X utf8 -P -E selfcheck.py <仓库根>
读 docs/sources/data/B044-*.json、B016-*.json；互核用 apps/huangli/server/data/B007-p269-305.json（协纪，只读）、
docs/knowledge/liuren/B045/0*.md 中的例式（日、时、将、三传）、docs/knowledge/liuren/B050-q89-大六壬起例与占课.md。
任何一项不合都打印「✗」；末行给出通过／不合计数。AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import sys, os, json, re, glob

ROOT = sys.argv[1]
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


def wx(c):
    if c in G:
        return "木火土金水"[G.index(c) // 2]
    return {"子": "水", "亥": "水", "寅": "木", "卯": "木", "巳": "火", "午": "火", "申": "金", "酉": "金"}.get(c, "土")


KE = {"木": "土", "土": "水", "水": "火", "火": "金", "金": "木"}
SHENG = {"木": "火", "火": "土", "土": "金", "金": "水", "水": "木"}
ke = lambda a, b: KE[wx(a)] == wx(b)
yang = lambda c: (G.index(c) % 2 == 0) if c in G else (I(c) % 2 == 0)
MENG, ZHONG = set("寅申巳亥"), set("子午卯酉")
JI = {r["干"]: r["寄宫"] for r in J("B044-jigong")["rows"]}
SAN = J("B044-jiuzongmen")["三刑"]["map"]
CHONG = lambda x: Z[(I(x) + 6) % 12]
YIMA = lambda b: Z[(I({"申": "寅", "子": "寅", "辰": "寅", "寅": "申", "午": "申", "戌": "申", "巳": "亥", "酉": "亥", "丑": "亥", "亥": "巳", "卯": "巳", "未": "巳"}[b]))]
JIESHA = lambda b: {"申": "巳", "子": "巳", "辰": "巳", "寅": "亥", "午": "亥", "戌": "亥", "巳": "寅", "酉": "寅", "丑": "寅", "亥": "申", "卯": "申", "未": "申"}[b]
HE = dict(zip("甲乙丙丁戊己庚辛壬癸", "己庚辛壬癸甲乙丙丁戊"))
JIGAN = {}  # 地盘位上所寄之干（涉害计数用）
for g, z in JI.items():
    JIGAN.setdefault(z, []).append(g)

print("═══ B044《大六壬指南》 ═══")
# 1 寄宫
print("① 寄宫（10 格）：阳干居禄，阴干居禄前一位；不居四正")
for r in J("B044-jigong")["rows"]:
    g, ji, lu = r["干"], r["寄宫"], r["禄（推法用，原书未列）"]
    want = lu if yang(g) else Z[(I(lu) + 1) % 12]
    check(ji == want and ji not in ZHONG, f"{g} 寄宫 {ji} 推得 {want}")
# 2 月将
print("② 月将（12 格）：将名逆行一宫、中气次序；与协纪（B007 p269–305 贵登天门图）互核")
yj = J("B044-yuejiang")["rows"]
check(len(yj) == 12, "月将 12 行")
QI = ["雨水", "春分", "谷雨", "小满", "夏至", "大暑", "处暑", "秋分", "霜降", "小雪", "冬至", "大寒"]
for k, r in enumerate(yj):
    check(r["中气"] == QI[k] and r["宫"] == Z[(11 - k) % 12], f"{r['月']} {r['中气']} {r['宫']}")
XJ = json.load(open(os.path.join(ROOT, "apps", "huangli", "server", "data", "B007-p269-305.json"), encoding="utf-8"))
cols = XJ["贵登天门时_图"]["cols"]
check([c[:2] + c[2] for c in cols] == [r["中气"] + r["宫"] for r in yj], f"协纪列 {cols}")
NAMES = dict(zip(Z, ["神后", "大吉", "功曹", "太冲", "天罡", "太乙", "胜光", "小吉", "传送", "从魁", "河魁", "登明"]))
for r in yj:
    check(NAMES[r["宫"]] == r["将"], f"{r['宫']} 将名 {r['将']}")
q89 = open(os.path.join(ROOT, "docs", "knowledge", "liuren", "B050-q89-大六壬起例与占课.md"), encoding="utf-8").read()
check("惊蛰后未春分，月将亥" in q89, "B050 q89 例课「惊蛰后未春分，月将亥」与雨水后亥将相合")
# 3 天将次序与「不加」推法
print("③ 天将次序（与 B016、B050 q89 互核）与「不加」之支（按贵人临地盘顺逆推）")
tj = J("B044-tianjiang")
ORDER = tj["order"]
check(ORDER == J("B016-guishen")["次序"], "与 B016 次序同")
check("贵人、腾蛇、朱雀、六合、勾陈、青龙、天空、白虎、太常、玄武、太阴、天后" in q89, "与 B050 q89 次序同")
reach = {}
for n, name in enumerate(ORDER):
    s = set()
    for p in range(12):  # 贵人所临地盘位
        fwd = Z[p] in "亥子丑寅卯辰"
        s.add(Z[(p + (n if fwd else -n)) % 12])
    reach[name] = "".join(z for z in Z if z not in s)
for name, v in tj["不加"].items():
    got = reach[name]
    if name == "六合":
        check(got == "子丑申酉戌亥" and set(v["支"]) < set(got), f"六合推得不加 {got}，原书 {v['支']}（漏丑）")
        print(f"  ·六合：推得不加 {got}；原书注「不加{v['支']}」漏丑（S6 B044-Y03）")
    else:
        check(set(got) == set(v["支"]), f"{name} 推得不加 {got}，原书 {v['支']}")
print("  ·其余各将按同法也有不到之支（原书未注）：" + "；".join(f"{k}{v or '无'}" for k, v in reach.items() if k not in tj["不加"]))
# 4 象名表
print("④ 天将临支象名：格数；与 B045 天将赋互核")
lz = J("B044-tianjiang-linzhi")
g44, g45 = lz["grid"], lz["B045对照"]["grid"]
filled = {k: sum(1 for z in Z if g44[k][z]) for k in ORDER}
check(sum(filled.values()) == 130, f"B044 已列象名格数 {sum(filled.values())}（应 130：十将各 12、白虎 10、天空 0）")
check(lz["未列"]["白虎"] == ["巳", "亥"] and lz["未列"]["天空"] == list(Z), "白虎缺巳亥、天空十二支俱缺")
YITI = str.maketrans({"劔": "剑", "塜": "冢", "穽": "井", "蔵": "藏", "逰": "游", "沭": "沐", "乗": "乘", "戸": "户", "刄": "刃", "懐": "怀", "蟠": "盘"})
same = yiti = diff = miss = 0
diffs = []
for k in ORDER:
    for z in Z:
        a = (g44[k][z] or {}).get("象名")
        b = g45[k].get(z)
        if not a or not b:
            if a != b:
                miss += 1
                diffs.append(f"{k}{z}：B044 {a or '未列'}／B045 {b or '未列'}")
            continue
        if a == b:
            same += 1
        elif a == b.translate(YITI):
            yiti += 1
        else:
            diff += 1
            diffs.append(f"{k}{z}：B044 {a}／B045 {b}")
print(f"  ·同名 {same} 格，异体字同名 {yiti} 格，名异 {diff} 格，一方未列 {miss} 格")
for x in diffs:
    print("   ", x)
check(same + yiti + diff + miss == 144 - sum(1 for k in ORDER for z in Z if not (g44[k][z]) and not g45[k].get(z)), "互核格数合计")
# 5 九宗门程序


def ke4(day, d):
    g, b = day
    up = lambda x: Z[(I(x) + d) % 12]
    k1 = up(JI[g]); k2 = up(k1); k3 = up(b); k4 = up(k3)
    return [(k1, g, JI[g]), (k2, k1, k1), (k3, b, b), (k4, k3, k3)], up  # (上神, 比克用的下, 下所在地盘位)


def shehai_count(x, pos, suo_ke=False):
    """B045 正文：从所临地盘位顺行回本家，起止不计，数途中地盘支与寄干克它者。
    suo_ke=True：《订讹》（B045 段 2846）上克下时改数「该神所克」者。"""
    f = (lambda a: ke(x, a)) if suo_ke else (lambda a: ke(a, x))
    n, p = 0, (I(pos) + 1) % 12
    while Z[p] != x:
        n += f(Z[p]) + sum(f(gg) for gg in JIGAN.get(Z[p], []))
        p = (p + 1) % 12
    return n


def pick(cands, g, how, shang_ke=False):
    """cands: [(上神, 地盘位, 课序)]。返回 (初传, 课名, 说明)。"""
    if len(cands) == 1:
        return cands[0][0], None, ""
    bi = [c for c in cands if yang(c[0]) == yang(g)]
    if len(bi) == 1:
        return bi[0][0], "知一", ""
    pool = bi if bi else cands
    if how in ("B045", "订讹"):
        deep = {c: shehai_count(c[0], c[1], how == "订讹" and shang_ke) for c in pool}
        m = max(deep.values())
        pool = [c for c in pool if deep[c] == m]
        if len(pool) == 1:
            return pool[0][0], "涉害", f"深{m}"
    for s, name in ((MENG, "见机"), (ZHONG, "察微")):
        hit = [c for c in pool if c[1] in s]
        if len(hit) == 1:
            return hit[0][0], name, ""
        if len(hit) > 1:
            pool = hit
            break
    # 本书未说，按 B045 缀瑕：刚日取干上（一二课）、柔日取支上（三四课）
    side = [c for c in pool if (c[2] < 2) == yang(g)]
    return (side or pool)[0][0], "缀瑕（本书未说，按 B045）", "未定"


def sanchuan(day, jiang, shi, how="B044"):
    g, b = day
    d = (I(jiang) - I(shi)) % 12
    ks, up = ke4(day, d)
    down = lambda x: Z[(I(x) - d) % 12]
    uniq = []
    for i, (s, x, pos) in enumerate(ks):
        if (s, pos) not in [(u[0], u[2]) for u in uniq]:
            uniq.append((s, x, pos, i))
    zei = [(s, pos, i) for s, x, pos, i in uniq if ke(x, s)]
    kes = [(s, pos, i) for s, x, pos, i in uniq if ke(s, x)]

    def dedup(lst):
        out = []
        for c in lst:
            if c[0] not in [o[0] for o in out]:
                out.append(c)
        return out
    gan_up, zhi_up = ks[0][0], ks[2][0]
    if d == 0:  # 伏吟
        if zei or kes:
            first, src = ks[0][0], "干"
            men = "伏吟有克"
        else:
            first, src = (gan_up, "干") if yang(g) else (zhi_up, "支")
            men = "伏吟（自任）" if yang(g) else "伏吟（自信）"
        mid = SAN[first]
        if mid == first:
            mid = zhi_up if src == "干" else gan_up
        end = SAN[mid]
        if end == mid:
            end = CHONG(mid)
        return first + mid + end, men
    if d == 6 and not (zei or kes):  # 反吟无克
        return YIMA(b) + zhi_up + gan_up, "反吟无依（井栏）"
    cand = dedup(zei) or dedup(kes)
    if cand:
        first, name, _ = pick(cand, g, how, not zei)
        men = name or ("重审" if zei else "元首")
        if d == 6:
            men = "反吟·" + men
        mid = up(first)
        return first + mid + up(mid), men
    if JI[g] == b:  # 八专无克
        first = Z[(I(gan_up) + 2) % 12] if yang(g) else Z[(I(ks[3][0]) - 2) % 12]
        return first + gan_up + gan_up, "八专"
    yao = dedup([(s, pos, i) for s, x, pos, i in uniq[1:] if ke(s, g)])
    kind = "蒿矢"
    if not yao:
        yao = dedup([(s, pos, i) for s, x, pos, i in uniq[1:] if ke(g, s)])
        kind = "弹射"
    if yao:
        first, _, _ = pick(yao, g, how)
        mid = up(first)
        return first + mid + up(mid), kind
    if len(uniq) == 4:  # 昴星
        if yang(g):
            return up("酉") + zhi_up + gan_up, "昴星（虎视）"
        return down("酉") + gan_up + zhi_up, "昴星（冬蛇掩目）"
    first = up(JI[HE[g]]) if yang(g) else Z[(I(b) + 4) % 12]
    return first + gan_up + gan_up, "别责"


JIAZI = [G[i % 10] + Z[i % 12] for i in range(60)]
print("⑤ 九宗门程序：枚举 60 日")
fu = sorted({day[0] for day in JIAZI if any(ke(x, s) or ke(s, x) for s, x, _ in ke4(day, 0)[0])})
check(fu == ["乙", "癸"], f"伏吟有克只乙、癸日（段 10）：推得 {fu}")
fan = [day for day in JIAZI if not any(ke(x, s) or ke(s, x) for s, x, _ in ke4(day, 6)[0])]
check(sorted(fan) == sorted(["丁丑", "己丑", "辛丑", "丁未", "己未", "辛未"]), f"反吟无克六日（段 10）：推得 {fan}")
bz = [day for day in JIAZI if JI[day[0]] == day[1]]
print(f"  ·八专（干支同位）日：{'、'.join(bz)}（{len(bz)} 日）")
jiuchou = [day for day in JIAZI if day[0] in "乙戊己辛壬" and day[1] in ZHONG]
check(len(jiuchou) == 10, f"九丑日（乙戊己辛壬配四仲）{len(jiuchou)} 日：{'、'.join(jiuchou)}")
# 720 课（60 日 × 12 个月将加时差）总览：各门课数；比用候选的阴阳个数（核段 6 按语「实际无三四阴」）
from collections import Counter
men, nbi, ex = Counter(), Counter(), {}
for day in JIAZI:
    for dd in range(12):
        ks, _ = ke4(day, dd)
        uniq = []
        for s_, x_, p_ in ks:
            if (s_, p_) not in [(u[0], u[2]) for u in uniq]:
                uniq.append((s_, x_, p_))
        cand = list(dict.fromkeys([s_ for s_, x_, p_ in uniq if ke(x_, s_)] or [s_ for s_, x_, p_ in uniq if ke(s_, x_)]))
        if len(cand) > 1:
            k_ = sum(1 for s_ in cand if yang(s_) == yang(day[0]))
            nbi[k_] += 1
            ex.setdefault(k_, f"{day}日{Z[dd]}将子时（候选{''.join(cand)}）")
        men[sanchuan(day, Z[dd], "子")[1].split("·")[-1].split("（")[0]] += 1
print("  ·720 课各门：" + "、".join(f"{k}{v}" for k, v in men.most_common()) + f"（合 {sum(men.values())}）")
print("  ·贼克多于一处时与日干同阴阳者的个数：" + "、".join(f"{k} 个 {v} 课（例 {ex[k]}）" for k, v in sorted(nbi.items())))
check(sum(men.values()) == 720, "720 课都能定出三传")
check(nbi[3] + nbi[4] > 0, "段 6 按语「实际无三四阴这种情况」不成立：三比、四比都有（S6 B044-Y02）")
check(men["缀瑕"] == 3, "B044 简法定不下（俱孟或俱仲）的 3 课按 B045 缀瑕")
ndiff = [f"{day}日{Z[dd]}将子时" for day in JIAZI for dd in range(12) if sanchuan(day, Z[dd], "子", "B044")[0] != sanchuan(day, Z[dd], "子", "B045")[0]]
print(f"  ·720 课中 B044 涉害简法与 B045 正文计数三传不同 {len(ndiff)} 课（都在涉害门）：{'、'.join(ndiff)}")
# 用 B045 例式互核三传
print("⑥ 九宗门程序复算 B045《六壬大全》课经集例式三传（knowledge/liuren/B045/0*.md 中「某日某时某将……传某某某」）")
pat = re.compile(f"([{G}][{Z}])日([{Z}])时([{Z}])将([^传|；日\n]{{0,30}})传([{Z}]{{3}})")
cases = {}
for f in sorted(glob.glob(os.path.join(ROOT, "docs", "knowledge", "liuren", "B045", "0*.md"))):
    for m in pat.finditer(open(f, encoding="utf-8").read()):
        day, shi, jiang, note, want = m.groups()
        fix = re.search(f"应为([{Z}])时([{Z}])将", note)
        if fix:
            shi, jiang = fix.groups()
        cases[(day, shi, jiang)] = (want, os.path.basename(f)[:2])
n44 = n45 = ndx = 0
rows = []
for (day, shi, jiang), (want, f) in sorted(cases.items()):
    a, men_a = sanchuan(day, jiang, shi, "B044")
    b, men_b = sanchuan(day, jiang, shi, "B045")
    c, men_c = sanchuan(day, jiang, shi, "订讹")
    n44 += a == want
    n45 += b == want
    ndx += c == want
    if a != want or b != want or c != want:
        rows.append(f"    {day}日{shi}时{jiang}将 书作{want}｜B044 简法 {a}（{men_a}）｜B045 正文计数 {b}（{men_b}）｜订讹计数 {c}（{men_c}）")
print(f"  ·例式 {len(cases)} 个：三传全合——B044 九宗门（涉害简法）{n44} 个；B045 正文涉害计数 {n45} 个；《订讹》计数 {ndx} 个")
for r in rows:
    print(r)
check(len(cases) == 44 and n44 == 42 and n45 == 43, f"例式 {len(cases)}；简法 {n44}、正文 {n45}（不合者都在涉害一门，逐个见上）")
# 6 课体
kt = J("B044-keti")
check(kt["count"] == 40 and len({r["课"] for r in kt["rows"]}) == 40, f"课体 {kt['count']} 个、无重名")
# 7 月将类象、断法
ys = J("B044-yueshen")["rows"]
check(sorted(r["支"] for r in ys) == sorted(Z) and all(NAMES[r["支"]] == r["将"] for r in ys), "十二月将类象 12 支各一、将名与支相配")
check(len(J("B044-duanfa")["rows"]) == 47, "断法 47 条")

print("═══ B016《神枢经》 ═══")
lk = J("B016-likes")["rows"]
check(len(lk) == 17, "例课 17 个")
# 月将：按月份，与 B044 月将表互核
M2J = {r["月"]: r["宫"] for r in yj}
GUI_B016 = {("甲", 1): "丑", ("戊", 1): "丑", ("乙", 1): "子", ("己", 1): "子", ("丙", 1): "亥", ("壬", 1): "巳", ("辛", 1): "午", ("辛", 0): "寅", ("庚", 0): "午", ("癸", 0): "巳"}
B45_DAY = dict(zip(G, "丑子亥亥丑子丑午巳巳")); B45_NIGHT = dict(zip(G, "未申酉酉未申未寅卯卯"))
XJ_YANG = dict(zip(G, XJ["天乙贵人"]["rows"]["阳贵(昼)"])); XJ_YIN = dict(zip(G, XJ["天乙贵人"]["rows"]["阴贵(夜)"]))
BJ = {r["将"]: r["本家"] for r in J("B016-guishen")["rows"]}
NAME2Z = {v: k for k, v in NAMES.items()}
ORDER = J("B016-guishen")["次序"]


def guishen(gui, dfen):
    fwd = gui in "亥子丑寅卯辰"
    n = (I(dfen) - I(gui)) % 12 if fwd else (I(gui) - I(dfen)) % 12
    return ORDER[n]


def yong(w):  # w: 四位的阴阳依据字（干、贵神本家、将神、地分）
    ys_ = [yang(c) for c in w]
    n = sum(ys_)
    if n == 3:
        return ys_.index(False)
    if n == 1:
        return ys_.index(True)
    if n == 4:
        return 1  # 纯阳反阴以神为用
    return 2  # 纯阴反阳、二阴二阳以将为用


hits = {"B016推定": 0, "B045": 0, "协纪": 0}
WEI = ["人元", "贵神", "将神", "地分"]
MONTH = {"天时": "七", "地理": "十二", "人事": "三", "交战": "八", "安营": "九", "游都": "二", "捕盗": "六", "年占": "正", "月占": "六", "日占": "五",
         "疾病": "六", "宅舍": "三", "茔墓": "二", "开井": "三", "射覆": "七", "谒见": "五", "走失": "十一"}
print("⑦ 17 例课程序复算（人元五子元遁；将神＝月将加时数到地分；贵神＝贵人临地盘顺逆数到地分；用爻按段 8 阴阳法）")
for r in lk:
    g, b = r["日干支"]
    shi, dfen = r["时"], r["地分"]
    wei = r["四位原文"]
    yj_ = r["原书月将"]
    want_jiang = NAME2Z.get(wei[2][:2]) or wei[2][-1]
    # 原书没写月将的，由将神反推
    yj_calc = Z[(I(want_jiang) - (I(dfen) - I(shi))) % 12]
    month_jiang = M2J[MONTH[r["章"]] + "月"]
    if yj_:
        check(yj_ == yj_calc, f"{r['章']} 将神：{yj_}将加{shi}到{dfen} 得 {Z[(I(yj_) + I(dfen) - I(shi)) % 12]}，原书 {want_jiang}")
    check(yj_calc == month_jiang, f"{r['章']} 月将 {yj_calc} 与 B044 {MONTH[r['章']]}月将 {month_jiang}")
    # 人元
    start = {"甲": 0, "己": 0, "乙": 2, "庚": 2, "丙": 4, "辛": 4, "丁": 6, "壬": 6, "戊": 8, "癸": 8}[g]
    renyuan = G[(start + I(dfen)) % 10]
    check(renyuan == wei[0][0], f"{r['章']} 人元 推得 {renyuan}，原书 {wei[0]}")
    day = Z.index(shi) in range(3, 9)  # 卯至申为昼
    gname = wei[1][:2] if wei[1][:2] in ORDER else ("贵人" if wei[1].startswith("天乙") else None)
    for k, tb in (("B016推定", GUI_B016.get((g, int(day)))), ("B045", (B45_DAY if day else B45_NIGHT)[g]), ("协纪", (XJ_YANG if day else XJ_YIN)[g])):
        if tb and guishen(tb, dfen) == gname:
            hits[k] += 1
    # 用爻
    basis = [renyuan, BJ[gname], want_jiang, dfen]
    yi = yong(basis)
    marked = {"将神": 2, "贵神": 1}.get(r["原书用爻位"])
    if marked is None:
        print(f"  ·{r['章']}：原书未标用爻（标兵位）；按段 8 法推得用{WEI[yi]}（{basis[yi]}）")
    elif r["章"] == "游都":
        check(yi == 1 and marked == 2, "游都例：推得用贵神天后亥，原书标在功曹寅（预期不合，见 S6 B016-Y02）")
        print(f"  ·游都：段 8 法推得用贵神天后亥（水）；原书「（用爻）」标在功曹寅；段 52「谓水土言之，一千五百七十数」合水（天后）不合木（功曹）")
    else:
        check(yi == marked, f"{r['章']} 用爻 推得 {WEI[yi]}，原书 {r['原书用爻位']}")
print(f"  ·贵神与原书相合：B016 例课反推表 {hits['B016推定']}/17；B045 贵人歌（前昼后夜，卯至申为昼）{hits['B045']}/17；协纪阳贵昼阴贵夜 {hits['协纪']}/17")
check(hits["B016推定"] == 17, "B016 例课反推贵人表自洽 17/17")
# 本家口径：若照大六壬（B044 段 196、B045 段 1143、1107）天后子、玄武亥，用爻还合不合
BJ2 = dict(BJ, 天后="子", 玄武="亥")
alt = 0
for r in lk:
    g = r["日干支"][0]; wei = r["四位原文"]; dfen = r["地分"]
    gname = wei[1][:2] if wei[1][:2] in ORDER else "贵人"
    wj = NAME2Z.get(wei[2][:2]) or wei[2][-1]
    start = {"甲": 0, "己": 0, "乙": 2, "庚": 2, "丙": 4, "辛": 4, "丁": 6, "壬": 6, "戊": 8, "癸": 8}[g]
    ry = G[(start + I(dfen)) % 10]
    m_ = {"将神": 2, "贵神": 1}.get(r["原书用爻位"])
    if m_ is not None and r["章"] != "游都":
        alt += yong([ry, BJ2[gname], wj, dfen]) == m_
print(f"  ·用爻复算改用天后子、玄武亥：合 {alt}/15（本书口径天后亥、玄武子合 15/15）")
check(alt < 15, "本书天后亥、玄武子口径才能使捕盗例用玄武（S6 B016-Y08）")
# 驿马、劫煞、游都
check(JIESHA("卯") == "申", "安营例辛卯日地分申标「劫煞」：亥卯未劫煞在申")
check(YIMA("酉") == "亥", "捕盗例辛酉日地分亥标「驿马」：巳酉丑驿马在亥")
check(YIMA("辰") == "寅", "年占例壬辰日「驿马临子辰位」：申子辰驿马寅＝青龙本家，临地分子")
check(JIESHA("申") == "巳" and JIESHA("子") == "巳", "天时例「课中原有申子二字」：申子辰劫煞在巳＝将神太乙巳（年支子同）")
youdu = dict(zip(G, "丑子寅巳申丑子寅巳申"))["癸"]
d = (I("戌") - I("寅")) % 12
check(youdu == "申" and Z[(I(youdu) - d) % 12] == "子", "游都例：癸日游都申（传送），戌将加寅时，申临地盘子＝原书「传送为游都在子」")
d2 = (I("亥") - I("寅")) % 12
check(Z[(I(youdu) - d2) % 12] != "子", "游都例：若用亥将，申临亥，不合「在子」——原书「月将是亥」指贵神天后亥，非月将")
# 表格格数
tg = J("B016-tiangan")["rows"]
check(len(tg) == 10 and all(len(v) == 5 for v in tg.values()), "天干类象 10 干 × 5 栏")
dz = J("B016-dizhi")["rows"]
check(len(dz) == 12, "十二支老少 12 格")
sw = J("B016-siwei")["rows"]
check(len(sw) == 8, "四位配属 8 章")
wxr = J("B016-wuxing")["rows"]
shu = [r for r in wxr if r["类"] == "数"]
check(len(shu) == 2, "数两见（段 34、52）且所说一致：金木三六九、水土一五七、火二四八")
# 与 B044 天将本宫互核
tg44 = tj["本宫（本书明说者）"]
for k, v in tg44.items():
    same_ = BJ[k] == v["支"]
    print(f"  ·本家互核 {k}：B016 {BJ[k]}／B044 段{v['段']} {v['支']} → {'同' if same_ else '不同（S6 B016-Y08）'}")
print(f"合计：通过 {OK}，不合 {BAD}")
