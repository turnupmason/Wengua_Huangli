# Compare y18.json with OCR draft B007-nianbiao.json (癸丑 月表 + all 文字 lines)
import json, sys
sys.stdout.reconfigure(encoding="utf-8")
d = json.load(open("y18.json", encoding="utf-8"))
dr = json.load(open(r"D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-nianbiao.json", encoding="utf-8"))["years"]
norm = lambda c: c.replace("/", "")
y = d["years"][-1]; m = dr["癸丑"]["月表"]; n = 0
for k, v in y["month_tables"].items():
    o = m.get(k)
    if o is None: print("draft missing", k); continue
    diff = [(i + 1, a, b) for i, (a, b) in enumerate(zip(o, v)) if norm(a) != norm(b)]
    if diff: n += len(diff); print(k, diff)
for g in "乙丙丁":
    o = m["三奇"][g]; v = y["sanqi"][g]
    diff = [(i + 1, a, b) for i, (a, b) in enumerate(zip(o, v)) if a != b]
    if diff: n += len(diff); print("三奇", g, diff)
print("month cells differing:", n)
alltext = "".join("".join(dr[g]["文字"]) for g in [x["year"] for x in d["years"]])
miss = []
for y in d["years"]:
    items = []
    for k, v in y["ji_text"].items():
        if isinstance(v, dict):
            for k2, v2 in v.items():
                if isinstance(v2, dict): items += [k2 + kk + vv for kk, vv in v2.items()]
                else: items.append(k2 + v2.replace(" ", ""))
        else: items.append(k + v)
    for sec in y["xiong_text"].values(): items += [k + v.replace(" ", "") for k, v in sec.items()]
    for it in items:
        if it.replace("罗睺", "罗喉") not in alltext and it not in alltext: miss.append((y["year"], it))
print("text items not found verbatim in draft:", len(miss)); [print(" ", a, b) for a, b in miss]
