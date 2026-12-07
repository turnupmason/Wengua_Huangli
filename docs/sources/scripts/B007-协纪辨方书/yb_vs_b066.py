import json, sys
from collections import Counter
sys.stdout.reconfigure(encoding="utf-8")
S = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad"
R = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data"
P = json.load(open(f"{S}/yb_parsed.json", encoding="utf-8"))
B = {d["day"]: d for d in json.load(open(f"{R}/B066-zhuji.json", encoding="utf-8"))["days"]}
SPLIT = {"修造动土": ["修造", "动土"], "立券交易": ["立券", "交易"], "开仓库出货财": ["开仓库", "出货财"], "元武": ["玄武"]}


def ex(xs):
    out = []
    for x in xs:
        out += SPLIT.get(x, [x])
    return set(out)


stat = Counter(); diffs = Counter(); ex_cells = []
for k, x in P.items():
    m, gz = k.split("|")
    if gz == "_head" or x.get("missing"):
        continue
    b = B[gz]["months"][int(m) - 1]
    for f, bf in (("ji", "ji"), ("xiong", "xiong"), ("yi", "yi")):
        a, c = ex(x[f]), ex(b[bf])
        if x["zhushi_buyi"] and f == "yi":
            a = set()
        same = a == c
        stat[(f, same)] += 1
        if not same:
            for n in a - c:
                diffs[(f, "协纪有B066无", n)] += 1
            for n in c - a:
                diffs[(f, "B066有协纪无", n)] += 1
            ex_cells.append((k, f, sorted(a - c), sorted(c - a)))
print(sorted(stat.items()))
for (f, side, n), c in diffs.most_common(60):
    print(f, side, n, c)
json.dump(ex_cells, open(f"{S}/yb_vs_b066.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
