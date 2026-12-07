# Compare OCR draft (B007-nianbiao.json) 月表 with y15.json; also find which image-year each draft row really matches.
import json
dr = json.load(open("D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-nianbiao.json", encoding="utf-8"))["years"]
me = {y["year"]: y for y in json.load(open("y15.json", encoding="utf-8"))["years"]}
n = lambda c: c.replace("/", "").replace("戍", "戌").strip()
for gz in ["壬午", "癸未"]:
    print("==", gz)
    for k, row in dr[gz]["月表"].items():
        if k == "三奇": continue
        mine = me[gz]["month_tables"].get(k)
        same = [n(a) == n(b) for a, b in zip(row, mine)] if mine and len(row) == 12 else []
        best = [y for y in me if k in me[y]["month_tables"] and [n(c) for c in me[y]["month_tables"][k]] == [n(c) for c in row]]
        print(f"{k}: 同 {sum(same)}/12" if mine else f"{k}: (本年无此行)", "| 全同于:", best)
    if "三奇" in dr[gz]["月表"]:
        for s, row in dr[gz]["月表"]["三奇"].items():
            best = [y for y in me if me[y]["sanqi"][s] == row]
            print("三奇", s, sum(a == b for a, b in zip(row, me[gz]["sanqi"][s])), "/8 | 全同于:", best)

print("== 计数")
for gz, other in (("壬午", "癸未"), ("癸未", "辛巳")):
    tot = dif = 0; difo = 0; det = []
    for k, row in dr[gz]["月表"].items():
        if k == "三奇" or k not in me[gz]["month_tables"]: continue
        for i, (a, b) in enumerate(zip(row, me[gz]["month_tables"][k])):
            tot += 1
            if n(a) != n(b): dif += 1
            o = me[other]["month_tables"][k][i]
            if n(a) != n(o): difo += 1; det.append(f"{k}{i+1}月 稿「{a}」/{other}图「{o}」")
    print(gz, "稿格", tot, "与本年图不同", dif, f"| 与{other}图不同", difo, det[:40])
