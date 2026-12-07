# check j10a.json; compare yi/ji/bu_ji with 刘本 B007-p350-384.json. Reports, never fixes.
import json, os, re, difflib
H = os.path.dirname(os.path.abspath(__file__))
REPO = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258"
J = json.load(open(os.path.join(H, "j10a.json"), encoding="utf8"))["entries"]
LIU = json.load(open(REPO + "/docs/sources/data/B007-p350-384.json", encoding="utf8"))["entries"]
G, Z = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
MON = {"正": 2, "二": 3, "三": 4, "四": 5, "五": 6, "六": 7, "七": 8, "八": 9, "九": 10, "十": 11, "十一": 0, "十二": 1}
bad = 0
def warn(*a):
    global bad; bad += 1; print("!!", *a)
# 1 structure
pages = [e["page"] for e in J]
if pages != sorted(pages): warn("pages not ascending", pages)
if sorted(e["liu"] for e in J) != list(range(56)): warn("liu indices not 0..55")
for e in J:
    for k in ("yi", "ji", "bu_ji"):
        for x in e.get(k, []):
            if not x or len(x) > 8: warn(e["shen"], k, "odd item", x)
    if not (e["yi"] or e["ji"] or e["cond"]): warn(e["shen"], "empty entry")
# 2 month-干支 cycles in cond text (每月干支须合月建或其冲，且干支阴阳相配)
for e in J:
    for m, gz in re.findall(r"(十一|十二|[正二三四五六七八九十])月([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])", e["cond"]):
        g, z = G.index(gz[0]), Z.index(gz[1])
        if g % 2 != z % 2: warn(e["shen"], m + "月" + gz, "非六十甲子")
        jian = MON[m]
        if z not in (jian, (jian + 6) % 12): warn(e["shen"], m + "月" + gz, "支非月建亦非月破")
# 3 compare with 刘本
def flat(lst): return "".join(lst)
def lists(e):
    d = {"yi": e["yi"], "ji": e["ji"]}
    if "bu_ji" in e: d["bu_ji"] = e["bu_ji"]
    return d
def liu_lists(e):
    d = {"yi": e["yi"], "ji": e["ji"]}
    for c in e.get("cond", []):
        if "止不忌" in c.get("when", "") and "bu_ji" in c: d["bu_ji"] = c["bu_ji"]
    return d
for e in J:
    l = LIU[e["liu"]]
    if set(l["shen"]) != set(e["shen"]): print("名", e["shen"], "刘:", l["shen"])
    a, b = lists(e), liu_lists(l)
    for k in a:
        if k not in b: print(e["shen"][0], k, "刘本无此单"); continue
        s, t = flat(a[k]), flat(b[k])
        if s == t:
            if a[k] != b[k]: print("点断", e["shen"][0], k, "孙:", "、".join(a[k]), "| 刘:", "、".join(b[k]))
            continue
        sm = difflib.SequenceMatcher(None, t, s, autojunk=False)
        for op, i1, i2, j1, j2 in sm.get_opcodes():
            if op != "equal": print("字", e["shen"][0], k, op, "刘『%s』→孙『%s』" % (t[max(0,i1-3):i2+3], s[max(0,j1-3):j2+3]))
print("violations:", bad)
